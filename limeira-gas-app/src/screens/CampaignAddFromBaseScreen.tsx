import { useCallback, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Platform,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import {
  assignCustomersToCampaign,
  listCampaignProspects,
} from "../api";
import { EmptyState } from "../components/EmptyState";
import { ErrorBanner } from "../components/ErrorBanner";
import { FilterChips } from "../components/FilterChips";
import { PrimaryButton } from "../components/PrimaryButton";
import { ScreenHeader } from "../components/ScreenHeader";
import { SearchBar } from "../components/SearchBar";
import { CUSTOMER_STATUSES, STATUS_LABELS } from "../constants";
import type { CampaignAddFromBaseScreenProps } from "../navigation/types";
import { screenLayout } from "../styles/screenLayout";
import type { CampaignCustomer } from "../types";
import { colors, radius, spacing, typography } from "../theme";

function formatPhone(phone: string) {
  if (phone.length !== 13) return phone;
  return `(${phone.slice(2, 4)}) ${phone.slice(4, 9)}-${phone.slice(9)}`;
}

export function CampaignAddFromBaseScreen({ route, navigation }: CampaignAddFromBaseScreenProps) {
  const { campaignName } = route.params;
  const [customers, setCustomers] = useState<CampaignCustomer[]>([]);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [statusFilter, setStatusFilter] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [selectingBatch, setSelectingBatch] = useState(false);

  const load = useCallback(
    async (pageToLoad: number, append: boolean, silent = false) => {
      if (append) setLoadingMore(true);
      else if (!silent) setLoading(true);
      setError("");
      try {
        const result = await listCampaignProspects({
          campaign: campaignName,
          status: statusFilter || undefined,
          search: search.trim() || undefined,
          page: pageToLoad,
          limit: 50,
        });
        setTotal(result.total);
        setPage(result.page);
        setCustomers((prev) => (append ? [...prev, ...result.items] : result.items));
      } catch (err) {
        setError(err instanceof Error ? err.message : "Erro ao carregar base");
      } finally {
        setLoading(false);
        setLoadingMore(false);
        setRefreshing(false);
      }
    },
    [campaignName, statusFilter, search]
  );

  useFocusEffect(
    useCallback(() => {
      load(1, false);
      setSelectedIds([]);
    }, [load])
  );

  useFocusEffect(
    useCallback(() => {
      setSelectedIds([]);
      const timer = setTimeout(() => load(1, false, true), 300);
      return () => clearTimeout(timer);
    }, [search, statusFilter, load])
  );

  const visibleIds = useMemo(
    () => customers.filter((item) => !item.inCampaign).map((item) => item.id),
    [customers]
  );
  const allVisibleSelected =
    visibleIds.length > 0 && visibleIds.every((id) => selectedIds.includes(id));
  const hasMore = customers.length < total;

  function toggleSelect(id: number) {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  function toggleSelectPage() {
    if (allVisibleSelected) {
      setSelectedIds((prev) => prev.filter((id) => !visibleIds.includes(id)));
      return;
    }
    setSelectedIds((prev) => [...new Set([...prev, ...visibleIds])]);
  }

  function removeLast100() {
    setSelectedIds((prev) => prev.slice(0, Math.max(0, prev.length - 100)));
  }

  async function addNext100() {
    if (total === 0 || selectingBatch) return;

    setSelectingBatch(true);
    try {
      const selectedSet = new Set(selectedIds);
      const nextIds: number[] = [];
      let pageToLoad = 1;

      while (nextIds.length < 100 && pageToLoad <= Math.ceil(total / 100) + 1) {
        const result = await listCampaignProspects({
          campaign: campaignName,
          status: statusFilter || undefined,
          search: search.trim() || undefined,
          page: pageToLoad,
          limit: 100,
        });

        for (const item of result.items) {
          if (item.inCampaign || selectedSet.has(item.id)) continue;
          nextIds.push(item.id);
          selectedSet.add(item.id);
          if (nextIds.length >= 100) break;
        }

        if (!result.items.length || pageToLoad * 100 >= result.total) break;
        pageToLoad += 1;
      }

      if (!nextIds.length) {
        Alert.alert("Seleção", "Não há mais clientes disponíveis para selecionar.");
        return;
      }

      setSelectedIds((prev) => [...new Set([...prev, ...nextIds])]);
    } catch (err) {
      Alert.alert("Erro", err instanceof Error ? err.message : "Falha ao selecionar 100");
    } finally {
      setSelectingBatch(false);
    }
  }

  async function handleAssign() {
    if (!selectedIds.length) return;
    setBusy(true);
    try {
      const result = await assignCustomersToCampaign(campaignName, selectedIds);
      Alert.alert("Ok", `${result.updated} clientes add na campanha.`, [
        { text: "Voltar", onPress: () => navigation.goBack() },
      ]);
    } catch (err) {
      Alert.alert("Erro", err instanceof Error ? err.message : "Falha ao add");
    } finally {
      setBusy(false);
    }
  }

  function renderCustomer(item: CampaignCustomer) {
    const selected = selectedIds.includes(item.id);
    const displayName = item.personName || item.name || "Sem nome";
    const statusLabel = item.status ? STATUS_LABELS[item.status] || item.status : null;

    return (
      <Pressable
        style={[styles.row, selected && styles.rowSelected, item.inCampaign && styles.rowInCampaign]}
        onPress={() => !item.inCampaign && toggleSelect(item.id)}
        disabled={Boolean(item.inCampaign)}
      >
        <View style={[styles.checkbox, selected && styles.checkboxSelected, item.inCampaign && styles.checkboxDisabled]}>
          {item.inCampaign ? (
            <Text style={styles.checkboxMarkMuted}>✓</Text>
          ) : selected ? (
            <Text style={styles.checkboxMark}>✓</Text>
          ) : null}
        </View>
        <View style={styles.info}>
          <Text style={styles.name}>{displayName}</Text>
          <Text style={styles.phone}>{formatPhone(item.phoneNormalized)}</Text>
          <View style={styles.metaRow}>
            {statusLabel ? <Text style={styles.chip}>{statusLabel}</Text> : null}
            {item.addressClean ? <Text style={styles.chipGood}>Com endereço</Text> : null}
            {typeof item.score === "number" ? <Text style={styles.chip}>Pontuação {item.score}</Text> : null}
          </View>
        </View>
        {item.inCampaign ? <Text style={styles.inCampaign}>Ja na campanha</Text> : null}
      </Pressable>
    );
  }

  const listHeader = (
    <View style={screenLayout.listHeader}>
      <ErrorBanner message={error} />
      <Text style={styles.hint}>
        Só clientes que ainda não receberam campanha. Prioridade: endereço → confirmados → pontuação.
      </Text>
      <Text style={styles.filterLabel}>Status</Text>
      <FilterChips options={CUSTOMER_STATUSES} value={statusFilter} onChange={setStatusFilter} />
      <SearchBar value={search} onChangeText={setSearch} placeholder="Buscar nome ou telefone" />
      <View style={styles.quantityRow}>
        <Pressable
          style={[styles.quantityBtn, (selectingBatch || selectedIds.length === 0) && styles.quantityBtnDisabled]}
          onPress={removeLast100}
          disabled={selectingBatch || selectedIds.length === 0}
        >
          <Text style={styles.quantityBtnLabel}>−</Text>
        </Pressable>
        <View style={styles.quantityValueWrap}>
          {selectingBatch ? (
            <ActivityIndicator size="small" color={colors.primary} />
          ) : (
            <Text style={styles.quantityValue}>{selectedIds.length}</Text>
          )}
          <Text style={styles.quantityHint}>selecionado(s) · ±100</Text>
        </View>
        <Pressable
          style={[styles.quantityBtn, (selectingBatch || total === 0) && styles.quantityBtnDisabled]}
          onPress={() => void addNext100()}
          disabled={selectingBatch || total === 0}
        >
          <Text style={styles.quantityBtnLabel}>+</Text>
        </Pressable>
      </View>
      <Pressable onPress={toggleSelectPage} disabled={selectingBatch || total === 0}>
        <Text style={[styles.selectPageLink, (selectingBatch || total === 0) && styles.selectActionMuted]}>
          {allVisibleSelected ? "Desmarcar pagina" : "Selecionar pagina"}
        </Text>
      </Pressable>
    </View>
  );

  return (
    <View style={screenLayout.root}>
      <ScreenHeader
        title="Add da base"
        subtitle={campaignName}
        onBack={() => navigation.goBack()}
      />

      {loading && customers.length === 0 ? (
        <View style={styles.loadingWrap}>
          {listHeader}
          <ActivityIndicator color={colors.primary} style={{ marginTop: spacing.xxl }} />
        </View>
      ) : (
        <FlatList
          style={screenLayout.list}
          data={customers}
          keyExtractor={(item) => String(item.id)}
          ListHeaderComponent={listHeader}
          renderItem={({ item }) => renderCustomer(item)}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(1, false, true); }} tintColor={colors.primary} />
          }
          onEndReached={() => {
            if (!loadingMore && hasMore && !loading) load(page + 1, true, true);
          }}
          onEndReachedThreshold={0.4}
          ListFooterComponent={loadingMore ? <ActivityIndicator color={colors.primary} style={{ marginVertical: spacing.lg }} /> : null}
          ListEmptyComponent={<EmptyState title="Nenhum cliente" subtitle="Ajuste filtros" />}
          contentContainerStyle={[screenLayout.listContent, styles.listContent]}
        />
      )}

      <View style={styles.footer}>
        <PrimaryButton
          label={busy ? "Aguarde..." : `Add ${selectedIds.length} na campanha`}
          onPress={handleAssign}
          disabled={busy || selectedIds.length === 0}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  loadingWrap: { flex: 1, paddingHorizontal: spacing.lg },
  hint: { color: colors.textMuted, fontSize: 12, marginBottom: spacing.md, lineHeight: 18 },
  filterLabel: {
    fontSize: 11,
    fontWeight: "700",
    color: colors.textSecondary,
    textTransform: "uppercase",
    marginBottom: spacing.xs,
  },
  selectPageLink: {
    color: colors.primary,
    fontWeight: "700",
    fontSize: 13,
    marginBottom: spacing.sm,
  },
  selectActionMuted: { color: colors.textMuted },
  quantityRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.md,
    marginBottom: spacing.sm,
    paddingVertical: spacing.xs,
  },
  quantityBtn: {
    width: 40,
    height: 40,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
    ...(Platform.OS === "web" ? ({ cursor: "pointer" } as object) : null),
  },
  quantityBtnDisabled: {
    opacity: 0.45,
    ...(Platform.OS === "web" ? ({ cursor: "not-allowed" } as object) : null),
  },
  quantityBtnLabel: {
    color: colors.primary,
    fontWeight: "800",
    fontSize: 22,
    lineHeight: 24,
  },
  quantityValueWrap: {
    minWidth: 120,
    alignItems: "center",
  },
  quantityValue: {
    color: colors.text,
    fontWeight: "800",
    fontSize: 22,
  },
  quantityHint: {
    color: colors.textSecondary,
    fontSize: 11,
    fontWeight: "600",
    marginTop: 2,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.md,
    marginBottom: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
  },
  rowSelected: { borderColor: colors.primary, backgroundColor: colors.primaryLight },
  rowInCampaign: { opacity: 0.72 },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  checkboxSelected: { backgroundColor: colors.primary, borderColor: colors.primary },
  checkboxDisabled: { backgroundColor: colors.background, borderColor: colors.borderLight },
  checkboxMark: { color: colors.surface, fontWeight: "700", fontSize: 12 },
  checkboxMarkMuted: { color: colors.textMuted, fontWeight: "700", fontSize: 12 },
  info: { flex: 1 },
  name: { ...typography.heading, fontSize: 15, color: colors.text },
  phone: { color: colors.primary, fontWeight: "600", marginTop: spacing.xs, fontSize: 13 },
  metaRow: { flexDirection: "row", flexWrap: "wrap", gap: spacing.xs, marginTop: spacing.sm },
  chip: {
    fontSize: 10,
    fontWeight: "700",
    color: colors.textSecondary,
    backgroundColor: colors.background,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: radius.sm,
  },
  chipGood: {
    fontSize: 10,
    fontWeight: "700",
    color: colors.success,
    backgroundColor: colors.successBg,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: radius.sm,
  },
  inCampaign: { fontSize: 10, fontWeight: "700", color: colors.textMuted },
  listContent: { paddingBottom: 100 },
  footer: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    padding: spacing.lg,
  },
});
