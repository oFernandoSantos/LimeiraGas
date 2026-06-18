import { useEffect, useState } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { listProductStockMovements } from "../api";
import { STOCK_MOVEMENT_LABELS } from "../constants";
import { formStyles } from "../styles/forms";
import { PrimaryButton } from "./PrimaryButton";
import type { Product, StockMovement } from "../types";
import { colors, radius, spacing, typography } from "../theme";

type Mode = "entry" | "exit" | "adjust" | "history";

type Props = {
  visible: boolean;
  mode: Mode;
  product: Product | null;
  busy?: boolean;
  onClose: () => void;
  onSubmit?: (payload: { quantity?: number; newStock?: number; reason: string; notes: string }) => void;
};

export function StockMovementModal({ visible, mode, product, busy = false, onClose, onSubmit }: Props) {
  const [quantity, setQuantity] = useState("1");
  const [newStock, setNewStock] = useState("0");
  const [reason, setReason] = useState("");
  const [notes, setNotes] = useState("");
  const [history, setHistory] = useState<StockMovement[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);

  useEffect(() => {
    if (!visible || !product) return;
    setQuantity("1");
    setNewStock(String(product.stock));
    setReason("");
    setNotes("");
    if (mode === "history") {
      setLoadingHistory(true);
      listProductStockMovements(product.id)
        .then((result) => setHistory(result.items))
        .catch(() => setHistory([]))
        .finally(() => setLoadingHistory(false));
    }
  }, [visible, mode, product]);

  const title =
    mode === "entry"
      ? "Entrada de estoque"
      : mode === "exit"
        ? "Saída manual"
        : mode === "adjust"
          ? "Ajustar estoque"
          : "Histórico de movimentações";

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable style={styles.card} onPress={(e) => e.stopPropagation()}>
          <Text style={styles.title}>{title}</Text>
          {product ? <Text style={styles.subtitle}>{product.name} · estoque atual {product.stock}</Text> : null}

          {mode === "history" ? (
            <ScrollView style={styles.history}>
              {loadingHistory ? <Text style={styles.meta}>Carregando...</Text> : null}
              {!loadingHistory && history.length === 0 ? (
                <Text style={styles.meta}>Nenhuma movimentação registrada.</Text>
              ) : null}
              {history.map((item) => (
                <View key={item.id} style={styles.historyRow}>
                  <Text style={styles.historyType}>
                    {STOCK_MOVEMENT_LABELS[item.movementType] || item.movementType}
                  </Text>
                  <Text style={styles.meta}>
                    {item.previousStock} → {item.newStock} ({item.quantity}) ·{" "}
                    {new Date(item.createdAt).toLocaleString("pt-BR")}
                  </Text>
                  {item.reason ? <Text style={styles.meta}>{item.reason}</Text> : null}
                </View>
              ))}
            </ScrollView>
          ) : (
            <>
              {mode === "adjust" ? (
                <>
                  <Text style={styles.label}>Novo estoque</Text>
                  <TextInput
                    style={formStyles.input}
                    value={newStock}
                    onChangeText={setNewStock}
                    keyboardType="number-pad"
                    placeholderTextColor={colors.textMuted}
                  />
                </>
              ) : (
                <>
                  <Text style={styles.label}>Quantidade</Text>
                  <TextInput
                    style={formStyles.input}
                    value={quantity}
                    onChangeText={setQuantity}
                    keyboardType="number-pad"
                    placeholderTextColor={colors.textMuted}
                  />
                </>
              )}
              <Text style={styles.label}>Motivo</Text>
              <TextInput
                style={formStyles.input}
                value={reason}
                onChangeText={setReason}
                placeholder="Ex: compra fornecedor"
                placeholderTextColor={colors.textMuted}
              />
              <Text style={styles.label}>Observações</Text>
              <TextInput
                style={[formStyles.input, formStyles.inputMultiline]}
                value={notes}
                onChangeText={setNotes}
                multiline
                placeholderTextColor={colors.textMuted}
              />
            </>
          )}

          <View style={styles.actions}>
            <View style={styles.actionBtn}>
              <PrimaryButton label="Fechar" variant="outline" onPress={onClose} disabled={busy} />
            </View>
            {mode !== "history" ? (
              <View style={styles.actionBtn}>
                <PrimaryButton
                  label={busy ? "Salvando..." : "Confirmar"}
                  onPress={() =>
                    onSubmit?.({
                      quantity: Number(quantity),
                      newStock: Number(newStock),
                      reason: reason.trim(),
                      notes: notes.trim(),
                    })
                  }
                  disabled={busy}
                />
              </View>
            ) : null}
          </View>
        </Pressable>
      </Pressable>
    </Modal>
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
    maxHeight: "85%",
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  title: { ...typography.heading, fontSize: 18 },
  subtitle: { color: colors.textSecondary, marginTop: spacing.xs, marginBottom: spacing.md },
  label: { ...typography.bodyStrong, fontSize: 13, marginTop: spacing.sm, marginBottom: spacing.xs },
  history: { maxHeight: 360, marginBottom: spacing.md },
  historyRow: {
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    paddingVertical: spacing.sm,
  },
  historyType: { ...typography.bodyStrong, color: colors.text },
  meta: { color: colors.textSecondary, fontSize: 12, marginTop: 2, lineHeight: 18 },
  actions: { flexDirection: "row", gap: spacing.sm, marginTop: spacing.md },
  actionBtn: { flex: 1 },
});
