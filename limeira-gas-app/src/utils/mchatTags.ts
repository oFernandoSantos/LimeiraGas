import type { Customer } from "../types";

const TAG_LABELS: Record<string, string> = {
  enviar_mensagem: "Enviar mensagem",
  "enviar mensagen": "Enviar mensagem",
  "enviar mensagem": "Enviar mensagem",
};

/** Nomes de abas/planilha — nao sao etiquetas MChat */
const SHEET_SOURCES = new Set([
  "contatos",
  "contatos_nome_rua",
  "contato_13_digitos",
  "enviar_mensagem",
]);

export function formatMchatTagLabel(tag: string): string {
  const key = tag.trim().toLowerCase();
  return TAG_LABELS[key] || TAG_LABELS[tag.trim()] || tag.trim();
}

export function getCustomerMchatTags(customer: Pick<Customer, "mchatTag" | "sources" | "notes">): string[] {
  const tags = new Set<string>();

  if (customer.mchatTag?.trim()) {
    tags.add(customer.mchatTag.trim());
  }

  if (customer.notes) {
    const match = customer.notes.match(/etiquetas:\s*([^|]+)/i);
    if (match?.[1]) {
      for (const part of match[1].split(/[,;|]/)) {
        const value = part.trim();
        if (value) tags.add(value);
      }
    }
  }

  return [...tags];
}

export function getCustomerSheetSources(sources: string | null | undefined): string[] {
  if (!sources?.trim()) return [];
  return sources
    .split("|")
    .map((s) => s.trim())
    .filter(Boolean)
    .filter((s) => SHEET_SOURCES.has(s));
}

export const MCHAT_TAG_FILTERS = [
  { value: "", label: "Todas" },
  { value: "enviar mensagen", label: "Enviar mensagem" },
] as const;
