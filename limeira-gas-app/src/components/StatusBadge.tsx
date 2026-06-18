import { StyleSheet, Text, View } from "react-native";
import { DELIVERY_STATUS_LABELS, ORDER_STATUS_LABELS, STATUS_LABELS } from "../constants";
import { colors, radius, spacing, typography } from "../theme";

type Props = {
  status: string;
  kind?: "customer" | "order" | "delivery";
};

type Palette = { bg: string; text: string; label: string };

const CUSTOMER: Record<string, Omit<Palette, "label">> = {
  nao_classificado: { bg: colors.neutralBg, text: colors.neutral },
  contato_frio: { bg: colors.neutralBg, text: colors.textSecondary },
  cliente_provavel: { bg: colors.accentBg, text: colors.accentDark },
  cliente_confirmado: { bg: colors.successBg, text: colors.success },
  cliente_fiel: { bg: colors.primaryLight, text: colors.primaryDark },
  cliente_inativo: { bg: "#FFF0D6", text: colors.warning },
  nao_respondeu: { bg: colors.neutralBg, text: colors.neutral },
  pediu_sair: { bg: colors.dangerBg, text: colors.danger },
  numero_invalido: { bg: colors.dangerBg, text: colors.danger },
  bloqueado: { bg: "#5C1010", text: "#FFCDD2" },
};

const ORDER: Record<string, Omit<Palette, "label">> = {
  recebido: { bg: colors.neutralBg, text: colors.textSecondary },
  separando: { bg: colors.accentBg, text: colors.accentDark },
  saiu: { bg: colors.primaryLight, text: colors.primary },
  entregue: { bg: colors.successBg, text: colors.successStrong },
  cancelado: { bg: colors.dangerBg, text: colors.danger },
};

const DELIVERY: Record<string, Omit<Palette, "label">> = {
  pendente: { bg: colors.neutralBg, text: colors.neutral },
  separando: { bg: colors.accentBg, text: colors.accentDark },
  saiu: { bg: colors.primaryLight, text: colors.primary },
  entregue: { bg: colors.successBg, text: colors.successStrong },
  cancelado: { bg: colors.dangerBg, text: colors.danger },
  ausente: { bg: colors.dangerBg, text: colors.danger },
};

function resolve(status: string, kind: Props["kind"]): Palette {
  const maps = {
    customer: { map: CUSTOMER, labels: STATUS_LABELS, fallback: CUSTOMER.nao_classificado },
    order: { map: ORDER, labels: ORDER_STATUS_LABELS, fallback: ORDER.recebido },
    delivery: { map: DELIVERY, labels: DELIVERY_STATUS_LABELS, fallback: DELIVERY.pendente },
  };
  const { map, labels, fallback } = maps[kind || "customer"];
  const palette = map[status] || fallback;
  return { ...palette, label: labels[status] || status.replace(/_/g, " ") };
}

export function StatusBadge({ status, kind = "customer" }: Props) {
  const { bg, text, label } = resolve(status, kind);

  return (
    <View style={[styles.badge, { backgroundColor: bg }]}>
      <Text style={[styles.text, { color: text }]} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: "flex-start",
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: spacing.xs + 1,
    borderRadius: radius.pill,
    maxWidth: "100%",
  },
  text: {
    ...typography.label,
    fontSize: 10,
    textTransform: "none",
  },
});
