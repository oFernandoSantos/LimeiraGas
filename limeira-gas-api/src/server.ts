import express from "express";
import cors from "cors";
import { prisma } from "./prisma.js";
import { authOptional } from "./auth.js";
import { registerCrmRoutes } from "./crmRoutes.js";
import { runStartupSeed } from "./seed.js";
import {
  assignCustomersToCampaign,
  buildCampaignStats,
  customersToMchatCsv,
  fetchCampaignCustomers,
  fetchCampaignExportRows,
  fetchCampaignProspects,
  mergeNotesWithoutCampaign,
  parseCampaignFromNotes,
  removeCustomersFromCampaign,
} from "./campaigns.js";
import { cancelOrderById, createOrderFromBody } from "./orderService.js";

const app = express();
const port = Number(process.env.PORT || 3001);

app.use(cors());
app.use(express.json({ limit: "10mb" }));
app.use(authOptional);

app.get("/health", (_req, res) => {
  res.json({ ok: true, service: "limeira-gas-api" });
});

app.get("/", async (_req, res) => {
  const [
    total,
    withAddress,
    optOut,
    confirmed,
    probable,
    notClassified,
    ordersTotal,
    pendingDeliveries,
  ] = await Promise.all([
    prisma.customer.count(),
    prisma.customer.count({ where: { addressClean: { not: null } } }),
    prisma.customer.count({ where: { optOut: true } }),
    prisma.customer.count({ where: { status: "cliente_confirmado" } }),
    prisma.customer.count({ where: { status: "cliente_provavel" } }),
    prisma.customer.count({ where: { status: "nao_classificado" } }),
    prisma.order.count(),
    prisma.delivery.count({ where: { status: "pendente" } }),
  ]);

  res.type("html").send(`<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8" />
  <title>LimeiraGas API</title>
  <style>
    body { font-family: Arial, sans-serif; background: #f4f6f8; color: #1d2939; padding: 24px; }
    h1 { color: #0b6e4f; }
    .card { background: #fff; border: 1px solid #e7ebf0; border-radius: 12px; padding: 16px; max-width: 520px; }
    .row { display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #f0f0f0; }
    .ok { color: #027a48; font-weight: 700; }
    a { color: #0b6e4f; }
  </style>
</head>
<body>
  <h1>LimeiraGas API</h1>
  <p class="ok">Online · banco nuvem Hostinger conectado</p>
  <div class="card">
    <div class="row"><span>Clientes</span><strong>${total.toLocaleString("pt-BR")}</strong></div>
    <div class="row"><span>Confirmados</span><strong>${confirmed.toLocaleString("pt-BR")}</strong></div>
    <div class="row"><span>Provaveis</span><strong>${probable.toLocaleString("pt-BR")}</strong></div>
    <div class="row"><span>Nao classificados</span><strong>${notClassified.toLocaleString("pt-BR")}</strong></div>
    <div class="row"><span>Com endereco</span><strong>${withAddress.toLocaleString("pt-BR")}</strong></div>
    <div class="row"><span>Pedidos</span><strong>${ordersTotal.toLocaleString("pt-BR")}</strong></div>
    <div class="row"><span>Entregas pendentes</span><strong>${pendingDeliveries.toLocaleString("pt-BR")}</strong></div>
    <div class="row"><span>Opt-out</span><strong>${optOut.toLocaleString("pt-BR")}</strong></div>
  </div>
  <p style="margin-top:16px">JSON: <a href="/stats">/stats</a> · <a href="/health">/health</a></p>
</body>
</html>`);
});

