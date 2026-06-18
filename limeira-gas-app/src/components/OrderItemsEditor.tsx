import { useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { PrimaryButton } from "./PrimaryButton";
import { FieldLabel } from "./SectionCard";
import { formStyles } from "../styles/forms";
import type { Product } from "../types";
import { colors, spacing, typography } from "../theme";

export type DraftOrderItem = {
  key: string;
  productId: number | null;
  productName: string;
  quantity: number;
  unitPrice: number;
};

type Props = {
  products: Product[];
  items: DraftOrderItem[];
  onChange: (items: DraftOrderItem[]) => void;
  disabled?: boolean;
};

function newKey() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export function OrderItemsEditor({ products, items, onChange, disabled }: Props) {
  const [pickerOpen, setPickerOpen] = useState(false);

  const total = useMemo(
    () => items.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0),
    [items]
  );

  function addProduct(product: Product) {
    onChange([
      ...items,
      {
        key: newKey(),
        productId: product.id,
        productName: product.name,
        quantity: 1,
        unitPrice: product.salePrice,
      },
    ]);
    setPickerOpen(false);
  }

  function updateItem(key: string, patch: Partial<DraftOrderItem>) {
    onChange(items.map((item) => (item.key === key ? { ...item, ...patch } : item)));
  }

  function removeItem(key: string) {
    onChange(items.filter((item) => item.key !== key));
  }

  return (
    <View>
      {items.map((item) => (
        <View key={item.key} style={styles.line}>
          <View style={styles.lineHeader}>
            <Text style={styles.lineName}>{item.productName}</Text>
            <Pressable onPress={() => removeItem(item.key)} disabled={disabled}>
              <Text style={styles.remove}>Remover</Text>
            </Pressable>
          </View>
          <View style={styles.lineRow}>
            <View style={styles.qtyBox}>
              <FieldLabel>Qtd</FieldLabel>
              <TextInput
                style={[formStyles.input, styles.qtyInput]}
                value={String(item.quantity)}
                onChangeText={(value) =>
                  updateItem(item.key, { quantity: Math.max(1, Number(value.replace(/\D/g, "")) || 1) })
                }
                keyboardType="numeric"
                editable={!disabled}
              />
            </View>
            <View style={styles.priceBox}>
              <FieldLabel>Preço un.</FieldLabel>
              <TextInput
                style={formStyles.input}
                value={String(item.unitPrice).replace(".", ",")}
                onChangeText={(value) =>
                  updateItem(item.key, { unitPrice: Number(value.replace(",", ".")) || 0 })
                }
                keyboardType="decimal-pad"
                editable={!disabled}
              />
            </View>
            <Text style={styles.subtotal}>R$ {(item.quantity * item.unitPrice).toFixed(2)}</Text>
          </View>
        </View>
      ))}

      <PrimaryButton
        label={pickerOpen ? "Fechar lista" : "+ Adicionar produto"}
        variant="secondary"
        onPress={() => setPickerOpen((v) => !v)}
        disabled={disabled || products.length === 0}
        compact
      />

      {pickerOpen ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipRow}>
          {products.map((product) => (
            <Pressable key={product.id} style={formStyles.chip} onPress={() => addProduct(product)}>
              <Text style={formStyles.chipText}>{product.name}</Text>
            </Pressable>
          ))}
        </ScrollView>
      ) : null}

      <Text style={styles.total}>Total: R$ {total.toFixed(2)}</Text>
    </View>
  );
}

export function createInitialOrderItem(product: Product): DraftOrderItem {
  return {
    key: newKey(),
    productId: product.id,
    productName: product.name,
    quantity: 1,
    unitPrice: product.salePrice,
  };
}

const styles = StyleSheet.create({
  line: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    padding: spacing.md,
    marginBottom: spacing.sm,
    backgroundColor: colors.surface,
  },
  lineHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: spacing.sm,
  },
  lineName: { ...typography.bodyStrong, flex: 1, color: colors.text },
  remove: { color: colors.danger, fontWeight: "700", fontSize: 13 },
  lineRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  qtyBox: { width: 72 },
  priceBox: { flex: 1 },
  qtyInput: { textAlign: "center" },
  subtotal: {
    fontWeight: "700",
    color: colors.primary,
    minWidth: 88,
    textAlign: "right",
    paddingBottom: spacing.sm,
  },
  chipRow: { marginTop: spacing.sm, marginBottom: spacing.sm },
  total: {
    marginTop: spacing.md,
    fontSize: 16,
    fontWeight: "700",
    color: colors.primaryDark,
    textAlign: "right",
  },
});
