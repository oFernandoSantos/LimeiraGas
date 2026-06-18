import { useEffect, useState } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from "react-native";
import { PRODUCT_CATEGORIES, PRODUCT_UNITS } from "../constants";
import { formStyles } from "../styles/forms";
import { PrimaryButton } from "./PrimaryButton";
import type { Product } from "../types";
import { colors, radius, spacing, typography } from "../theme";

export type ProductFormValues = {
  name: string;
  description: string;
  category: string;
  sku: string;
  unit: string;
  salePrice: string;
  cost: string;
  stock: string;
  minStock: string;
  active: boolean;
  notes: string;
};

type Props = {
  visible: boolean;
  product?: Product | null;
  saving?: boolean;
  onClose: () => void;
  onSubmit: (values: ProductFormValues) => void;
};

const emptyForm = (): ProductFormValues => ({
  name: "",
  description: "",
  category: "gas",
  sku: "",
  unit: "unidade",
  salePrice: "",
  cost: "",
  stock: "0",
  minStock: "5",
  active: true,
  notes: "",
});

export function productToForm(product?: Product | null): ProductFormValues {
  if (!product) return emptyForm();
  return {
    name: product.name,
    description: product.description || "",
    category: product.category,
    sku: product.sku || "",
    unit: product.unit || "unidade",
    salePrice: String(product.salePrice),
    cost: String(product.cost),
    stock: String(product.stock),
    minStock: String(product.minStock),
    active: product.active,
    notes: product.notes || "",
  };
}

export function ProductFormModal({ visible, product, saving = false, onClose, onSubmit }: Props) {
  const [values, setValues] = useState<ProductFormValues>(productToForm(product));

  useEffect(() => {
    if (visible) setValues(productToForm(product));
  }, [visible, product]);

  const categories = PRODUCT_CATEGORIES.filter((item) => item.value !== "");

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable style={styles.card} onPress={(e) => e.stopPropagation()}>
          <Text style={styles.title}>{product ? "Editar produto" : "Novo produto"}</Text>
          <ScrollView style={styles.scroll} keyboardShouldPersistTaps="handled">
            <Field label="Nome *" value={values.name} onChangeText={(name) => setValues((v) => ({ ...v, name }))} />
            <Field
              label="Descrição"
              value={values.description}
              onChangeText={(description) => setValues((v) => ({ ...v, description }))}
              multiline
            />
            <Text style={styles.label}>Categoria</Text>
            <View style={styles.chipRow}>
              {categories.map((cat) => (
                <Pressable
                  key={cat.value}
                  style={[formStyles.chip, values.category === cat.value && formStyles.chipActive]}
                  onPress={() => setValues((v) => ({ ...v, category: cat.value }))}
                >
                  <Text style={[formStyles.chipText, values.category === cat.value && formStyles.chipTextActive]}>
                    {cat.label}
                  </Text>
                </Pressable>
              ))}
            </View>
            <Field label="SKU / código" value={values.sku} onChangeText={(sku) => setValues((v) => ({ ...v, sku }))} />
            <Text style={styles.label}>Unidade</Text>
            <View style={styles.chipRow}>
              {PRODUCT_UNITS.map((unit) => (
                <Pressable
                  key={unit}
                  style={[formStyles.chip, values.unit === unit && formStyles.chipActive]}
                  onPress={() => setValues((v) => ({ ...v, unit }))}
                >
                  <Text style={[formStyles.chipText, values.unit === unit && formStyles.chipTextActive]}>{unit}</Text>
                </Pressable>
              ))}
            </View>
            <Field
              label="Preço venda (R$)"
              value={values.salePrice}
              onChangeText={(salePrice) => setValues((v) => ({ ...v, salePrice }))}
              keyboardType="decimal-pad"
            />
            <Field
              label="Custo (R$)"
              value={values.cost}
              onChangeText={(cost) => setValues((v) => ({ ...v, cost }))}
              keyboardType="decimal-pad"
            />
            {!product ? (
              <Field
                label="Estoque inicial"
                value={values.stock}
                onChangeText={(stock) => setValues((v) => ({ ...v, stock }))}
                keyboardType="number-pad"
              />
            ) : null}
            <Field
              label="Estoque mínimo"
              value={values.minStock}
              onChangeText={(minStock) => setValues((v) => ({ ...v, minStock }))}
              keyboardType="number-pad"
            />
            <Field
              label="Observações"
              value={values.notes}
              onChangeText={(notes) => setValues((v) => ({ ...v, notes }))}
              multiline
            />
            <View style={styles.switchRow}>
              <Text style={styles.labelInline}>Produto ativo</Text>
              <Switch
                value={values.active}
                onValueChange={(active) => setValues((v) => ({ ...v, active }))}
                trackColor={{ true: colors.success, false: colors.border }}
              />
            </View>
          </ScrollView>
          <View style={styles.actions}>
            <View style={styles.actionBtn}>
              <PrimaryButton label="Cancelar" variant="outline" onPress={onClose} disabled={saving} />
            </View>
            <View style={styles.actionBtn}>
              <PrimaryButton
                label={saving ? "Salvando..." : "Salvar"}
                onPress={() => onSubmit(values)}
                disabled={saving || !values.name.trim()}
              />
            </View>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

function Field({
  label,
  value,
  onChangeText,
  multiline,
  keyboardType,
}: {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  multiline?: boolean;
  keyboardType?: "default" | "decimal-pad" | "number-pad";
}) {
  return (
    <>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        style={[formStyles.input, multiline && formStyles.inputMultiline]}
        value={value}
        onChangeText={onChangeText}
        multiline={multiline}
        keyboardType={keyboardType}
        placeholderTextColor={colors.textMuted}
      />
    </>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: colors.overlay,
    justifyContent: "center",
    padding: spacing.lg,
  },
  card: {
    maxHeight: "92%",
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  title: { ...typography.heading, fontSize: 18, marginBottom: spacing.md },
  scroll: { maxHeight: 480 },
  label: { ...typography.bodyStrong, fontSize: 13, marginTop: spacing.sm, marginBottom: spacing.xs },
  labelInline: { ...typography.bodyStrong, fontSize: 14 },
  chipRow: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm, marginBottom: spacing.sm },
  switchRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: spacing.lg,
    marginBottom: spacing.sm,
  },
  actions: { flexDirection: "row", gap: spacing.sm, marginTop: spacing.md },
  actionBtn: { flex: 1 },
});