app.get("/stats", async (_req, res) => {
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);

  const [
    total,
    withAddress,
    optOut,
    confirmed,
    probable,
    notClassified,
    ordersTotal,
    pendingDeliveries,
    ordersToday,
    revenueToday,
    lowStockProducts,
  ] = await Promise.all([
    prisma.customer.count(),
    prisma.customer.count({ where: { addressClean: { not: null } } }),
    prisma.customer.count({ where: { optOut: true } }),
    prisma.customer.count({ where: { status: "cliente_confirmado" } }),
    prisma.customer.count({ where: { status: "cliente_provavel" } }),
    prisma.customer.count({ where: { status: "nao_classificado" } }),
    prisma.order.count(),
    prisma.delivery.count({ where: { status: "pendente" } }),
    prisma.order.count({ where: { orderDate: { gte: todayStart } } }),
    prisma.order.aggregate({ where: { orderDate: { gte: todayStart } }, _sum: { totalAmount: true } }),
    prisma.product.findMany({ where: { active: true }, select: { stock: true, minStock: true } }),
  ]);

  const lowStock = (lowStockProducts as Array<{ stock: number; minStock: number }>).filter(
    (p) => p.stock <= p.minStock
  ).length;

  res.json({
    total,
    withAddress,
    optOut,
    confirmed,
    probable,
    notClassified,
    ordersTotal,
    pendingDeliveries,
    ordersToday,
    revenueToday: revenueToday._sum.totalAmount || 0,
    lowStock,
  });
});

app.get("/customers", async (req, res) => {
  const search = String(req.query.search || "").trim();
  const status = String(req.query.status || "").trim();
  const mchatTag = String(req.query.mchatTag || "").trim();
  const campaign = String(req.query.campaign || "").trim();
  const campaignDispatched = String(req.query.campaignDispatched || "").trim();
  const limit = Math.min(Number(req.query.limit || 50), 100);
  const page = Math.max(Number(req.query.page || 1), 1);
  const skip = (page - 1) * limit;

  const where: import("@prisma/client").Prisma.CustomerWhereInput = {};

  if (search) {
    const digits = search.replace(/\D/g, "");
    where.OR = [
      { name: { contains: search } },
      { personName: { contains: search } },
      { addressClean: { contains: search } },
      { neighborhood: { contains: search } },
    ];
    if (digits.length >= 4) {
      where.OR.push({ phoneNormalized: { contains: digits } });
    }
  }

  if (status) {
    where.status = status;
  }

  if (mchatTag) {
    where.mchatTag = { contains: mchatTag };
  }

  if (campaign) {
    where.campaignScheduled = campaign;
  }

  if (campaignDispatched === "true") {
    where.campaignDispatched = true;
  } else if (campaignDispatched === "false") {
    where.campaignDispatched = false;
  }

  const [items, total] = await Promise.all([
    prisma.customer.findMany({
      where,
      orderBy: [{ score: "desc" }, { updatedAt: "desc" }],
      skip,
      take: limit,
    }),
    prisma.customer.count({ where }),
  ]);

  res.json({ items, total, page, limit });
});

app.get("/customers/:id", async (req, res) => {
  const id = Number(req.params.id);
  const customer = await prisma.customer.findUnique({
    where: { id },
    include: {
      orders: {
        orderBy: { orderDate: "desc" },
        take: 20,
        include: { delivery: true, items: true },
      },
    },
  });

  if (!customer) {
    res.status(404).json({ error: "Cliente nao encontrado" });
    return;
  }

  res.json(customer);
});

app.post("/customers", async (req, res) => {
  const phoneNormalized = String(req.body.phoneNormalized || "").replace(/\D/g, "");
  if (!phoneNormalized) {
    res.status(400).json({ error: "Telefone obrigatorio" });
    return;
  }

  const customer = await prisma.customer.upsert({
    where: { phoneNormalized },
    create: {
      phoneNormalized,
      phoneOriginal: req.body.phoneOriginal || phoneNormalized,
      name: req.body.name || null,
      personName: req.body.personName || null,
      addressClean: req.body.addressClean || null,
      neighborhood: req.body.neighborhood || null,
      city: req.body.city || "Colombo-PR",
      status: req.body.status || "cliente_provavel",
      sources: req.body.sources || "app",
      score: Number(req.body.score || 5),
    },
    update: {
      name: req.body.name || undefined,
      personName: req.body.personName || undefined,
      addressClean: req.body.addressClean || undefined,
      neighborhood: req.body.neighborhood || undefined,
      city: req.body.city || undefined,
      status: req.body.status || undefined,
    },
  });

  res.status(201).json(customer);
});

