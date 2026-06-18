import { Ionicons } from "@expo/vector-icons";
import { StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { colors, radius, shadows, spacing, typography } from "../theme";

type Props = {
  label: string;
  value: number | string;
  accent?: string;
  subtitle?: string;
  icon?: keyof typeof Ionicons.glyphMap;
};

export function StatCard({
  label,
  value,
  accent = colors.primary,
  subtitle,
  icon,
}: Props) {
  const { width } = useWindowDimensions();
  const minWidth = width < 420 ? "100%" : width < 768 ? "47%" : "22%";

  return (
    <View style={[styles.card, { minWidth }]}>
      {icon ? (
        <View style={[styles.iconBadge, { backgroundColor: `${accent}15` }]}>
          <Ionicons name={icon} size={20} color={accent} />
        </View>
      ) : null}
      <Text style={[styles.value, { color: accent }]} numberOfLines={1}>
        {value}
      </Text>
      <Text style={styles.label}>{label}</Text>
      {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    flexGrow: 1,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    borderTopWidth: 3,
    borderTopColor: colors.accent,
    ...shadows.card,
  },
  iconBadge: {
    width: 36,
    height: 36,
    borderRadius: radius.md,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.sm,
  },
  value: {
    fontSize: 26,
    fontWeight: "800",
  },
  label: {
    ...typography.bodyStrong,
    color: colors.text,
    marginTop: spacing.sm,
    fontSize: 13,
  },
  subtitle: {
    ...typography.caption,
    color: colors.textMuted,
    marginTop: spacing.xs,
  },
});
