import { Ionicons } from "@expo/vector-icons";
import { StyleSheet, Text, View } from "react-native";
import { brandName } from "../brand/brandAssets";
import { colors, radius, shadows, spacing, typography } from "../theme";

type Props = {
  userName?: string;
  compact?: boolean;
};

export function WelcomeCard({ userName, compact = false }: Props) {
  const greeting = userName ? `Olá, ${userName.split(" ")[0]}!` : "Olá!";

  return (
    <View style={[styles.card, compact && styles.cardCompact]}>
      <View style={styles.textBlock}>
        <Text style={styles.greeting}>{greeting.toUpperCase()}</Text>
        <Text style={styles.title}>Resumo do dia</Text>
        <Text style={styles.subtitle}>
          Acompanhe pedidos, entregas e clientes para chamar em {brandName.replace("CRM ", "")}.
        </Text>
      </View>
      <View style={[styles.iconWrap, compact && styles.iconWrapCompact]}>
        <Ionicons name="speedometer-outline" size={compact ? 28 : 36} color={colors.primary} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    marginBottom: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    borderLeftWidth: 4,
    borderLeftColor: colors.accent,
    ...shadows.card,
  },
  cardCompact: { paddingVertical: spacing.md },
  textBlock: { flex: 1, paddingRight: spacing.sm },
  greeting: {
    ...typography.label,
    color: colors.primary,
    letterSpacing: 0.6,
  },
  title: {
    ...typography.heading,
    color: colors.text,
    marginTop: spacing.xs,
    fontSize: 18,
  },
  subtitle: {
    color: colors.textSecondary,
    fontSize: 13,
    marginTop: spacing.sm,
    lineHeight: 19,
  },
  iconWrap: {
    width: 64,
    height: 64,
    borderRadius: radius.lg,
    backgroundColor: colors.primaryLight,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  iconWrapCompact: { width: 48, height: 48 },
});