app.patch("/customers/:id", async (req, res) => {
  const id = Number(req.params.id);
  try {
    const existing = await prisma.customer.findUnique({ where: { id } });
    if (!existing) {
      res.status(404).json({ error: "Cliente nao encontrado" });
      return;
    }

    const campaignScheduled =
      req.body.campaignScheduled !== undefined
        ? req.body.campaignScheduled
          ? String(req.body.campaignScheduled).trim()
          : null
        : undefined;

    const notes =
      req.body.notes !== undefined
        ? req.body.notes
        : campaignScheduled !== undefined
          ? mergeNotesWithoutCampaign(existing.notes, campaignScheduled)
          : undefined;

    const campaignDispatched =
      req.body.campaignDispatched !== undefined ? Boolean(req.body.campaignDispatched) : undefined;

    const customer = await prisma.customer.update({
      where: { id },
      data: {
        name: req.body.name,
        personName: req.body.personName,
        addressClean: req.body.addressClean,
        neighborhood: req.body.neighborhood,
        city: req.body.city,
        status: req.body.status,
        allowsMessages: req.body.allowsMessages,
        optOut: req.body.optOut,
        notes,
        campaignScheduled,
        campaignDispatched,
        campaignDispatchedAt:
          campaignDispatched === true
            ? new Date()
            : campaignDispatched === false
              ? null
              : undefined,
      },
    });
    res.json(customer);
  } catch {
    res.status(404).json({ error: "Cliente nao encontrado" });
  }
});

app.get("/campaigns", async (_req, res) => {
  const items = await buildCampaignStats();
  res.json({ items });
});

app.post("/campaigns", async (req, res) => {
  const name = String(req.body.name || req.body.label || "").trim();
  const scheduledDate = String(req.body.scheduledDate || "").trim();
  const sendTime = String(req.body.sendTime || "").trim();

  if (!name || !scheduledDate || !sendTime) {
    res.status(400).json({ error: "nome, data e momento de envio sao obrigatorios" });
    return;
  }

  try {
    const campaign = await prisma.campaign.create({
      data: { name, scheduledDate, sendTime },
    });
    res.status(201).json(campaign);
  } catch {
    res.status(409).json({ error: "campanha ja existe" });
  }
});

app.patch("/campaigns/:name", async (req, res) => {
  const oldName = decodeURIComponent(req.params.name).trim();
  const newName = String(req.body.name || "").trim();
  if (!oldName || !newName) {
    res.status(400).json({ error: "nome da campanha obrigatorio" });
    return;
  }

  const existing = await prisma.campaign.findUnique({ where: { name: oldName } });
  if (!existing) {
    res.status(404).json({ error: "campanha nao encontrada" });
    return;
  }

  try {
    await prisma.$transaction([
      prisma.campaign.update({ where: { name: oldName }, data: { name: newName } }),
      prisma.customer.updateMany({
        where: { campaignScheduled: oldName },
        data: { campaignScheduled: newName },
      }),
    ]);

    const customers = await prisma.customer.findMany({
      where: { campaignScheduled: newName },
      select: { id: true, notes: true },
    });

    for (const customer of customers) {
      await prisma.customer.update({
        where: { id: customer.id },
        data: { notes: mergeNotesWithoutCampaign(customer.notes, newName) },
      });
    }

    res.json({ ok: true, name: newName });
  } catch {
    res.status(409).json({ error: "nao foi possivel renomear campanha" });
  }
});

app.delete("/campaigns/:name", async (req, res) => {
  const name = decodeURIComponent(req.params.name).trim();
  if (!name) {
    res.status(400).json({ error: "campanha obrigatoria" });
    return;
  }

  const customers = await prisma.customer.findMany({
    where: { campaignScheduled: name },
    select: { id: true, notes: true },
  });

  for (const customer of customers) {
    await prisma.customer.update({
      where: { id: customer.id },
      data: {
        campaignScheduled: null,
        campaignDispatched: false,
        campaignDispatchedAt: null,
        notes: mergeNotesWithoutCampaign(customer.notes, null),
      },
    });
  }

  await prisma.campaign.deleteMany({ where: { name } });
  res.json({ ok: true, cleared: customers.length });
});

