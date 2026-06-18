import { prisma } from "./prisma.js";

export function parseCampaignFromNotes(notes: string | null | undefined): string | null {
  if (!notes) return null;
  const match = notes.match(/campanha:\s*([^|,]+)/i);
  const value = match?.[1]?.trim();
  return value || null;
}

export function mergeNotesWithoutCampaign(notes: string | null | undefined, campaign: string | null): string | null {
  const parts = (notes || "")
    .split("|")
    .map((p) => p.trim())
    .filter((p) => p && !/^campanha:/i.test(p));

  if (campaign?.trim()) {
    parts.push(`campanha: ${campaign.trim()}`);
  }

  return parts.length > 0 ? parts.join(" | ") : null;
}

const CSV_DELIMITER = ";";

export function csvEscape(value: string, delimiter = CSV_DELIMITER): string {
  if (value.includes('"') || value.includes(delimiter) || value.includes("\n") || value.includes("\r")) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

export function customersToMchatCsv(
  rows: Array<{
    personName: string | null;
    name: string | null;
    phoneNormalized: string;
    birthDate?: string | null;
    notes: string | null;
    mchatTag: string | null;
  }>
): string {
  const header = ["Nome", "Telefone", "Data de Nascimento", "Observação", "Etiquetas"].join(CSV_DELIMITER);

  const lines = rows.map((row) => {
    const nome = row.personName || row.name || "";
    const telefone = row.phoneNormalized.startsWith("55")
      ? row.phoneNormalized.slice(2)
      : row.phoneNormalized;
    return [
      csvEscape(nome),
      csvEscape(telefone),
      csvEscape(row.birthDate || ""),
      csvEscape(row.notes || ""),
      csvEscape(row.mchatTag || ""),
    ].join(CSV_DELIMITER);
  });

  return `\uFEFF${header}\r\n${lines.join("\r\n")}\r\n`;
}

export type CampaignStats = {
  name: string;
  scheduledDate?: string | null;
  sendTime?: string | null;
  total: number;
  dispatched: number;
  pending: number;
};

export async function buildCampaignStats(): Promise<CampaignStats[]> {
  const [registry, rows] = await Promise.all([
    prisma.campaign.findMany({ orderBy: { name: "asc" } }),
    prisma.customer.findMany({
      where: {
        campaignScheduled: { not: null },
        NOT: { campaignScheduled: "" },
        optOut: false,
      },
      select: { campaignScheduled: true, campaignDispatched: true },
    }),
  ]);

  const map = new Map<string, CampaignStats>();
  for (const campaign of registry) {
    map.set(campaign.name, {
      name: campaign.name,
      scheduledDate: campaign.scheduledDate,
      sendTime: campaign.sendTime,
      total: 0,
      dispatched: 0,
      pending: 0,
    });
  }

  for (const row of rows) {
    const name = row.campaignScheduled?.trim();
    if (!name) continue;
    const current = map.get(name) || { name, total: 0, dispatched: 0, pending: 0 };
    current.total += 1;
    if (row.campaignDispatched) current.dispatched += 1;
    else current.pending += 1;
    map.set(name, current);
  }

  return [...map.values()].sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
}

export async function fetchCampaignCustomers(params: {
  campaign: string;
  dispatched?: boolean;
  page?: number;
  limit?: number;
  search?: string;
}) {
  const limit = Math.min(params.limit || 50, 200);
  const page = Math.max(params.page || 1, 1);
  const skip = (page - 1) * limit;

  const where: Record<string, unknown> = {
    campaignScheduled: params.campaign,
    optOut: false,
  };

  if (params.dispatched === true) where.campaignDispatched = true;
  if (params.dispatched === false) where.campaignDispatched = false;

  if (params.search) {
    const digits = params.search.replace(/\D/g, "");
    where.OR = [
      { name: { contains: params.search } },
      { personName: { contains: params.search } },
      { phoneNormalized: { contains: digits.length >= 4 ? digits : params.search } },
    ];
  }

  const [items, total] = await Promise.all([
    prisma.customer.findMany({
      where,
      orderBy: [{ score: "desc" }, { personName: "asc" }, { name: "asc" }],
      skip,
      take: limit,
      select: campaignCustomerSelect,
    }),
    prisma.customer.count({ where }),
  ]);

  return { items, total, page, limit };
}

const campaignCustomerSelect = {
  id: true,
  name: true,
  personName: true,
  phoneNormalized: true,
  campaignScheduled: true,
  campaignDispatched: true,
  campaignDispatchedAt: true,
  mchatTag: true,
  notes: true,
  status: true,
  score: true,
  addressClean: true,
} as const;

export async function fetchCampaignProspects(params: {
  campaign: string;
  status?: string;
  page?: number;
  limit?: number;
  search?: string;
}) {
  const limit = Math.min(params.limit || 50, 200);
  const page = Math.max(params.page || 1, 1);
  const skip = (page - 1) * limit;

  const filters: string[] = ["opt_out = false", "campaign_dispatched = false"];
  const values: unknown[] = [];

  if (params.status) {
    filters.push("status = ?");
    values.push(params.status);
  }

  if (params.search) {
    const digits = params.search.replace(/\D/g, "");
    filters.push("(name LIKE ? OR person_name LIKE ? OR phone_normalized LIKE ?)");
    const term = `%${params.search}%`;
    const phoneTerm = `%${digits.length >= 4 ? digits : params.search}%`;
    values.push(term, term, phoneTerm);
  }

  const whereSql = `WHERE ${filters.join(" AND ")}`;

  const countRows = await prisma.$queryRawUnsafe<Array<{ total: bigint | number }>>(
    `SELECT COUNT(*) as total FROM customers ${whereSql}`,
    ...values
  );
  const total = Number(countRows[0]?.total || 0);

  const queryParams = [params.campaign, ...values, params.campaign, limit, skip];

  const items = await prisma.$queryRawUnsafe<
    Array<{
      id: number;
      name: string | null;
      personName: string | null;
      phoneNormalized: string;
      campaignScheduled: string | null;
      campaignDispatched: number | boolean;
      campaignDispatchedAt: Date | null;
      mchatTag: string | null;
      notes: string | null;
      status: string;
      score: number;
      addressClean: string | null;
      inCampaign: number;
    }>
  >(
    `SELECT
      id,
      name,
      person_name as personName,
      phone_normalized as phoneNormalized,
      campaign_scheduled as campaignScheduled,
      campaign_dispatched as campaignDispatched,
      campaign_dispatched_at as campaignDispatchedAt,
      mchat_tag as mchatTag,
      notes,
      status,
      score,
      address_clean as addressClean,
      CASE WHEN campaign_scheduled = ? THEN 1 ELSE 0 END as inCampaign
    FROM customers
    ${whereSql}
    ORDER BY
      CASE WHEN campaign_scheduled = ? THEN 0 ELSE 1 END,
      CASE WHEN address_clean IS NOT NULL AND address_clean != '' THEN 0 ELSE 1 END,
      CASE status
        WHEN 'cliente_confirmado' THEN 0
        WHEN 'cliente_provavel' THEN 1
        ELSE 2
      END,
      score DESC,
      person_name ASC,
      name ASC
    LIMIT ? OFFSET ?`,
    ...queryParams
  );

  return {
    items: items.map((row) => ({
      ...row,
      campaignDispatched: Boolean(row.campaignDispatched),
      inCampaign: Boolean(row.inCampaign),
    })),
    total,
    page,
    limit,
  };
}

export async function assignCustomersToCampaign(campaign: string, customerIds: number[]) {
  const customers = await prisma.customer.findMany({
    where: { id: { in: customerIds }, optOut: false, campaignDispatched: false },
    select: { id: true, notes: true },
  });

  if (customers.length !== customerIds.length) {
    const blocked = customerIds.length - customers.length;
    throw new Error(`${blocked} contato(s) ja receberam campanha e nao podem ser selecionados`);
  }

  for (const customer of customers) {
    await prisma.customer.update({
      where: { id: customer.id },
      data: {
        campaignScheduled: campaign,
        campaignDispatched: false,
        campaignDispatchedAt: null,
        notes: mergeNotesWithoutCampaign(customer.notes, campaign),
      },
    });
  }

  return customers.length;
}

export async function removeCustomersFromCampaign(campaign: string, customerIds: number[]) {
  const customers = await prisma.customer.findMany({
    where: { id: { in: customerIds }, campaignScheduled: campaign },
    select: { id: true, notes: true },
  });

  if (!customers.length) {
    throw new Error("nenhum cliente desta campanha foi encontrado");
  }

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

  return customers.length;
}

export async function fetchCampaignExportRows(campaign: string, customerIds?: number[]) {
  return prisma.customer.findMany({
    where: {
      campaignScheduled: campaign,
      optOut: false,
      ...(customerIds?.length ? { id: { in: customerIds } } : {}),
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
}
