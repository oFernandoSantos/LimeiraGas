import { prisma } from "./prisma.js";

function normalizePhone(raw: string) {
  const digits = raw.replace(/\D/g, "");
  if (!digits) return "";
  if (digits.length === 10 || digits.length === 11) return `55${digits}`;
  if (digits.startsWith("55") && digits.length >= 12) return digits;
  return digits;
}

function parseCsvLine(line: string, delimiter: string) {
  const cells: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
      continue;
    }
    if (ch === delimiter && !inQuotes) {
      cells.push(current.trim());
      current = "";
      continue;
    }
    current += ch;
  }
  cells.push(current.trim());
  return cells;
}

export type ImportMapping = {
  name?: string;
  phone?: string;
  origin?: string;
  notes?: string;
  neighborhood?: string;
  address?: string;
};

export async function importCustomersFromCsv(params: {
  csv: string;
  mapping: ImportMapping;
  originDefault?: string;
  dryRun?: boolean;
}) {
  const lines = params.csv.replace(/\r\n/g, "\n").replace(/\r/g, "\n").split("\n").filter((l) => l.trim());
  if (lines.length < 2) {
    throw new Error("CSV vazio ou sem dados");
  }

  const delimiter = lines[0].includes(";") ? ";" : ",";
  const headers = parseCsvLine(lines[0], delimiter).map((h) => h.toLowerCase());

  const col = (row: string[], key?: string) => {
    if (!key) return "";
    const idx = headers.indexOf(key.toLowerCase());
    return idx >= 0 ? row[idx] || "" : "";
  };

  const report = {
    read: 0,
    imported: 0,
    updated: 0,
    duplicates: 0,
    invalidPhones: 0,
    noPhone: 0,
    noName: 0,
    errors: [] as string[],
  };

  const job = params.dryRun
    ? null
    : await prisma.importJob.create({ data: { filename: "upload.csv", status: "running" } });

  for (let i = 1; i < lines.length; i += 1) {
    report.read += 1;
    const row = parseCsvLine(lines[i], delimiter);
    const name = col(row, params.mapping.name) || col(row, "nome") || col(row, "name");
    const phoneRaw = col(row, params.mapping.phone) || col(row, "telefone") || col(row, "phone") || col(row, "celular");
    const phone = normalizePhone(phoneRaw);

    if (!phone) {
      report.noPhone += 1;
      continue;
    }
    if (phone.length < 12) {
      report.invalidPhones += 1;
      continue;
    }
    if (!name) report.noName += 1;

    const existing = await prisma.customer.findUnique({ where: { phoneNormalized: phone } });
    if (existing) {
      report.duplicates += 1;
      if (params.dryRun) continue;
      await prisma.customer.update({
        where: { id: existing.id },
        data: {
          name: name || existing.name,
          personName: name || existing.personName,
          neighborhood: col(row, params.mapping.neighborhood) || existing.neighborhood,
          addressClean: col(row, params.mapping.address) || existing.addressClean,
          notes: col(row, params.mapping.notes) || existing.notes,
          origin: col(row, params.mapping.origin) || params.originDefault || existing.origin,
        },
      });
      report.updated += 1;
      continue;
    }

    if (params.dryRun) {
      report.imported += 1;
      continue;
    }

    await prisma.customer.create({
      data: {
        phoneNormalized: phone,
        phoneOriginal: phoneRaw || phone,
        name: name || null,
        personName: name || null,
        neighborhood: col(row, params.mapping.neighborhood) || null,
        addressClean: col(row, params.mapping.address) || null,
        notes: col(row, params.mapping.notes) || null,
        origin: col(row, params.mapping.origin) || params.originDefault || "importacao",
        sources: params.originDefault || "importacao",
        status: "nao_classificado",
        priority: "baixa",
        allowsMessages: false,
        optOut: false,
        isRealClient: false,
        city: "Colombo-PR",
      },
    });
    report.imported += 1;
  }

  if (job) {
    await prisma.importJob.update({
      where: { id: job.id },
      data: { status: "done", report: JSON.stringify(report) },
    });
  }

  return report;
}
