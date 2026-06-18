import { Pressable, StyleSheet, Text, View } from "react-native";
import { MchatTagList } from "./MchatTagList";
import { StatusBadge } from "./StatusBadge";
import type { Customer } from "../types";
import { getCustomerMchatTags } from "../utils/mchatTags";
import { colors, radius, shadows, spacing, typography } from "../theme";

type Props = {
  customer: Customer;
  onPress: () => void;
};

export function CustomerCard({ customer, onPress }: Props) {
  const displayName = customer.personName || customer.name || "Sem nome";
  const mchatTags = getCustomerMchatTags(customer);

  return (
    <Pressable
      style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
      onPress={onPress}
    >
      <View style={styles.header}>
        <Text style={styles.title} numberOfLines={1}>
          {displayName}
        </Text>
        <StatusBadge status={customer.status} />
      </View>
      <Text style={styles.phone}>{formatPhone(customer.phoneNormalized)}</Text>
      <MchatTagList tags={mchatTags} compact />
      {customer.campaignScheduled ? (
        <Text
          style={[
            styles.campaignTag,
            customer.campaignDispatched ? styles.campaignSent : styles.campaignPending,
          ]}
        >
          {customer.campaignScheduled}
          {customer.campaignDispatched ? " · enviada" : " · pendente"}
        </Text>
      ) : null}
      <Text style={styles.meta}>Pontuação {customer.score}</Text>
      {customer.addressClean ? (
        <Text style={styles.address} numberOfLines={2}>
          {customer.addressClean}
          {customer.city ? ` · ${customer.city}` : ""}
        </Text>
      ) : (
        <Text style={styles.noAddress}>Sem endereço cadastrado</Text>
      )}
      {customer.optOut ? <Text style={styles.optOut}>Pediu para sair</Text> : null}
    </Pressable>
  );
}

function formatPhone(phone: string) {
  if (phone.length !== 13) return phone;
  return `+${phone.slice(0, 2)} (${phone.slice(2, 4)}) ${phone.slice(4, 9)}-${phone.slice(9)}`;
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.card,
  },
  cardPressed: {
    borderColor: colors.primary,
    backgroundColor: colors.primaryLight,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: spacing.sm,
  },
  title: {
    ...typography.heading,
    fontSize: 16,
    color: colors.text,
    flex: 1,
  },
  phone: {
    fontSize: 14,
    color: colors.primary,
    fontWeight: "600",
    marginTop: spacing.sm,
  },
  meta: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: spacing.xs,
  },
  address: {
    ...typography.caption,
    color: colors.text,
    marginTop: spacing.sm,
    lineHeight: 18,
  },
  noAddress: {
    ...typography.caption,
    color: colors.textMuted,
    marginTop: spacing.sm,
    fontStyle: "italic",
  },
  optOut: {
    ...typography.label,
    color: colors.danger,
    marginTop: spacing.sm,
    textTransform: "none",
    fontSize: 11,
  },
  campaignTag: {
    ...typography.label,
    marginTop: spacing.sm,
    alignSelf: "flex-start",
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radius.sm,
    textTransform: "none",
    fontSize: 10,
  },
  campaignPending: {
    color: colors.warning,
    backgroundColor: colors.warningBg,
  },
  campaignSent: {
    color: colors.success,
    backgroundColor: colors.successBg,
  },
});