app.get("/campaigns/:name/customers", async (req, res) => {
  const campaign = decodeURIComponent(req.params.name).trim();
  const dispatched = String(req.query.dispatched || "").trim();
  const search = String(req.query.search || "").trim();

  if (!campaign) {
    res.status(400).json({ error: "campanha obrigatoria" });
    return;
  }

  const result = await fetchCampaignCustomers({
    campaign,
    search: search || undefined,
    dispatched: dispatched === "true" ? true : dispatched === "false" ? false : undefined,
    page: Number(req.query.page || 1),
    limit: Number(req.query.limit || 50),
  });

  res.json(result);
});

app.get("/campaigns/:name/prospects", async (req, res) => {
  const campaign = decodeURIComponent(req.params.name).trim();
  const status = String(req.query.status || "").trim();
  const search = String(req.query.search || "").trim();

  if (!campaign) {
    res.status(400).json({ error: "campanha obrigatoria" });
    return;
  }

  const result = await fetchCampaignProspects({
    campaign,
    status: status || undefined,
    search: search || undefined,
    page: Number(req.query.page || 1),
    limit: Number(req.query.limit || 50),
  });

  res.json(result);
});

app.post("/campaigns/:name/assign", async (req, res) => {
  const campaign = decodeURIComponent(req.params.name).trim();
  const customerIds = Array.isArray(req.body.customerIds)
    ? req.body.customerIds.map(Number).filter((id: number) => id > 0)
    : [];

  if (!campaign) {
    res.status(400).json({ error: "campanha obrigatoria" });
    return;
  }

  if (!customerIds.length) {
    res.status(400).json({ error: "selecione ao menos um cliente" });
    return;
  }

  try {
    const updated = await assignCustomersToCampaign(campaign, customerIds);
    res.json({ ok: true, campaign, updated });
  } catch (err) {
    res.status(400).json({
      error: err instanceof Error ? err.message : "nao foi possivel add clientes",
    });
  }
});

app.post("/campaigns/:name/unassign", async (req, res) => {
  const campaign = decodeURIComponent(req.params.name).trim();
  const customerIds = Array.isArray(req.body.customerIds)
    ? req.body.customerIds.map(Number).filter((id: number) => id > 0)
    : [];

  if (!campaign) {
    res.status(400).json({ error: "campanha obrigatoria" });
    return;
  }

  if (!customerIds.length) {
    res.status(400).json({ error: "selecione ao menos um cliente" });
    return;
  }

  try {
    const updated = await removeCustomersFromCampaign(campaign, customerIds);
    res.json({ ok: true, campaign, updated });
  } catch (err) {
    res.status(400).json({
      error: err instanceof Error ? err.message : "nao foi possivel remover clientes",
    });
  }
});

app.post("/campaigns/dispatch", async (req, res) => {
  const campaign = String(req.body.campaign || "").trim();
  const customerIds = Array.isArray(req.body.customerIds)
    ? req.body.customerIds.map(Number).filter((id: number) => id > 0)
    : undefined;

  if (!campaign) {
    res.status(400).json({ error: "campanha obrigatoria" });
    return;
  }

  const result = await prisma.customer.updateMany({
    where: {
      campaignScheduled: campaign,
      campaignDispatched: false,
      optOut: false,
      ...(customerIds?.length ? { id: { in: customerIds } } : {}),
    },
    data: {
      campaignDispatched: true,
      campaignDispatchedAt: new Date(),
    },
  });

  res.json({ ok: true, campaign, updated: result.count });
});

async function sendCampaignCsv(
  res: express.Response,
  campaign: string,
  customerIds?: number[],
  suffix = "export"
) {
  const customers = await fetchCampaignExportRows(campaign, customerIds);
  const csv = customersToMchatCsv(customers);
  const safeName = campaign.replace(/[^\w\-]+/g, "_");
  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader("Content-Disposition", `attachment; filename="mchat_${safeName}_${suffix}.csv"`);
  res.send(csv);
}

