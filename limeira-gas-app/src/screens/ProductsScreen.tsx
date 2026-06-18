import { useCallback, useEffect, useMemo, useState } from "react";
import { FlatList, RefreshControl, StyleSheet, Text, View } from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import {
  adjustProductStock,
  createProduct,
  deleteProduct,
  listProducts,
  registerStockEntry,
  updateProduct,
} from "../api";
import { ActionChip } from "../components/ActionChip";
import { ConfirmModal } from "../components/ConfirmModal";
import { EmptyState } from "../components/EmptyState";
import { ErrorBanner } from "../components/ErrorBanner";
import { FilterChips } from "../components/FilterChips";
import { PrimaryButton } from "../components/PrimaryButton";
import { ProductFormModal, type ProductFormValues } from "../components/ProductFormModal";
import { SearchBar } from "../components/SearchBar";
import { StockMovementModal } from "../components/StockMovementModal";
import { TopBar } from "../components/TopBar";
import { PRODUCT_CATEGORIES, PRODUCT_CATEGORY_LABELS } from "../constants";
import type { ProductsScreenProps } from "../navigation/types";
import { screenLayout } from "../styles/screenLayout";
import type { Product } from "../types";
import { colors, spacing, typography } from "../theme";

const STATUS_FILTERS = [
  { value: "", label: "Todos" },
  { value: "active", label: "Ativos" },
  { value: "inactive", label: "Inativos" },
  { value: "low", label: "Estoque baixo" },
];

type StockMode = "entry" | "adjust" | "history";

