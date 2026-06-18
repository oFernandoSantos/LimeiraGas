import { useCallback, useMemo, useState } from "react";
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import { bulkUpdateCustomers, listCustomers } from "../api";
import { ActionChip } from "../components/ActionChip";
import { ConfirmModal } from "../components/ConfirmModal";
import { EmptyState } from "../components/EmptyState";
import { FilterChips } from "../components/FilterChips";
import { ListRowCard } from "../components/ListRowCard";
import { StatusBadge } from "../components/StatusBadge";
import { TopBar } from "../components/TopBar";
import { CUSTOMER_STATUSES, STATUS_LABELS } from "../constants";
import type { ClassifyScreenProps } from "../navigation/types";
import { screenLayout } from "../styles/screenLayout";
import type { Customer } from "../types";
import { colors, radius, spacing, typography } from "../theme";

export function ClassifyScreen(_props: ClassifyScreenProps) {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [statusFilter, setStatusFilter] = useState("nao_classificado");
  const [search, setSearch] = useState("");
  const [info, setInfo] = useState("");
  const [busy, setBusy] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    setRefreshing(true);
    try {
      const result = await listCustomers({
        status: statusFilter || undefined,
        search: search.trim() || undefined,
        limit: 100,
      });
      setCustomers(result.items);
      setSelectedIds([]);
    } finally {
      setRefreshing(false);
    }
  }, [statusFilter, search]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const allSelected = useMemo(
    () => customers.length > 0 && customers.every((c) => selectedIds.includes(c.id)),
    [customers, selectedIds]
  );

  function toggle(id: number) {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }

  async function applyStatus(status: string) {
    if (!selectedIds.length) return;
    setBusy(true);
    try {
      await bulkUpdateCustomers({ ids: selectedIds, status });
      setInfo(`${selectedIds.length} contato(s) → ${STATUS_LABELS[status] || status}`);
      load();
    } catch (err) {
      setInfo(err instanceof Error ? err.message : "Erro");
    } finally {
      setBusy(false);
    }
  }

  return (
    <View style={screenLayout.root}>
      <TopBar
        title="Classificar base"
        subtitle="Alteração em massa de status"
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Buscar por nome ou telefone..."
      />
      <View style={styles.filters}>
        <FilterChips options={CUSTOMER_STATUSES} value={statusFilter} onChange={setStatusFilter} />
      </View>
      <View style={styles.selectionPanel}>
        <View style={styles.quantityRow}>
          <View style={styles.quantityBadge}>
            <Text style={styles.quantityValue}>{selectedIds.length}</Text>
          </View>
          <View style={styles.quantityMeta}>
            <Text style={styles.quantityTitle}>Selecionados</Text>
            <Text style={styles.quantityHint}>
              de {customers.length} nesta página
            </Text>
          </View>
          <Pressable
            style={[styles.selectBtn, customers.length === 0 && styles.selectBtnDisabled]}
            onPress={() => setSelectedIds(allSelected ? [] : customers.map((c) => c.id))}
            disabled={customers.length === 0}
          >
            <Text style={[styles.selectBtnText, customers.length === 0 && styles.selectBtnTextMuted]}>
              {allSelected ? "Limpar" : "Selecionar página"}
            </Text>
          </Pressable>
        </View>
        <View style={styles.actions}>
          <ActionChip
            label="Confirmado"
            variant="success"
            disabled={busy || !selectedIds.length}
            onPress={() => void applyStatus("cliente_confirmado")}
          />
          <ActionChip
            label="Provável"
            disabled={busy || !selectedIds.length}
            onPress={() => void applyStatus("cliente_provavel")}
          />
          <ActionChip
            label="Frio"
            variant="neutral"
            disabled={busy || !selectedIds.length}
            onPress={() => void applyStatus("contato_frio")}
          />
        </View>
      </View>
      <FlatList
        style={screenLayout.list}
        data={customers}
        keyExtractor={(item) => String(item.id)}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={load} tintColor={colors.primary} />}
        ListEmptyComponent={
          <EmptyState title="Nada aqui" subtitle="Altere o filtro ou a busca." icon="filter-outline" />
        }
        renderItem={({ item }) => {
          const selected = selectedIds.includes(item.id);
          return (
            <Pressable onPress={() => toggle(item.id)}>
              <ListRowCard style={selected ? styles.rowSelected : undefined}>
                <View style={styles.rowHeader}>
                  <Text style={styles.name}>{item.personName || item.name || "Sem nome"}</Text>
                  <StatusBadge status={item.status} />
                </View>
                <Text style={styles.meta}>Pontuação {item.score}</Text>
              </ListRowCard>
            </Pressable>
          );
        }}
        contentContainerStyle={screenLayout.listContent}
      />
      <ConfirmModal visible={Boolean(info)} mode="info" title="Classificação" message={info} onCancel={() => setInfo("")} />
    </View>
  );
}

const styles = StyleSheet.create({
  filters: { paddingHorizontal: spacing.lg, paddingTop: spacing.sm },
  selectionPanel: {
    marginHorizontal: spacing.lg,
    marginBottom: spacing.sm,
    padding: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  quantityRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    marginBottom: spacing.md,
  },
  quantityBadge: {
    minWidth: 52,
    height: 52,
    borderRadius: radius.md,
    backgroundColor: colors.primaryLight,
    borderWidth: 1,
    borderColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  quantityValue: {
    color: colors.primaryDark,
    fontWeight: "800",
    fontSize: 22,
  },
  quantityMeta: {
    flex: 1,
  },
  quantityTitle: {
    ...typography.bodyStrong,
    color: colors.text,
    fontSize: 14,
  },
  quantityHint: {
    color: colors.textSecondary,
    fontSize: 12,
    marginTop: 2,
  },
  selectBtn: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.primary,
    backgroundColor: colors.surface,
  },
  selectBtnDisabled: {
    borderColor: colors.border,
    opacity: 0.6,
  },
  selectBtnText: {
    color: colors.primary,
    fontWeight: "700",
    fontSize: 12,
  },
  selectBtnTextMuted: {
    color: colors.textMuted,
  },
  actions: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
  },
  rowSelected: { borderColor: colors.primary, backgroundColor: colors.primaryLight },
  rowHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: spacing.sm,
  },
  name: { ...typography.heading, fontSize: 15, flex: 1 },
  meta: { color: colors.textSecondary, fontSize: 12, marginTop: spacing.sm },
});
