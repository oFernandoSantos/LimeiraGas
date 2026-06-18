import { prisma } from "./prisma.js";
import { completeDeliveryWithStock, findProductForOrder, restoreStockForOrder } from "./stockService.js";

export type OrderItemInput = {
  productId?: number | null;
  product?: string;
  quantity?: number;
  unitPrice?: number;
};

type ResolvedItem = {
  productId: number | null;
  productName: string;
  quantity: number;
  unitPrice: number;
  subtotal: number;
};

export async function resolveOrderItem(input: OrderItemInput): Promise<ResolvedItem> {
  const catalogProduct = input.productId
    ? await prisma.product.findUnique({ where: { id: Number(input.productId) } })
    : input.product
      ? await findProductForOrder(String(input.product), null)
      : null;

  if (catalogProduct && !catalogProduct.active) {
    throw new Error(`produto inativo: ${catalogProduct.name}`);
  }

  const productName = catalogProduct?.name || String(input.product || "").trim();
  if (!productName) throw new Error("produto obrigatorio");

  const quantity = Math.max(1, Number(input.quantity || 1));
  const unitPrice =
    input.unitPrice !== undefined && input.unitPrice !== null
      ? Number(input.unitPrice)
      : catalogProduct?.salePrice ?? 0;
  const subtotal = unitPrice * quantity;

  return {
    productId: catalogProduct?.id ?? null,
    productName,
    quantity,
    unitPrice,
    subtotal,
  };
}

export async function createOrderFromBody(body: Record<string, unknown>) {
  const customerId = Number(body.customerId);
  if (!customerId) throw new Error("customerId obrigatorio");

  const customer = await prisma.customer.findUnique({ where: { id: customerId } });
  if (!customer) throw new Error("cliente nao encontrado");

  const rawItems = Array.isArray(body.items) ? (body.items as OrderItemInput[]) : null;
  let resolvedItems: ResolvedItem[];

  if (rawItems && rawItems.length > 0) {
    resolvedItems = await Promise.all(rawItems.map((item) => resolveOrderItem(item)));
  } else {
    const productName = String(body.product || "").trim();
    const productId = body.productId ? Number(body.productId) : null;
    if (!productName && !productId) throw new Error("customerId e product obrigatorios");

    const quantity = Number(body.quantity || 1);
    const catalogProduct = productId
      ? await prisma.product.findUnique({ where: { id: productId } })
      : await findProductForOrder(productName, null);

    let unitPrice: number | undefined;
    if (body.totalAmount !== undefined && body.totalAmount !== null) {
      unitPrice = Number(body.totalAmount) / Math.max(quantity, 1);
    }

    resolvedItems = [
      await resolveOrderItem({
        productId: catalogProduct?.id ?? productId,
        product: catalogProduct?.name || productName,
        quantity,
        unitPrice,
      }),
    ];
  }

  const computedTotal = resolvedItems.reduce((sum, item) => sum + item.subtotal, 0);
  const totalAmount =
    body.totalAmount !== undefined && body.totalAmount !== null
      ? Number(body.totalAmount)
      : computedTotal;

  const summaryProduct =
    resolvedItems.length === 1
      ? resolvedItems[0].productName
      : resolvedItems.map((i) => i.productName).join(", ");
  const summaryQuantity = resolvedItems.reduce((sum, item) => sum + item.quantity, 0);
  const primaryProductId = resolvedItems[0]?.productId ?? null;
  const topProduct = resolvedItems[0]?.productName || summaryProduct;

  const order = await prisma.order.create({
    data: {
      customerId,
      productId: primaryProductId,
      product: summaryProduct,
      quantity: summaryQuantity,
      totalAmount,
      paymentMethod: body.paymentMethod ? String(body.paymentMethod) : null,
      status: body.status ? String(body.status) : "recebido",
      originChannel: body.originChannel ? String(body.originChannel) : "app",
      notes: body.notes ? String(body.notes) : null,
      items: {
        create: resolvedItems.map((item) => ({
          productId: item.productId,
          productName: item.productName,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          subtotal: item.subtotal,
        })),
      },
      delivery: {
        create: { status: "pendente" },
      },
    },
    include: { delivery: true, items: true },
  });

  const repurchaseDays = topProduct.toLowerCase().includes("gas") ? 28 : 45;
  const nextContact = new Date();
  nextContact.setDate(nextContact.getDate() + repurchaseDays);

  await prisma.customer.update({
    where: { id: customerId },
    data: {
      lastOrderDate: new Date(),
      nextContactDate: nextContact,
      status: "cliente_confirmado",
      isRealClient: true,
      score: { increment: 10 },
      hasDelivery: true,
      topProduct,
    },
  });

  return order;
}

export async function cancelOrderById(orderId: number, userId?: number) {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: { delivery: true },
  });

  if (!order) throw new Error("pedido nao encontrado");
  if (order.status === "cancelado") throw new Error("pedido ja cancelado");

  if (order.stockDeducted) {
    await restoreStockForOrder(orderId, userId);
  }

  if (order.delivery && !["cancelado", "entregue"].includes(order.delivery.status)) {
    await prisma.delivery.update({
      where: { id: order.delivery.id },
      data: { status: "cancelado" },
    });
  }

  return prisma.order.update({
    where: { id: orderId },
    data: { status: "cancelado" },
    include: { delivery: true, items: true },
  });
}

export async function markOrderDelivered(orderId: number, userId?: number) {
  const order = await prisma.order.findUnique({ where: { id: orderId }, include: { delivery: true } });
  if (!order) throw new Error("pedido nao encontrado");
  if (order.status === "cancelado") throw new Error("pedido cancelado");

  if (order.delivery) {
    return completeDeliveryWithStock(order.delivery.id, userId);
  }

  if (!order.stockDeducted) {
    const { deductStockForOrder } = await import("./stockService.js");
    await deductStockForOrder(orderId, userId);
  }

  return prisma.order.update({
    where: { id: orderId },
    data: { status: "entregue" },
    include: { delivery: true, items: true },
  });
}