export function ProductsScreen(_props: ProductsScreenProps) {
  const [items, setItems] = useState<Product[]>([]);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [refreshing, setRefreshing] = useState(false);
  const [busy, setBusy] = useState(false);

  const [formVisible, setFormVisible] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [stockVisible, setStockVisible] = useState(false);
  const [stockMode, setStockMode] = useState<StockMode>("entry");
  const [stockProduct, setStockProduct] = useState<Product | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);

  const load = useCallback(async () => {
    setError("");
    setRefreshing(true);
    try {
      const result = await listProducts({
        search: search.trim() || undefined,
        category: category || undefined,
        active: statusFilter === "active" ? true : statusFilter === "inactive" ? false : undefined,
        lowStock: statusFilter === "low",
      });
      setItems(result.items);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao carregar produtos");
    } finally {
      setRefreshing(false);
    }
  }, [search, category, statusFilter]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  useEffect(() => {
    const timer = setTimeout(() => {
      load();
    }, 350);
    return () => clearTimeout(timer);
  }, [search, category, statusFilter, load]);

  const stats = useMemo(() => {
    const low = items.filter((p) => p.active && p.stock <= p.minStock).length;
    const out = items.filter((p) => p.active && p.stock <= 0).length;
    return { low, out };
  }, [items]);

  async function saveProduct(values: ProductFormValues) {
    setBusy(true);
    setError("");
    try {
      const payload = {
        name: values.name.trim(),
        description: values.description.trim() || null,
        category: values.category,
        sku: values.sku.trim() || null,
        unit: values.unit,
        salePrice: Number(values.salePrice.replace(",", ".")) || 0,
        cost: Number(values.cost.replace(",", ".")) || 0,
        minStock: Number(values.minStock) || 0,
        active: values.active,
        notes: values.notes.trim() || null,
        stock: Number(values.stock) || 0,
      };
      if (editing) {
        const { stock: _stock, ...editPayload } = payload;
        await updateProduct(editing.id, editPayload);
        setInfo("Produto atualizado.");
      } else {
        await createProduct(payload);
        setInfo("Produto criado.");
      }
      setFormVisible(false);
      setEditing(null);
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao salvar produto");
    } finally {
      setBusy(false);
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setBusy(true);
    try {
      const result = await deleteProduct(deleteTarget.id);
      setInfo(result.inactivated ? "Produto inativado (possui histórico)." : "Produto excluído.");
      setDeleteTarget(null);
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao excluir");
      setDeleteTarget(null);
    } finally {
      setBusy(false);
    }
  }

  async function submitStock(payload: { quantity?: number; newStock?: number; reason: string; notes: string }) {
    if (!stockProduct) return;
    setBusy(true);
    setError("");
    try {
      if (stockMode === "entry") {
        await registerStockEntry(stockProduct.id, {
          quantity: payload.quantity || 0,
          reason: payload.reason || "Entrada manual",
          notes: payload.notes,
        });
      } else if (stockMode === "adjust") {
        await adjustProductStock(stockProduct.id, {
          newStock: payload.newStock ?? 0,
          reason: payload.reason || "Ajuste de inventário",
          notes: payload.notes,
        });
      }
      setStockVisible(false);
      setInfo("Movimentação registrada.");
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro na movimentação");
    } finally {
      setBusy(false);
    }
  }

  function openStock(product: Product, mode: StockMode) {
    setStockProduct(product);
    setStockMode(mode);
    setStockVisible(true);
  }

  const listHeader = (
    <View style={screenLayout.listHeader}>
      <SearchBar value={search} onChangeText={setSearch} placeholder="Buscar produto..." />
      <Text style={styles.filterLabel}>Categoria</Text>
      <FilterChips options={PRODUCT_CATEGORIES as unknown as { value: string; label: string }[]} value={category} onChange={setCategory} />
      <Text style={styles.filterLabel}>Status</Text>
      <FilterChips options={STATUS_FILTERS} value={statusFilter} onChange={setStatusFilter} />
      <View style={styles.statsRow}>
        <Text style={styles.statText}>Estoque baixo: {stats.low}</Text>
        <Text style={styles.statText}>Sem estoque: {stats.out}</Text>
      </View>
      <Text style={styles.autoHint}>
        Saída automática ao marcar entrega entregue. Entrada automática ao cancelar pedido já entregue.
      </Text>
      <ErrorBanner message={error} />
    </View>
  );

  return (
    <View style={screenLayout.root}>
      <TopBar
        title="Produtos e estoque"
        subtitle="Catálogo e reposição manual — vendas baixam sozinhas na entrega"
        right={<PrimaryButton label="Novo" compact onPress={() => { setEditing(null); setFormVisible(true); }} />}
      />
      <FlatList
        style={screenLayout.list}
        data={items}
        keyExtractor={(item) => String(item.id)}
        ListHeaderComponent={listHeader}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={load} tintColor={colors.primary} />}
        ListEmptyComponent={
          <EmptyState
            title="Nenhum produto"
            subtitle="Cadastre o primeiro produto ou ajuste os filtros."
            icon="cube-outline"
            actionLabel="Novo produto"
            onAction={() => { setEditing(null); setFormVisible(true); }}
          />
        }
        renderItem={({ item }) => {
          const low = item.active && item.stock <= item.minStock;
          const out = item.active && item.stock <= 0;
          return (
            <View style={[styles.card, low && styles.cardLow, !item.active && styles.cardInactive]}>
              <View style={styles.cardHeader}>
                <Text style={styles.name}>{item.name}</Text>
                {!item.active ? <Text style={styles.inactiveTag}>Inativo</Text> : null}
              </View>
              <Text style={styles.meta}>
                {PRODUCT_CATEGORY_LABELS[item.category] || item.category} · {item.unit} · SKU {item.sku || "—"}
              </Text>
              <Text style={styles.meta}>
                Venda R$ {item.salePrice.toFixed(2)} · Custo R$ {item.cost.toFixed(2)}
              </Text>
              <Text style={[styles.stock, out && styles.stockOut]}>
                Estoque {item.stock} (mín. {item.minStock})
              </Text>
              {low ? <Text style={styles.alert}>Alerta de estoque baixo</Text> : null}
              <View style={styles.row}>
                <ActionChip label="Editar" onPress={() => { setEditing(item); setFormVisible(true); }} />
                <ActionChip label="Entrada" variant="success" onPress={() => openStock(item, "entry")} />
                <ActionChip label="Ajustar" onPress={() => openStock(item, "adjust")} />
                <ActionChip label="Histórico" variant="neutral" onPress={() => openStock(item, "history")} />
                <ActionChip label={item.active ? "Inativar" : "Ativar"} variant="neutral" onPress={() => {
                  if (item.active) setDeleteTarget(item);
                  else void updateProduct(item.id, { active: true }).then(load);
                }} />
              </View>
            </View>
          );
        }}
        contentContainerStyle={screenLayout.listContent}
      />

      <ProductFormModal
        visible={formVisible}
        product={editing}
        saving={busy}
        onClose={() => { setFormVisible(false); setEditing(null); }}
        onSubmit={saveProduct}
      />

      <StockMovementModal
        visible={stockVisible}
        mode={stockMode}
        product={stockProduct}
        busy={busy}
        onClose={() => setStockVisible(false)}
        onSubmit={stockMode === "history" ? undefined : submitStock}
      />

      <ConfirmModal
        visible={Boolean(deleteTarget)}
        title={deleteTarget?.active ? "Inativar produto" : "Excluir produto"}
        message={
          deleteTarget
            ? `"${deleteTarget.name}" será inativado se tiver histórico, ou excluído se não tiver vínculos.`
            : ""
        }
        confirmLabel="Confirmar"
        confirmVariant="danger"
        loading={busy}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => void confirmDelete()}
      />

      <ConfirmModal visible={Boolean(info)} mode="info" title="Produtos" message={info} onCancel={() => setInfo("")} />
    </View>
  );
}

const styles = StyleSheet.create({
  filterLabel: {
    fontSize: 11,
    fontWeight: "700",
    color: colors.textSecondary,
    textTransform: "uppercase",
    marginBottom: spacing.xs,
    marginTop: spacing.sm,
  },
  statsRow: { flexDirection: "row", gap: spacing.lg, marginTop: spacing.sm, marginBottom: spacing.xs },
  statText: { color: colors.textSecondary, fontSize: 13 },
  autoHint: {
    color: colors.textMuted,
    fontSize: 12,
    lineHeight: 18,
    marginBottom: spacing.sm,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 14,
    padding: spacing.lg,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  cardLow: { borderColor: colors.warning, backgroundColor: colors.warningBg },
  cardInactive: { opacity: 0.72 },
  cardHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", gap: spacing.sm },
  name: { ...typography.heading, fontSize: 16, flex: 1 },
  inactiveTag: { color: colors.danger, fontWeight: "700", fontSize: 11 },
  meta: { color: colors.textSecondary, fontSize: 13, marginTop: spacing.xs },
  stock: { color: colors.text, fontWeight: "700", marginTop: spacing.sm },
  stockOut: { color: colors.danger },
  alert: { color: colors.warning, fontWeight: "700", fontSize: 12, marginTop: spacing.xs },
  row: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm, marginTop: spacing.md },
});
