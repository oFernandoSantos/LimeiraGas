export const CUSTOMER_STATUSES = [
  { value: "", label: "Todos" },
  { value: "nao_classificado", label: "Não classificados" },
  { value: "contato_frio", label: "Contato frio" },
  { value: "cliente_provavel", label: "Prováveis" },
  { value: "cliente_confirmado", label: "Confirmados" },
  { value: "cliente_fiel", label: "Clientes fiéis" },
  { value: "cliente_inativo", label: "Inativos" },
  { value: "pediu_sair", label: "Pediu para sair" },
] as const;

export const STATUS_LABELS: Record<string, string> = {
  nao_classificado: "Não classificado",
  contato_frio: "Contato frio",
  cliente_provavel: "Provável",
  cliente_confirmado: "Confirmado",
  cliente_fiel: "Cliente fiel",
  cliente_inativo: "Inativo",
  nao_respondeu: "Não respondeu",
  pediu_sair: "Pediu para sair",
  numero_invalido: "Número inválido",
  bloqueado: "Bloqueado",
};

export const PRIORITIES = [
  { value: "alta", label: "Alta" },
  { value: "media", label: "Média" },
  { value: "baixa", label: "Baixa" },
  { value: "bloqueada", label: "Bloqueada" },
] as const;

export const ORDER_STATUS_LABELS: Record<string, string> = {
  recebido: "Recebido",
  separando: "Separando",
  saiu: "Saiu para entrega",
  entregue: "Entregue",
  cancelado: "Cancelado",
};

export const DELIVERY_STATUS_LABELS: Record<string, string> = {
  pendente: "Pendente",
  separando: "Separando",
  saiu: "Saiu para entrega",
  entregue: "Entregue",
  cancelado: "Cancelada",
  ausente: "Cliente ausente",
};

export const PRODUCTS = ["Gás P13", "Gás P20", "Água 20L", "Água 10L", "Gelo", "Carvão", "Cerveja", "Refrigerante", "Outro"];

export const PRODUCT_CATEGORIES = [
  { value: "", label: "Todas" },
  { value: "gas", label: "Gás" },
  { value: "agua", label: "Água" },
  { value: "bebidas", label: "Bebidas" },
  { value: "gelo", label: "Gelo" },
  { value: "carvao", label: "Carvão" },
  { value: "combos", label: "Combos" },
  { value: "outros", label: "Outros" },
] as const;

export const PRODUCT_CATEGORY_LABELS: Record<string, string> = {
  gas: "Gás",
  agua: "Água",
  bebidas: "Bebidas",
  gelo: "Gelo",
  carvao: "Carvão",
  combos: "Combos",
  outros: "Outros",
};

export const PRODUCT_UNITS = [
  "unidade",
  "botijao",
  "fardo",
  "caixa",
  "pacote",
  "litro",
  "kg",
] as const;

export const STOCK_MOVEMENT_LABELS: Record<string, string> = {
  entrada: "Entrada",
  saida_manual: "Saída manual",
  saida_venda: "Saída automática (entrega)",
  ajuste: "Ajuste",
  cancelamento_venda: "Entrada automática (estorno)",
  devolucao: "Devolução",
};

export const MESSAGE_TEMPLATES = {
  recompra:
    "Olá, [Nome]! Tudo bem? Aqui é da Limeira Gás. Seu último gás já tem alguns dias. Quer que eu deixe um botijão reservado para hoje?",
  cadastro:
    "Olá, [Nome]! Estamos atualizando nosso atendimento. Posso confirmar seu endereço para pedidos de gás e bebidas?",
  inativo:
    "Olá, [Nome]! Faz um tempo que não te atendemos. Continuamos entregando gás, água e bebidas na sua região. Posso atualizar seu cadastro?",
};

export function fillMessageTemplate(template: string, name: string) {
  return template.replace(/\[Nome\]/g, name || "cliente");
}

export function whatsAppUrl(phone: string, text?: string) {
  const digits = phone.replace(/\D/g, "");
  const base = `https://wa.me/${digits}`;
  return text ? `${base}?text=${encodeURIComponent(text)}` : base;
}
