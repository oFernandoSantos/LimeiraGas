import fs from "fs";
import { prisma } from "../src/prisma.js";

const dbPath = "prisma/dev.db";
const sizeMb = fs.existsSync(dbPath) ? fs.statSync(dbPath).size / 1024 / 1024 : 0;

const [
  total,
  withAddress,
  confirmed,
  provavel,
  naoClass,
  entrega,
  prontoWpp,
  optOut,
  allowsMsg,
  orders,
  deliveries,
] = await Promise.all([
  prisma.customer.count(),
  prisma.customer.count({ where: { addressClean: { not: null } } }),
  prisma.customer.count({ where: { status: "cliente_confirmado" } }),
  prisma.customer.count({ where: { status: "cliente_provavel" } }),
  prisma.customer.count({ where: { status: "nao_classificado" } }),
  prisma.customer.count({ where: { hasDelivery: true } }),
  prisma.customer.count({ where: { readyWhatsapp: true } }),
  prisma.customer.count({ where: { optOut: true } }),
  prisma.customer.count({ where: { allowsMessages: true } }),
  prisma.order.count(),
  prisma.delivery.count(),
]);

const sample = await prisma.customer.findMany({
  orderBy: { score: "desc" },
  take: 3,
  select: {
    phoneNormalized: true,
    personName: true,
    name: true,
    status: true,
    score: true,
    addressClean: true,
  },
});

console.log(JSON.stringify({ sizeMb, total, withAddress, confirmed, provavel, naoClass, entrega, prontoWpp, optOut, allowsMsg, orders, deliveries, sample }, null, 2));

await prisma.$disconnect();