app.post("/campaigns/export", async (req, res) => {
  const campaign = String(req.body.campaign || "").trim();
  const customerIds = Array.isArray(req.body.customerIds)
    ? req.body.customerIds.map(Number).filter((id: number) => id > 0)
    : undefined;
  const pendingOnly = req.body.pendingOnly !== false;

  if (!campaign) {
    res.status(400).json({ error: "campanha obrigatoria" });
    return;
  }

  if (customerIds?.length) {
    await sendCampaignCsv(res, campaign, customerIds, "selecionados");
    return;
  }

  const customers = await prisma.customer.findMany({
    where: {
      campaignScheduled: campaign,
      optOut: false,
      ...(pendingOnly ? { campaignDispatched: false } : {}),
    },
    orderBy: [{ personName: "asc" }, { name: "asc" }],
    select: {
      personName: true,
      name: true,
      phoneNormalized: true,
      notes: true,
      mchatTag: true,
    },
  });

  const csv = customersToMchatCsv(customers);
  const safeName = campaign.replace(/[^\w\-]+/g, "_");
  const suffix = pendingOnly ? "pendentes" : "todos";
  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader("Content-Disposition", `attachment; filename="mchat_${safeName}_${suffix}.csv"`);
  res.send(csv);
});

app.get("/campaigns/export", async (req, res) => {
  const campaign = String(req.query.campaign || "").trim();
  const pendingOnly = String(req.query.pending || "true") !== "false";
  const idsParam = String(req.query.ids || "").trim();
  const customerIds = idsParam
    ? idsParam.split(",").map(Number).filter((id) => id > 0)
    : undefined;

  if (!campaign) {
    res.status(400).json({ error: "campanha obrigatoria" });
    return;
  }

  if (customerIds?.length) {
    await sendCampaignCsv(res, campaign, customerIds, "selecionados");
    return;
  }

  const customers = await prisma.customer.findMany({
    where: {
      campaignScheduled: campaign,
      optOut: false,
      ...(pendingOnly ? { campaignDispatched: false } : {}),
    },
    orderBy: [{ personName: "asc" }, { name: "asc" }],
    select: {
      personName: true,
      name: true,
      phoneNormalized: true,
      notes: true,
      mchatTag: true,
    },
  });

  const csv = customersToMchatCsv(customers);
  const suffix = pendingOnly ? "pendentes" : "todos";
  const safeName = campaign.replace(/[^\w\-]+/g, "_");
  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader("Content-Disposition", `attachment; filename="mchat_${safeName}_${suffix}.csv"`);
  res.send(csv);
});

app.get("/orders", async (req, res) => {
  const limit = Math.min(Number(req.query.limit || 30), 100);
  const page = Math.max(Number(req.query.page || 1), 1);
  const status = String(req.query.status || "").trim();
  const skip = (page - 1) * limit;
  const where = status ? { status } : {};

  const [items, total] = await Promise.all([
    prisma.order.findMany({
      where,
      orderBy: { orderDate: "desc" },
      skip,
      take: limit,
      include: {
        customer: {
          select: {
            id: true,
            name: true,
            personName: true,
            phoneNormalized: true,
          },
        },
        delivery: true,
        items: true,
      },
    }),
    prisma.order.count({ where }),
  ]);

  res.json({ items, total, page, limit });
});

app.post("/orders", async (req, res) => {
  try {
    const order = await createOrderFromBody(req.body);
    res.status(201).json(order);
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : "falha ao criar pedido" });
  }
});

app.post("/orders/:id/cancel", async (req, res) => {
  const id = Number(req.params.id);
  const auth = (req as import("express").Request & { auth?: { userId: number } }).auth;
  try {
    const order = await cancelOrderById(id, auth?.userId);
    res.json(order);
  } catch (err) {
    const message = err instanceof Error ? err.message : "falha ao cancelar pedido";
    const status = message.includes("nao encontrado") ? 404 : 400;
    res.status(status).json({ error: message });
  }
});

registerCrmRoutes(app);

runStartupSeed().catch((err) => {
  console.error("Seed error:", err);
});

app.listen(port, "0.0.0.0", () => {
  console.log(`LimeiraGas API http://0.0.0.0:${port}`);
});
