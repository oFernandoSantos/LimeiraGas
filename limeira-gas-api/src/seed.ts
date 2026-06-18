import { prisma } from "./prisma.js";
import { ensureDefaultUsers } from "./auth.js";

const DEFAULT_PRODUCTS = [
  { name: "Gas P13", category: "gas", sku: "GAS-P13", unit: "botijao", salePrice: 110, cost: 85, stock: 50, minStock: 10 },
  { name: "Agua 20L", category: "agua", sku: "AGUA-20L", unit: "unidade", salePrice: 18, cost: 10, stock: 80, minStock: 20 },
  { name: "Gelo", category: "gelo", sku: "GELO-001", unit: "pacote", salePrice: 8, cost: 4, stock: 30, minStock: 10 },
  { name: "Carvao", category: "carvao", sku: "CARVAO-001", unit: "pacote", salePrice: 25, cost: 15, stock: 20, minStock: 5 },
  { name: "Cerveja", category: "bebidas", sku: "CERV-001", unit: "unidade", salePrice: 5, cost: 3, stock: 100, minStock: 24 },
  { name: "Refrigerante", category: "bebidas", sku: "REFRI-001", unit: "unidade", salePrice: 8, cost: 4, stock: 60, minStock: 12 },
  { name: "Energetico", category: "bebidas", sku: "ENER-001", unit: "unidade", salePrice: 12, cost: 7, stock: 40, minStock: 12 },
  { name: "Combo churrasco", category: "combos", sku: "COMBO-CHUR", unit: "unidade", salePrice: 140, cost: 100, stock: 10, minStock: 3 },
];

const DEFAULT_SETTINGS: Record<string, string> = {
  company_name: "LimeiraGas",
  whatsapp: "5541999999999",
  instagram: "https://instagram.com/",
  repurchase_days: "28",
  city: "Colombo-PR",
  allow_negative_stock: "false",
};

export async function runStartupSeed() {
  await ensureDefaultUsers();

  for (const product of DEFAULT_PRODUCTS) {
    await prisma.product.upsert({
      where: { name: product.name },
      create: product,
      update: {},
    });
  }

  for (const [key, value] of Object.entries(DEFAULT_SETTINGS)) {
    await prisma.appSetting.upsert({
      where: { key },
      create: { key, value },
      update: {},
    });
  }
}
