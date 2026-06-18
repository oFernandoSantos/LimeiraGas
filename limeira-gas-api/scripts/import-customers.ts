import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { prisma } from "../src/prisma.js";
import { parseCampaignFromNotes } from "../src/campaigns.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CSV_PATH = path.resolve(__dirname, "../../data/base-unificada.csv");

function parseCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const char = line[i];
    if (char === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
      continue;
    }
    if (char === "," && !inQuotes) {
      result.push(current);
      current = "";
      continue;
    }
    current += char;
  }
  result.push(current);
  return result;
}

function yesNo(value: string | undefined): boolean {
  return (value || "").trim().toLowerCase() === "sim";
}

async function main() {
  if (!fs.existsSync(CSV_PATH)) {
    throw new Error(`CSV nao encontrado: ${CSV_PATH}`);
  }

  const raw = fs.readFileSync(CSV_PATH, "utf8").replace(/^\uFEFF/, "");
  const lines = raw.split(/\r?\n/).filter(Boolean);
  const header = parseCsvLine(lines[0]);
  const index = Object.fromEntries(header.map((col, i) => [col, i]));

  let imported = 0;
  let skipped = 0;

  for (let lineNo = 1; lineNo < lines.length; lineNo += 1) {
    const cols = parseCsvLine(lines[lineNo]);
    const phone = (cols[index.telefone_normalizado] || "").replace(/\D/g, "");
    if (!phone) {
      skipped += 1;
      continue;
    }

    await prisma.customer.upsert({
      where: { phoneNormalized: phone },
      create: {
        phoneNormalized: phone,
        phoneOriginal: cols[index.telefone_original] || phone,
        name: cols[index.nome] || null,
        personName: cols[index.nome_pessoa] || null,
        sources: cols[index.fontes] || null,
        hasDelivery: yesNo(cols[index.tem_entrega]),
        mchatTag: cols[index.tag_mchat] || null,
        readyWhatsapp: yesNo(cols[index.pronto_wpp]),
        score: Number(cols[index.score] || 0),
        status: cols[index.status] || "nao_classificado",
        address: cols[index.endereco] || null,
        addressClean: cols[index.endereco_limpo] || null,
        neighborhood: cols[index.bairro] || null,
        city: cols[index.cidade] || null,
        notes: cols[index.observacao] || null,
        campaignScheduled: parseCampaignFromNotes(cols[index.observacao] || null),
        allowsMessages: yesNo(cols[index.allows_messages]),
        optOut: yesNo(cols[index.opt_out]),
      },
      update: {
        phoneOriginal: cols[index.telefone_original] || phone,
        name: cols[index.nome] || null,
        personName: cols[index.nome_pessoa] || null,
        sources: cols[index.fontes] || null,
        hasDelivery: yesNo(cols[index.tem_entrega]),
        mchatTag: cols[index.tag_mchat] || null,
        readyWhatsapp: yesNo(cols[index.pronto_wpp]),
        score: Number(cols[index.score] || 0),
        status: cols[index.status] || "nao_classificado",
        address: cols[index.endereco] || null,
        addressClean: cols[index.endereco_limpo] || null,
        neighborhood: cols[index.bairro] || null,
        city: cols[index.cidade] || null,
        notes: cols[index.observacao] || null,
        campaignScheduled: parseCampaignFromNotes(cols[index.observacao] || null),
        allowsMessages: yesNo(cols[index.allows_messages]),
        optOut: yesNo(cols[index.opt_out]),
      },
    });

    imported += 1;
    if (imported % 1000 === 0) {
      console.log(`Importados: ${imported}`);
    }
  }

  const total = await prisma.customer.count();
  console.log(`Concluido. Importados nesta execucao: ${imported}. Skipped: ${skipped}. Total DB: ${total}`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
