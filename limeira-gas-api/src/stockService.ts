import type { Prisma } from "@prisma/client";
import { prisma } from "./prisma.js";

type Db = Prisma.TransactionClient | typeof prisma;

export async function getAppSetting(key: string, fallback = "") {
  const row = await prisma.appSetting.findUnique({ where: { key } });
  return row?.value ?? fallback;
}

export async function allowNegativeStock(db: Db = prisma) {
  const row = await db.appSetting.findUnique({ where: { key: "allow_negative_stock" } });
  return (row?.value ?? "false") === "true";
}

type MovementInput = {
  productId: number;
  movementType: string;
  quantity: number;
  reason?: string;
  referenceType?: string;
  referenceId?: number;
  userId?: number;
  notes?: string;
  unitCost?: number;
};

export function normalizeProductName(name: string) {
  return name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

export async function applyStockMovement(input: MovementInput, db: Db = prisma) {
  const allowNegative = await allowNegativeStock(db);

  const product = await db.product.findUnique({ where: { id: input.productId } });
  if (!product) throw new Error("produto nao encontrado");

  const previous = product.stock;
  let delta = 0;
  let newStock = previous;

  switch (input.movementType) {
    case "entrada":
    case "devolucao":
    case "cancelamento_venda":
      delta = Math.abs(input.quantity);
      newStock = previous + delta;
      break;
    case "saida_manual":
    case "saida_venda":
      delta = -Math.abs(input.quantity);
      newStock = previous + delta;
      break;
    case "ajuste":
      newStock = input.quantity;
      delta = newStock - previous;
      break;
    default:
      throw new Error("tipo de movimentacao invalido");
  }

  if (newStock < 0 && !allowNegative) {
    throw new Error(`estoque insuficiente para ${product.name}`);
  }

  const movement = await db.stockMovement.create({
    data: {
      productId: product.id,
      movementType: input.movementType,
      quantity: Math.abs(delta) || Math.abs(input.quantity),
      previousStock: previous,
      newStock,
      unitCost: input.unitCost ?? product.cost,
      reason: input.reason || null,
      referenceType: input.referenceType || null,
      referenceId: input.referenceId ?? null,
      userId: input.userId ?? null,
      notes: input.notes || null,
    },
  });

  const updated = await db.product.update({
    where: { id: product.id },
    data: { stock: newStock },
  });

  return { movement, product: updated };
}

export async function findProductForOrder(
  productName: string,
  productId?: number | null,
  db: Db = prisma
) {
  if (productId) {
    const byId = await db.product.findUnique({ where: { id: productId } });
    if (byId) return byId;
  }

  const normalized = productName.trim();
  if (!normalized) return null;

  const exact = await db.product.findFirst({ where: { name: normalized } });
  if (exact) return exact;

  const target = normalizeProductName(normalized);
  const catalog = await db.product.findMany({ where: { active: true }, orderBy: { name: "asc" } });

  const byNorm = catalog.find((item) => normalizeProductName(item.name) === target);
  if (byNorm) return byNorm;

  const byContains = catalog.find((item) => {
    const itemNorm = normalizeProductName(item.name);
    return itemNorm.includes(target) || target.includes(itemNorm);
  });
  if (byContains) return byContains;

  return db.product.findFirst({
    where: { name: { contains: normalized.slice(0, 20) } },
  });
}

type OrderLine = {
  productId: number | null;
  productName: string;
  quantity: number;
};

async function resolveOrderLines(orderId: number, db: Db): Promise<OrderLine[]> {
  const order = await db.order.findUnique({
    where: { id: orderId },
    include: { items: true },
  });
  if (!order) throw new Error("pedido nao encontrado");

  if (order.items.length > 0) {
    return order.items.map((item) => ({
      productId: item.productId,
      productName: item.productName,
      quantity: item.quantity,
    }));
  }

  return [
    {
      productId: order.productId,
      productName: order.product,
      quantity: order.quantity,
    },
  ];
}

type StockOrderResult = { skipped: true } | { skipped: false; items: number };

async function deductStockForOrderTx(
  orderId: number,
  userId: number | undefined,
  db: Prisma.TransactionClient
): Promise<StockOrderResult> {
  const order = await db.order.findUnique({ where: { id: orderId } });
  if (!order) throw new Error("pedido nao encontrado");
  if (order.stockDeducted) return { skipped: true };

  const lines = await resolveOrderLines(orderId, db);
  let moved = 0;

  for (const line of lines) {
    const product = await findProductForOrder(line.productName, line.productId, db);
    if (!product) {
      throw new Error(`produto nao encontrado no catalogo: ${line.productName}`);
    }

    await applyStockMovement(
      {
        productId: product.id,
        movementType: "saida_venda",
        quantity: line.quantity,
        reason: `Saida automatica — pedido #${order.id} entregue`,
        referenceType: "order",
        referenceId: order.id,
        userId,
      },
      db
    );
    moved += 1;
  }

  if (moved === 0) throw new Error("pedido sem itens para baixar estoque");

  await db.order.update({
    where: { id: order.id },
    data: { stockDeducted: true },
  });

  return { skipped: false, items: moved };
}

export async function deductStockForOrder(
  orderId: number,
  userId?: number,
  db?: Prisma.TransactionClient
): Promise<StockOrderResult> {
  if (db) return deductStockForOrderTx(orderId, userId, db);
  return prisma.$transaction((tx) => deductStockForOrderTx(orderId, userId, tx));
}

async function restoreStockForOrderTx(
  orderId: number,
  userId: number | undefined,
  db: Prisma.TransactionClient
): Promise<{ skipped: true } | { skipped: false }> {
  const order = await db.order.findUnique({ where: { id: orderId } });
  if (!order) throw new Error("pedido nao encontrado");
  if (!order.stockDeducted) return { skipped: true };

  const lines = await resolveOrderLines(orderId, db);

  for (const line of lines) {
    const product = await findProductForOrder(line.productName, line.productId, db);
    if (!product) {
      throw new Error(`produto nao encontrado no catalogo: ${line.productName}`);
    }

    await applyStockMovement(
      {
        productId: product.id,
        movementType: "cancelamento_venda",
        quantity: line.quantity,
        reason: `Entrada automatica — estorno pedido #${order.id}`,
        referenceType: "order",
        referenceId: order.id,
        userId,
      },
      db
    );
  }

  await db.order.update({
    where: { id: order.id },
    data: { stockDeducted: false },
  });

  return { skipped: false };
}

export async function restoreStockForOrder(
  orderId: number,
  userId?: number,
  db?: Prisma.TransactionClient
): Promise<{ skipped: true } | { skipped: false }> {
  if (db) return restoreStockForOrderTx(orderId, userId, db);
  return prisma.$transaction((tx) => restoreStockForOrderTx(orderId, userId, tx));
}

export async function completeDeliveryWithStock(
  deliveryId: number,
  userId?: number,
  extra?: { driver?: string; notes?: string }
) {
  return prisma.$transaction(async (tx) => {
    const existing = await tx.delivery.findUnique({
      where: { id: deliveryId },
      include: { order: true },
    });
    if (!existing) throw new Error("entrega nao encontrada");

    if (!existing.order?.stockDeducted) {
      await deductStockForOrder(existing.orderId, userId, tx);
    }

    await tx.order.update({
      where: { id: existing.orderId },
      data: { status: "entregue" },
    });

    return tx.delivery.update({
      where: { id: deliveryId },
      data: {
        status: "entregue",
        deliveredAt: existing.deliveredAt ?? new Date(),
        driver: extra?.driver !== undefined ? extra.driver : undefined,
        notes: extra?.notes !== undefined ? extra.notes : undefined,
      },
      include: { order: true },
    });
  });
}

export function validateProductNumbers(payload: {
  salePrice?: number;
  cost?: number;
  minStock?: number;
  stock?: number;
}) {
  if (payload.salePrice !== undefined && payload.salePrice < 0) {
    throw new Error("preco de venda nao pode ser negativo");
  }
  if (payload.cost !== undefined && payload.cost < 0) {
    throw new Error("custo nao pode ser negativo");
  }
  if (payload.minStock !== undefined && payload.minStock < 0) {
    throw new Error("estoque minimo nao pode ser negativo");
  }
  if (payload.stock !== undefined && payload.stock < 0) {
    throw new Error("estoque nao pode ser negativo");
  }
}
