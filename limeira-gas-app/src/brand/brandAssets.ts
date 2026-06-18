export const brandAssets = {
  logoHorizontal: require("../../assets/brand/limeira/logo-limeira-gas-horizontal.png"),
  icon: require("../../assets/brand/limeira/icone-limeira-gas.png"),
  iconsSprite: require("../../assets/brand/limeira/icones-crm-limeira.png"),
  /** Adicione mascote-limeira-gas.png em assets/brand/limeira/ e descomente:
  mascote: require("../../assets/brand/limeira/mascote-limeira-gas.png"),
  */
} as const;

export type BrandModule =
  | "gas"
  | "agua"
  | "bebidas"
  | "conveniencia"
  | "cliente"
  | "atendimento"
  | "pedidos"
  | "entregas";

/** Posição no sprite 4×2 (col, row). */
export const brandModuleSprite: Record<BrandModule, [number, number]> = {
  gas: [0, 0],
  agua: [1, 0],
  bebidas: [2, 0],
  conveniencia: [3, 0],
  cliente: [0, 1],
  atendimento: [1, 1],
  pedidos: [2, 1],
  entregas: [3, 1],
};

export const brandName = "CRM Limeira Gás e Água";
export const brandTagline = "Gerencie clientes, pedidos, entregas e atendimento em um só lugar.";
