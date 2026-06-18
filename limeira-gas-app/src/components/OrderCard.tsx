import { Pressable, StyleSheet, Text, View } from "react-native";
import { StatusBadge } from "./StatusBadge";
import type { Order } from "../types";
import { colors, radius, shadows, spacing, typography } from "../theme";

type Props = {
  order: Order;
  onPress?: () => void;
  onCancel?: () => void;
  showCustomer?: boolean;
};

export function OrderCard({ order, onPress, onCancel, showCustomer = false }: Props) {
  const customerName =
    order.customer?.personName || order.customer?.name || order.customer?.phoneNormalized;

  const productLabel =
    order.items && order.items.length > 0
      ? order.items.map((item) => `${item.quantity}x ${item.productName}`).join(" · ")
      : order.product;

  const content = (
    <>
      <View style={styles.header}>
        <Text style={styles.product} numberOfLines={2}>
          {productLabel}
        </Text>
        {order.totalAmount != null ? (
          <Text style={styles.amount}>R$ {order.totalAmount.toFixed(2)}</Text>
        ) : null}
      </View>
      {showCustomer && customerName ? <Text style={styles.customer}>{customerName}</Text> : null}
      <View style={styles.badges}>
        <StatusBadge status={order.status} kind="order" />
        {order.delivery?.status ? (
          <StatusBadge status={order.delivery.status} kind="delivery" />
        ) : null}
      </View>
      <View style={styles.footer}>
        <Text style={styles.date}>{formatDate(order.orderDate)}</Text>
        {onCancel ? (
          <Text style={styles.cancel} onPress={onCancel}>
            Cancelar
          </Text>
        ) : null}
      </View>
    </>
  );

  if (onPress) {
    return (
      <Pressable style={({ pressed }) => [styles.card, pressed && styles.cardPressed]} onPress={onPress}>
        {content}
      </Pressable>
    );
  }

  return <View style={styles.card}>{content}</View>;
}

function formatDate(value: string) {
  const date = new Date(value);
  return date.toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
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
    alignItems: "center",
    gap: spacing.sm,
  },
  product: {
    ...typography.heading,
    fontSize: 16,
    color: colors.text,
    flex: 1,
  },
  amount: {
    fontSize: 15,
    fontWeight: "700",
    color: colors.primary,
  },
  customer: {
    fontSize: 14,
    color: colors.text,
    marginTop: spacing.sm,
    fontWeight: "600",
  },
  badges: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  date: {
    ...typography.caption,
    color: colors.textMuted,
  },
  footer: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: spacing.sm,
    gap: spacing.sm,
  },
  cancel: {
    color: colors.danger,
    fontWeight: "700",
    fontSize: 13,
  },
});
