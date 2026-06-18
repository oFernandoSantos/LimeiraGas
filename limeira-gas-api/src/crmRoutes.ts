import type { Express, Request, Response } from "express";
import { prisma } from "./prisma.js";
import { importCustomersFromCsv } from "./importCsv.js";
import { loginHandler, requireRole } from "./auth.js";
import {
  applyStockMovement,
  completeDeliveryWithStock,
  deductStockForOrder,
  restoreStockForOrder,
  validateProductNumbers,
} from "./stockService.js";
function startOfDay(d = new Date()) {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

function endOfDay(d = new Date()) {
  const x = new Date(d);
  x.setHours(23, 59, 59, 999);
  return x;
}

export function registerCrmRoutes(app: Express) {
  app.post("/auth/login", loginHandler);

  app.get("/auth/me", async (req: Request, res: Response) => {
    const auth = (req as Request & { auth?: { userId: number } }).auth;
    if (!auth) {
      res.status(401).json({ error: "nao autenticado" });
      return;
    }
    const user = await prisma.user.findUnique({
      where: { id: auth.userId },
      select: { id: true, name: true, email: true, role: true },
    });
    res.json({ user });
  });

  app.get("/customers/recompra", async (req, res) => {
    const filter = String(req.query.filter || "today").trim();
    const page = Math.max(Number(req.query.page || 1), 1);
    const limit = Math.min(Number(req.query.limit || 50), 100);
    const skip = (page - 1) * limit;
    const todayStart = startOfDay();
    const todayEnd = endOfDay();

    const baseWhere: Record<string, unknown> = { optOut: false };

    if (filter === "today") {
      baseWhere.nextContactDate = { gte: todayStart, lte: todayEnd };
    } else if (filter === "overdue") {
      baseWhere.nextContactDate = { lt: todayStart };
    } else if (filter === "inactive") {
      baseWhere.lastOrderDate = { lt: new Date(Date.now() - 60 * 24 * 60 * 60 * 1000) };
    } else if (filter === "window") {
      const min = new Date(Date.now() - 35 * 24 * 60 * 60 * 1000);
      const max = new Date(Date.now() - 25 * 24 * 60 * 60 * 1000);
      baseWhere.lastOrderDate = { gte: min, lte: max };
    }

    const [items, total] = await Promise.all([
      prisma.customer.findMany({
        where: baseWhere,
        orderBy: [{ nextContactDate: "asc" }, { score: "desc" }],
        skip,
        take: limit,
      }),
      prisma.customer.count({ where: baseWhere }),
    ]);

    res.json({ items, total, page, limit, filter });
  });

  app.patch("/customers/bulk", requireRole("admin", "gerente", "atendente"), async (req, res) => {
    const ids = Array.isArray(req.body.ids) ? req.body.ids.map(Number).filter((id: number) => id > 0) : [];
    if (!ids.length) {
      res.status(400).json({ error: "ids obrigatorios" });
      return;
    }

    const data: Record<string, unknown> = {};
    if (req.body.status) data.status = String(req.body.status);
    if (req.body.priority) data.priority = String(req.body.priority);
    if (req.body.origin) data.origin = String(req.body.origin);
    if (req.body.optOut !== undefined) {
      data.optOut = Boolean(req.body.optOut);
      data.optOutDate = req.body.optOut ? new Date() : null;
    }
    if (req.body.allowsMessages !== undefined) data.allowsMessages = Boolean(req.body.allowsMessages);

    const result = await prisma.customer.updateMany({ where: { id: { in: ids } }, data });
    res.json({ ok: true, updated: result.count });
  });

  app.get("/deliveries", async (req, res) => {
    const status = String(req.query.status || "").trim();
    const driver = String(req.query.driver || "").trim();
    const page = Math.max(Number(req.query.page || 1), 1);
    const limit = Math.min(Number(req.query.limit || 50), 100);
    const skip = (page - 1) * limit;

    const where: Record<string, unknown> = {};
    if (status) where.status = status;
    if (driver) where.driver = { contains: driver };

    const [items, total] = await Promise.all([
      prisma.delivery.findMany({
        where,
        orderBy: { updatedAt: "desc" },
        skip,
        take: limit,
        include: {
          order: {
            include: {
              customer: {
                select: {
                  id: true,
                  name: true,
                  personName: true,
                  phoneNormalized: true,
                  addressClean: true,
                  neighborhood: true,
                },
              },
            },
          },
        },
      }),
      prisma.delivery.count({ where }),
    ]);

    res.json({ items, total, page, limit });
  });

  app.patch("/deliveries/:id", requireRole("admin", "gerente", "atendente", "entregador"), async (req, res) => {
    const id = Number(req.params.id);
    const status = req.body.status ? String(req.body.status) : undefined;
    const auth = (req as Request & { auth?: { userId: number } }).auth;

    const existing = await prisma.delivery.findUnique({
      where: { id },
      include: { order: true },
    });
    if (!existing) {
      res.status(404).json({ error: "entrega nao encontrada" });
      return;
    }

    if (status === "entregue") {
      try {
        const finalized = await completeDeliveryWithStock(id, auth?.userId, {
          driver: req.body.driver !== undefined ? String(req.body.driver || "") : undefined,
          notes: req.body.notes !== undefined ? String(req.body.notes || "") : undefined,
        });
        res.json(finalized);
        return;
      } catch (err) {
        res.status(400).json({
          error: err instanceof Error ? err.message : "falha ao baixar estoque",
        });
        return;
      }
    }

    const delivery = await prisma.delivery.update({
      where: { id },
      data: {
        status,
        driver: req.body.driver !== undefined ? String(req.body.driver || "") : undefined,
        notes: req.body.notes !== undefined ? String(req.body.notes || "") : undefined,
        departedAt: status === "saiu" ? new Date() : undefined,
      },
      include: { order: true },
    });

    if (status === "saiu" && delivery.order && delivery.order.status !== "entregue") {
      await prisma.order.update({ where: { id: delivery.orderId }, data: { status: "saiu" } });
    }

    if (status === "cancelado" && delivery.order) {
      await prisma.order.update({ where: { id: delivery.orderId }, data: { status: "cancelado" } });
    }

    if (status === "cancelado" && existing.status === "entregue" && existing.order?.stockDeducted) {
      if (req.body.restoreStock !== false) {
        try {
          await restoreStockForOrder(delivery.orderId, auth?.userId);
        } catch (err) {
          res.status(400).json({
            error: err instanceof Error ? err.message : "falha ao devolver estoque",
            delivery,
          });
          return;
        }
      }
    }

    res.json(delivery);
  });

  app.get("/products", async (req, res) => {
    const search = String(req.query.search || "").trim();
    const category = String(req.query.category || "").trim();
    const active = req.query.active;
    const lowStock = req.query.lowStock === "true";

    const items = await prisma.product.findMany({
      where: {
        ...(search ? { name: { contains: search } } : {}),
        ...(category ? { category } : {}),
        ...(active === "true" ? { active: true } : active === "false" ? { active: false } : {}),
      },
      orderBy: { name: "asc" },
    });

    const filtered = lowStock ? items.filter((p) => p.active && p.stock <= p.minStock) : items;
    res.json({ items: filtered, total: filtered.length });
  });

  app.get("/products/:id", async (req, res) => {
    const id = Number(req.params.id);
    const product = await prisma.product.findUnique({
      where: { id },
      include: {
        movements: { orderBy: { createdAt: "desc" }, take: 20 },
      },
    });
    if (!product) {
      res.status(404).json({ error: "produto nao encontrado" });
      return;
    }
    res.json(product);
  });

  app.post("/products", requireRole("admin", "gerente"), async (req, res) => {
    const name = String(req.body.name || "").trim();
    if (!name) {
      res.status(400).json({ error: "nome obrigatorio" });
      return;
    }
    try {
      validateProductNumbers({
        salePrice: Number(req.body.salePrice || 0),
        cost: Number(req.body.cost || 0),
        minStock: Number(req.body.minStock || 5),
        stock: Number(req.body.stock || 0),
      });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : "dados invalidos" });
      return;
    }

    const initialStock = Number(req.body.stock || 0);
    const product = await prisma.product.create({
      data: {
        name,
        description: req.body.description ? String(req.body.description) : null,
        category: String(req.body.category || "outros"),
        sku: req.body.sku ? String(req.body.sku).trim() : null,
        unit: String(req.body.unit || "unidade"),
        salePrice: Number(req.body.salePrice || 0),
        cost: Number(req.body.cost || 0),
        stock: 0,
        minStock: Number(req.body.minStock || 5),
        active: req.body.active !== false,
        notes: req.body.notes || null,
      },
    });

    if (initialStock > 0) {
      await applyStockMovement({
        productId: product.id,
        movementType: "entrada",
        quantity: initialStock,
        reason: "Estoque inicial",
        referenceType: "product",
        referenceId: product.id,
        userId: (req as Request & { auth?: { userId: number } }).auth?.userId,
      });
    }

    const fresh = await prisma.product.findUnique({ where: { id: product.id } });
    res.status(201).json(fresh);
  });

  app.patch("/products/:id", requireRole("admin", "gerente"), async (req, res) => {
    const id = Number(req.params.id);
    try {
      validateProductNumbers({
        salePrice: req.body.salePrice !== undefined ? Number(req.body.salePrice) : undefined,
        cost: req.body.cost !== undefined ? Number(req.body.cost) : undefined,
        minStock: req.body.minStock !== undefined ? Number(req.body.minStock) : undefined,
      });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : "dados invalidos" });
      return;
    }

    const product = await prisma.product.update({
      where: { id },
      data: {
        name: req.body.name !== undefined ? String(req.body.name).trim() : undefined,
        description: req.body.description !== undefined ? String(req.body.description || "") : undefined,
        category: req.body.category,
        sku: req.body.sku !== undefined ? String(req.body.sku || "").trim() || null : undefined,
        unit: req.body.unit,
        salePrice: req.body.salePrice !== undefined ? Number(req.body.salePrice) : undefined,
        cost: req.body.cost !== undefined ? Number(req.body.cost) : undefined,
        minStock: req.body.minStock !== undefined ? Number(req.body.minStock) : undefined,
        active: req.body.active,
        notes: req.body.notes,
      },
    });
    res.json(product);
  });

  app.delete("/products/:id", requireRole("admin", "gerente"), async (req, res) => {
    const id = Number(req.params.id);
    const product = await prisma.product.findUnique({ where: { id } });
    if (!product) {
      res.status(404).json({ error: "produto nao encontrado" });
      return;
    }

    const orderCount = await prisma.order.count({ where: { product: product.name } });
    if (orderCount > 0 || (await prisma.stockMovement.count({ where: { productId: id } })) > 0) {
      const updated = await prisma.product.update({ where: { id }, data: { active: false } });
      res.json({ ok: true, inactivated: true, product: updated });
      return;
    }

    await prisma.product.delete({ where: { id } });
    res.json({ ok: true, deleted: true });
  });

  app.get("/products/:id/stock-movements", async (req, res) => {
    const productId = Number(req.params.id);
    const page = Math.max(Number(req.query.page || 1), 1);
    const limit = Math.min(Number(req.query.limit || 30), 100);
    const skip = (page - 1) * limit;

    const [items, total] = await Promise.all([
      prisma.stockMovement.findMany({
        where: { productId },
        orderBy: { createdAt: "desc" },
        skip,
        take: limit,
        include: { user: { select: { id: true, name: true } } },
      }),
      prisma.stockMovement.count({ where: { productId } }),
    ]);

    res.json({ items, total, page, limit });
  });

  app.get("/stock/movements", async (req, res) => {
    const page = Math.max(Number(req.query.page || 1), 1);
    const limit = Math.min(Number(req.query.limit || 30), 100);
    const skip = (page - 1) * limit;
    const productId = Number(req.query.productId || 0);

    const where = productId ? { productId } : {};

    const [items, total] = await Promise.all([
      prisma.stockMovement.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip,
        take: limit,
        include: {
          product: { select: { id: true, name: true, unit: true } },
          user: { select: { id: true, name: true } },
        },
      }),
      prisma.stockMovement.count({ where }),
    ]);

    res.json({ items, total, page, limit });
  });

  async function stockAction(
    req: Request,
    res: Response,
    movementType: "entrada" | "saida_manual" | "ajuste"
  ) {
    const productId = Number(req.params.id);
    const auth = (req as Request & { auth?: { userId: number } }).auth;

    try {
      const payload =
        movementType === "ajuste"
          ? {
              productId,
              movementType,
              quantity: Number(req.body.newStock),
              reason: req.body.reason ? String(req.body.reason) : undefined,
              notes: req.body.notes ? String(req.body.notes) : undefined,
              userId: auth?.userId,
              unitCost: req.body.unitCost !== undefined ? Number(req.body.unitCost) : undefined,
            }
          : {
              productId,
              movementType,
              quantity: Number(req.body.quantity),
              reason: req.body.reason ? String(req.body.reason) : undefined,
              notes: req.body.notes ? String(req.body.notes) : undefined,
              userId: auth?.userId,
              unitCost: req.body.unitCost !== undefined ? Number(req.body.unitCost) : undefined,
            };

      if (movementType !== "ajuste" && (!payload.quantity || payload.quantity <= 0)) {
        res.status(400).json({ error: "quantidade invalida" });
        return;
      }

      const result = await applyStockMovement(payload);
      res.status(201).json(result);
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : "falha na movimentacao" });
    }
  }

  app.post("/products/:id/stock/entry", requireRole("admin", "gerente"), (req, res) => {
    void stockAction(req, res, "entrada");
  });

  app.post("/products/:id/stock/exit", requireRole("admin", "gerente"), (req, res) => {
    void stockAction(req, res, "saida_manual");
  });

  app.post("/products/:id/stock/adjust", requireRole("admin", "gerente"), (req, res) => {
    void stockAction(req, res, "ajuste");
  });
  app.get("/messages", async (req, res) => {
    const customerId = Number(req.query.customerId || 0);
    const page = Math.max(Number(req.query.page || 1), 1);
    const limit = Math.min(Number(req.query.limit || 30), 100);
    const skip = (page - 1) * limit;
    const where = customerId ? { customerId } : {};

    const [items, total] = await Promise.all([
      prisma.message.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip,
        take: limit,
        include: {
          customer: { select: { id: true, name: true, personName: true, phoneNormalized: true } },
        },
      }),
      prisma.message.count({ where }),
    ]);

    res.json({ items, total, page, limit });
  });

  app.post("/messages", requireRole("admin", "gerente", "atendente"), async (req, res) => {
    const customerId = Number(req.body.customerId);
    const body = String(req.body.body || "").trim();
    if (!customerId || !body) {
      res.status(400).json({ error: "customerId e body obrigatorios" });
      return;
    }

    const auth = (req as Request & { auth?: { userId: number } }).auth;
    const message = await prisma.message.create({
      data: {
        customerId,
        userId: auth?.userId,
        channel: String(req.body.channel || "whatsapp"),
        type: String(req.body.type || "recompra"),
        body,
        status: String(req.body.status || "copiada"),
        sentAt: req.body.status === "enviada" ? new Date() : null,
      },
    });

    await prisma.customer.update({
      where: { id: customerId },
      data: {
        lastInteractionAt: new Date(),
        lastChannel: String(req.body.channel || "whatsapp"),
      },
    });

    res.status(201).json(message);
  });

  app.post("/import/csv", requireRole("admin", "gerente"), async (req, res) => {
    try {
      const report = await importCustomersFromCsv({
        csv: String(req.body.csv || ""),
        mapping: req.body.mapping || {},
        originDefault: String(req.body.originDefault || "importacao"),
        dryRun: Boolean(req.body.dryRun),
      });
      res.json({ ok: true, report });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : "falha na importacao" });
    }
  });

  app.get("/reports/summary", async (_req, res) => {
    const todayStart = startOfDay();
    const monthStart = new Date(todayStart.getFullYear(), todayStart.getMonth(), 1);

    const [
      total,
      confirmed,
      probable,
      notClassified,
      optOut,
      recompraToday,
      ordersToday,
      revenueToday,
      revenueMonth,
      lowStock,
      pendingDeliveries,
    ] = await Promise.all([
      prisma.customer.count(),
      prisma.customer.count({ where: { status: "cliente_confirmado" } }),
      prisma.customer.count({ where: { status: "cliente_provavel" } }),
      prisma.customer.count({ where: { status: "nao_classificado" } }),
      prisma.customer.count({ where: { optOut: true } }),
      prisma.customer.count({
        where: { optOut: false, nextContactDate: { gte: todayStart, lte: endOfDay() } },
      }),
      prisma.order.count({ where: { orderDate: { gte: todayStart } } }),
      prisma.order.aggregate({ where: { orderDate: { gte: todayStart } }, _sum: { totalAmount: true } }),
      prisma.order.aggregate({ where: { orderDate: { gte: monthStart } }, _sum: { totalAmount: true } }),
      prisma.product.findMany({ where: { active: true }, select: { stock: true, minStock: true } }),
      prisma.delivery.count({ where: { status: "pendente" } }),
    ]);

    const lowStockProducts = lowStock as Array<{ stock: number; minStock: number }>;
    const lowStockCount = lowStockProducts.filter((p) => p.stock <= p.minStock).length;

    const topProductRows = await prisma.orderItem.groupBy({
      by: ["productName"],
      where: {
        order: {
          status: { not: "cancelado" },
          orderDate: { gte: monthStart },
        },
      },
      _sum: { quantity: true, subtotal: true },
      orderBy: { _sum: { quantity: "desc" } },
      take: 5,
    });

    let topProducts = topProductRows.map((row) => ({
      name: row.productName,
      quantity: row._sum.quantity || 0,
      revenue: row._sum.subtotal || 0,
    }));

    if (topProducts.length === 0) {
      const legacyRows = await prisma.order.groupBy({
        by: ["product"],
        where: {
          status: { not: "cancelado" },
          orderDate: { gte: monthStart },
        },
        _sum: { quantity: true, totalAmount: true },
        orderBy: { _sum: { quantity: "desc" } },
        take: 5,
      });
      topProducts = legacyRows.map((row) => ({
        name: row.product,
        quantity: row._sum.quantity || 0,
        revenue: row._sum.totalAmount || 0,
      }));
    }

    res.json({
      total,
      confirmed,
      probable,
      notClassified,
      optOut,
      recompraToday,
      ordersToday,
      revenueToday: revenueToday._sum.totalAmount || 0,
      revenueMonth: revenueMonth._sum.totalAmount || 0,
      lowStock: lowStockCount,
      pendingDeliveries,
      topProducts,
    });
  });

  app.get("/settings", async (_req, res) => {
    const rows = await prisma.appSetting.findMany();
    const settings = Object.fromEntries(rows.map((row) => [row.key, row.value]));
    res.json({ settings });
  });

  app.patch("/settings", requireRole("admin"), async (req, res) => {
    const entries = Object.entries(req.body.settings || {}) as [string, string][];
    for (const [key, value] of entries) {
      await prisma.appSetting.upsert({
        where: { key },
        create: { key, value: String(value) },
        update: { value: String(value) },
      });
    }
    res.json({ ok: true });
  });

  app.get("/integrations/status", async (_req, res) => {
    const logs = await prisma.integrationLog.findMany({ orderBy: { createdAt: "desc" }, take: 10 });
    const settings = await prisma.appSetting.findMany({
      where: { key: { in: ["mchat_webhook", "mchat_token", "n8n_token"] } },
    });
    res.json({
      mchat: {
        connected: false,
        webhook: settings.find((s) => s.key === "mchat_webhook")?.value || "",
        tokenConfigured: Boolean(settings.find((s) => s.key === "mchat_token")?.value),
      },
      logs,
    });
  });

  app.post("/integrations/mchat", requireRole("admin"), async (req, res) => {
    const webhook = String(req.body.webhook || "");
    const token = String(req.body.token || "");
    await prisma.appSetting.upsert({ where: { key: "mchat_webhook" }, create: { key: "mchat_webhook", value: webhook }, update: { value: webhook } });
    await prisma.appSetting.upsert({ where: { key: "mchat_token" }, create: { key: "mchat_token", value: token }, update: { value: token } });
    await prisma.integrationLog.create({
      data: { provider: "mchat", status: "saved", message: "Configuracao salva. Teste manual pendente." },
    });
    res.json({ ok: true, message: "Configuracao MChat salva" });
  });

  app.post("/webhooks/mchat/message", async (req, res) => {
    await prisma.integrationLog.create({
      data: { provider: "mchat", status: "received", message: JSON.stringify(req.body).slice(0, 2000) },
    });
    res.json({ ok: true });
  });

  app.post("/webhooks/n8n/import", requireRole("admin"), async (req, res) => {
    try {
      const report = await importCustomersFromCsv({
        csv: String(req.body.csv || ""),
        mapping: req.body.mapping || {},
        originDefault: "n8n",
      });
      res.json({ ok: true, report });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : "falha" });
    }
  });
}
