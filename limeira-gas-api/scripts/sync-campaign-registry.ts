import { prisma } from "../src/prisma.js";

async function main() {
  const names = await prisma.customer.findMany({
    where: {
      campaignScheduled: { not: null },
      NOT: { campaignScheduled: "" },
    },
    distinct: ["campaignScheduled"],
    select: { campaignScheduled: true },
  });

  let created = 0;
  for (const row of names) {
    const name = row.campaignScheduled?.trim();
    if (!name) continue;
    await prisma.campaign.upsert({
      where: { name },
      create: { name },
      update: {},
    });
    created += 1;
  }

  console.log(`Campanhas no registro: ${created}`);
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
