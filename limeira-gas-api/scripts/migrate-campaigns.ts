import { prisma } from "../src/prisma.js";
import { mergeNotesWithoutCampaign, parseCampaignFromNotes } from "../src/campaigns.js";

async function main() {
  const customers = await prisma.customer.findMany({
    select: { id: true, notes: true, campaignScheduled: true },
  });

  let updated = 0;
  for (const customer of customers) {
    const fromNotes = parseCampaignFromNotes(customer.notes);
    if (!fromNotes && !customer.campaignScheduled) continue;

    const campaign = fromNotes || customer.campaignScheduled;
    await prisma.customer.update({
      where: { id: customer.id },
      data: {
        campaignScheduled: campaign,
        notes: mergeNotesWithoutCampaign(customer.notes, campaign),
      },
    });
    updated += 1;
  }

  console.log(`Campanhas migradas/atualizadas: ${updated}`);
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
