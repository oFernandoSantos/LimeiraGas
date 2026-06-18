import { prisma } from "../src/prisma.js";

async function main() {
  const rows = await prisma.customer.groupBy({
    by: ["campaignScheduled"],
    _count: true,
    where: { campaignScheduled: { not: null } },
    orderBy: { campaignScheduled: "asc" },
  });

  console.log("Campanhas no banco:");
  for (const row of rows) {
    console.log(`  ${row.campaignScheduled}: ${row._count}`);
  }

  const withoutField = await prisma.customer.count({
    where: {
      campaignScheduled: null,
      notes: { contains: "campanha:" },
    },
  });
  console.log(`Com campanha nas notes mas sem campo: ${withoutField}`);
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
