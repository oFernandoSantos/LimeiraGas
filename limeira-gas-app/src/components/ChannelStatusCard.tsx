import { StyleSheet, Text, View } from "react-native";
import { colors, radius, spacing } from "../theme";

type StatusKind = "connected" | "attention" | "error" | "offline";

const STATUS: Record<StatusKind, { label: string; color: string; bg: string }> = {
  connected: { label: "Conectado", color: colors.success, bg: colors.successBg },
  attention: { label: "Atenção", color: colors.warning, bg: colors.warningBg },
  error: { label: "Erro", color: colors.danger, bg: colors.dangerBg },
  offline: { label: "Desconectado", color: colors.textMuted, bg: colors.background },
};

type Props = {
  name: string;
  status: StatusKind;
  detail?: string;
  metric?: string;
};

export function ChannelStatusCard({ name, status, detail, metric }: Props) {
  const badge = STATUS[status];

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <Text style={styles.name}>{name}</Text>
        <View style={[styles.badge, { backgroundColor: badge.bg }]}>
          <Text style={[styles.badgeText, { color: badge.color }]}>{badge.label}</Text>
        </View>
      </View>
      {detail ? <Text style={styles.detail}>{detail}</Text> : null}
      {metric ? <Text style={styles.metric}>{metric}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.sm,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.sm,
  },
  name: {
    fontWeight: "700",
    color: colors.text,
    fontSize: 15,
    flex: 1,
  },
  badge: {
    borderRadius: radius.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: "700",
  },
  detail: {
    marginTop: spacing.sm,
    color: colors.textSecondary,
    fontSize: 12,
    lineHeight: 18,
  },
  metric: {
    marginTop: spacing.xs,
    color: colors.primary,
    fontWeight: "600",
    fontSize: 12,
  },
});
