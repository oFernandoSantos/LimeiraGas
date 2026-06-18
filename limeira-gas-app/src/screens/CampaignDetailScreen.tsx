import { useCallback, useMemo, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Platform,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";
import {
  deleteCampaign,
  downloadCampaignExport,
  getCampaigns,
  listCampaignCustomers,
  listAllCampaignCustomerIds,
  markCampaignDispatched,
  removeCustomersFromCampaign,
  updateCampaign,
} from "../api";
import { ConfirmModal } from "../components/ConfirmModal";
import { EmptyState } from "../components/EmptyState";
import { ErrorBanner } from "../components/ErrorBanner";
import { MiniIconButton } from "../components/MiniIconButton";
import { PrimaryButton } from "../components/PrimaryButton";
import { ScreenHeader } from "../components/ScreenHeader";
import { SearchBar } from "../components/SearchBar";
import { SectionCard } from "../components/SectionCard";
import { STATUS_LABELS } from "../constants";
import type { CampaignDetailScreenProps } from "../navigation/types";
import { screenLayout } from "../styles/screenLayout";
import type { CampaignCustomer, CampaignSummary } from "../types";
import { colors, radius, spacing, typography } from "../theme";

type TabKey = "pending" | "sent";

type InfoModal = {
  title: string;
  message: string;
};

function formatPhone(phone: string) {
  if (phone.length !== 13) return phone;
  return `(${phone.slice(2, 4)}) ${phone.slice(4, 9)}-${phone.slice(9)}`;
}

export function CampaignDetailScreen({ route, navigation }: CampaignDetailScreenProps) {
  const { campaignName } = route.params;
  const [stats, setStats] = useState<CampaignSummary | null>(null);
  const [tab, setTab] = useState<TabKey>("pending");
  const [customers, setCustomers] = useState<CampaignCustomer[]>([]);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [editOpen, setEditOpen] = useState(false);
  const [editValue, setEditValue] = useState(campaignName);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [removeTarget, setRemoveTarget] = useState<{ id: number; name: string } | null>(null);
  const [markSentOpen, setMarkSentOpen] = useState(false);
  const [infoModal, setInfoModal] = useState<InfoModal | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [marking, setMarking] = useState(false);
  const [selectingAll, setSelectingAll] = useState(false);

  const progress = useMemo(() => {
    if (!stats?.total) return 0;
    return Math.round((stats.dispatched / stats.total) * 100);
  }, [stats]);

  const loadStats = useCallback(async () => {
    const result = await getCampaigns();
    setStats(result.items.find((item) => item.name === campaignName) || null);
  }, [campaignName]);

  const loadCustomers = useCallback(
    async (pageToLoad: number, append: boolean, silent = false) => {
      if (append) setLoadingMore(true);
      else if (!silent) setLoading(true);
      setError("");
      try {
        const result = await listCampaignCustomers({
          campaign: campaignName,
          dispatched: tab === "sent",
          search: search.trim() || undefined,
          page: pageToLoad,
          limit: 50,
        });
        setTotal(result.total);
        setPage(result.page);
        setCustomers((prev) => (append ? [...prev, ...result.items] : result.items));
      } catch (err) {
        setError(err instanceof Error ? err.message : "Erro ao carregar clientes");
      } finally {
        setLoading(false);
        setLoadingMore(false);
        setRefreshing(false);
      }
    },
    [campaignName, tab, search]
  );

  useFocusEffect(
    useCallback(() => {
      loadStats();
      loadCustomers(1, false);
      setSelectedIds([]);
    }, [loadStats, loadCustomers])
  );

  useFocusEffect(
    useCallback(() => {
      const timer = setTimeout(() => loadCustomers(1, false, true), 300);
      return () => clearTimeout(timer);
    }, [search, tab, loadCustomers])
  );

  const visibleIds = useMemo(() => customers.map((item) => item.id), [customers]);
  const allVisibleSelected =
    visibleIds.length > 0 && visibleIds.every((id) => selectedIds.includes(id));
  const allTabSelected = total > 0 && selectedIds.length === total;
  const someSelected = selectedIds.length > 0 && !allTabSelected;
  const hasMore = customers.length < total;
  const allSent = (stats?.total ?? 0) > 0 && (stats?.pending ?? 0) === 0;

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

  async function toggleSelectAllInTab() {
    if (total === 0) return;

    if (allTabSelected) {
      setSelectedIds([]);
      return;
    }

    setSelectingAll(true);
    try {
      const ids = await listAllCampaignCustomerIds({
        campaign: campaignName,
        dispatched: tab === "sent",
        search: search.trim() || undefined,
      });
      setSelectedIds(ids);
    } catch (err) {
      showInfo("Erro", err instanceof Error ? err.message : "Falha ao selecionar todos");
    } finally {
      setSelectingAll(false);
    }
  }

  function showInfo(title: string, message: string) {
    setInfoModal({ title, message });
  }

  async function handleExport() {
    setBusy(true);
    try {
      await downloadCampaignExport(campaignName, {
        customerIds: selectedIds.length ? selectedIds : undefined,
        pendingOnly: tab === "pending" && selectedIds.length === 0,
      });
    } catch (err) {
      showInfo("Erro", err instanceof Error ? err.message : "Falha ao exportar");
    } finally {
      setBusy(false);
    }
  }

  function handleMarkSent() {
    if ((stats?.pending ?? 0) === 0 && !selectedIds.length) {
      showInfo("Campanha", "Nenhum contato pendente para marcar.");
      return;
    }
    setMarkSentOpen(true);
  }

  async function confirmMarkSent() {
    const ids = selectedIds.length ? selectedIds : undefined;
    setMarking(true);
    setBusy(true);
    try {
      const result = await markCampaignDispatched(campaignName, ids);
      setMarkSentOpen(false);
      setSelectedIds([]);
      showInfo("Envio registrado", `${result.updated} contato(s) marcados.`);
      await loadStats();
      await loadCustomers(1, false, true);
    } catch (err) {
      setMarkSentOpen(false);
      showInfo("Erro", err instanceof Error ? err.message : "Falha ao marcar");
    } finally {
      setMarking(false);
      setBusy(false);
    }
  }

  async function handleRename() {
    const name = editValue.trim();
    if (!name || name === campaignName) {
      setEditOpen(false);
      return;
    }
    setBusy(true);
    try {
      await updateCampaign(campaignName, name);
      setEditOpen(false);
      navigation.replace("CampaignDetail", { campaignName: name });
    } catch (err) {
      showInfo("Erro", err instanceof Error ? err.message : "Falha ao renomear");
    } finally {
      setBusy(false);
    }
  }

  function handleDelete() {
    setDeleteOpen(true);
  }

  function handleRemoveCustomer(item: CampaignCustomer) {
    const name = item.personName || item.name || "Sem nome";
    setRemoveTarget({ id: item.id, name });
  }

  async function confirmRemoveCustomer() {
    if (!removeTarget) return;

    setRemoving(true);
    setBusy(true);
    try {
      await removeCustomersFromCampaign(campaignName, [removeTarget.id]);
      setRemoveTarget(null);
      setSelectedIds((prev) => prev.filter((id) => id !== removeTarget.id));
      showInfo("Cliente removido", `"${removeTarget.name}" saiu da campanha.`);
      await loadStats();
      await loadCustomers(1, false, true);
    } catch (err) {
      setRemoveTarget(null);
      showInfo("Erro", err instanceof Error ? err.message : "Falha ao remover");
    } finally {
      setRemoving(false);
      setBusy(false);
    }
  }

  async function confirmDelete() {
    setDeleting(true);
    try {
      await deleteCampaign(campaignName);
      setDeleteOpen(false);
      navigation.goBack();
    } catch (err) {
      setDeleteOpen(false);
      showInfo("Erro", err instanceof Error ? err.message : "Falha ao excluir");
    } finally {
      setDeleting(false);
    }
  }

  const markSentMessage = selectedIds.length
    ? `Marcar ${selectedIds.length} selecionados como enviados?`
    : `Marcar ${stats?.pending ?? 0} pendentes como enviados?`;

  function renderCustomer(item: CampaignCustomer) {
    const selected = selectedIds.includes(item.id);
    const displayName = item.personName || item.name || "Sem nome";
    const statusLabel = item.status ? STATUS_LABELS[item.status] || item.status : null;

    return (
      <View style={[styles.customerRow, selected && styles.customerRowSelected]}>
        <Pressable style={styles.customerMain} onPress={() => toggleSelect(item.id)}>
          <View style={[styles.checkbox, selected && styles.checkboxSelected]}>
            {selected ? <Text style={styles.checkboxMark}>✓</Text> : null}
          </View>
          <View style={styles.customerInfo}>
            <Text style={styles.customerName}>{displayName}</Text>
            <Text style={styles.customerPhone}>{formatPhone(item.phoneNormalized)}</Text>
            <View style={styles.metaRow}>
              {statusLabel ? <Text style={styles.metaChip}>{statusLabel}</Text> : null}
              {item.addressClean ? <Text style={styles.metaChipGood}>Com endereço</Text> : null}
            </View>
          </View>
        </Pressable>
        <Pressable
          style={[styles.customerRemove, (busy || removing) && styles.customerRemoveDisabled]}
          onPress={() => handleRemoveCustomer(item)}
          disabled={busy || removing}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={`Remover ${displayName} da campanha`}
        >
          <Ionicons name="trash-outline" size={18} color={colors.danger} />
        </Pressable>
      </View>
    );
  }

  const headerRight = (
    <View style={styles.headerIcons}>
      <MiniIconButton name="sent" active={allSent} disabled={(stats?.pending ?? 0) === 0} onPress={handleMarkSent} />
      <MiniIconButton name="edit" onPress={() => setEditOpen(true)} />
      <MiniIconButton name="trash" onPress={handleDelete} />
    </View>
  );

  const listHeader = (
    <View style={screenLayout.listHeader}>
      <ErrorBanner message={error} />

      <SectionCard title="Progresso">
        <View style={styles.progressTrack}>
          <View style={[styles.progressFill, { width: `${progress}%` }]} />
        </View>
        <View style={styles.statsInline}>
          <Text style={styles.statItem}>
            <Text style={styles.statValue}>{stats?.total ?? 0}</Text> total
          </Text>
          <Text style={styles.statItem}>
            <Text style={[styles.statValue, { color: colors.success }]}>{stats?.dispatched ?? 0}</Text> enviados
          </Text>
          <Text style={styles.statItem}>
            <Text style={[styles.statValue, { color: colors.warning }]}>{stats?.pending ?? 0}</Text> pendentes
          </Text>
        </View>
        <Pressable
          style={[styles.manageChip, styles.manageChipInCard]}
          onPress={() => navigation.navigate("CampaignAddFromBase", { campaignName })}
        >
          <Ionicons name="person-add-outline" size={15} color={colors.primary} />
          <Text style={styles.manageChipText}>Adicionar</Text>
        </Pressable>
      </SectionCard>

      {editOpen ? (
        <SectionCard title="Renomear campanha">
          <TextInput style={styles.input} value={editValue} onChangeText={setEditValue} placeholder="Nome da campanha" />
          <View style={styles.editActions}>
            <PrimaryButton label="Salvar" onPress={handleRename} disabled={busy} />
            <PrimaryButton label="Cancelar" variant="secondary" onPress={() => setEditOpen(false)} />
          </View>
        </SectionCard>
      ) : null}

      <View style={styles.segmented}>
        <Pressable
          style={[styles.segment, tab === "pending" && styles.segmentActive]}
          onPress={() => { setTab("pending"); setSelectedIds([]); }}
        >
          <Text style={[styles.segmentText, tab === "pending" && styles.segmentTextActive]}>
            Pendentes ({stats?.pending ?? 0})
          </Text>
        </Pressable>
        <Pressable
          style={[styles.segment, tab === "sent" && styles.segmentActive]}
          onPress={() => { setTab("sent"); setSelectedIds([]); }}
        >
          <Text style={[styles.segmentText, tab === "sent" && styles.segmentTextActive]}>
            Enviados ({stats?.dispatched ?? 0})
          </Text>
        </Pressable>
      </View>

      <SearchBar value={search} onChangeText={setSearch} placeholder="Buscar nesta campanha" />
      <Pressable
        style={styles.selectAllRow}
        onPress={() => void toggleSelectAllInTab()}
        disabled={selectingAll || total === 0}
      >
        <View
          style={[
            styles.selectAllCheckbox,
            allTabSelected && styles.checkboxSelected,
            someSelected && styles.checkboxPartial,
            (selectingAll || total === 0) && styles.checkboxDisabled,
          ]}
        >
          {selectingAll ? (
            <ActivityIndicator size="small" color={colors.primary} />
          ) : allTabSelected ? (
            <Text style={styles.checkboxMark}>✓</Text>
          ) : someSelected ? (
            <Text style={styles.checkboxPartialMark}>−</Text>
          ) : null}
        </View>
        <View style={styles.selectAllLabels}>
          <Text style={[styles.selectAllTitle, (selectingAll || total === 0) && styles.selectActionMuted]}>
            {selectingAll ? "Carregando..." : `Selecionar todos (${total})`}
          </Text>
          <Text style={styles.selectedCount}>{selectedIds.length} selecionado(s)</Text>
        </View>
      </Pressable>
      <Pressable onPress={toggleSelectPage} disabled={selectingAll || total === 0}>
        <Text style={[styles.selectPageLink, (selectingAll || total === 0) && styles.selectActionMuted]}>
          {allVisibleSelected ? "Desmarcar pagina" : "Selecionar pagina"}
        </Text>
      </Pressable>
    </View>
  );

  return (
    <View style={screenLayout.root}>
      <ScreenHeader
        title={campaignName}
        subtitle={
          stats?.sendTime
            ? `Envio ${stats.sendTime}${stats?.pending ? ` · ${stats.pending} pendentes` : " · concluida"}`
            : stats?.pending
              ? `${stats.pending} aguardando envio`
              : "Campanha"
        }
        onBack={() => navigation.goBack()}
        right={headerRight}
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
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => { setRefreshing(true); loadStats(); loadCustomers(1, false, true); }}
              tintColor={colors.primary}
            />
          }
          onEndReached={() => {
            if (!loadingMore && hasMore && !loading) loadCustomers(page + 1, true, true);
          }}
          onEndReachedThreshold={0.4}
          ListFooterComponent={
            loadingMore ? <ActivityIndicator color={colors.primary} style={{ marginVertical: spacing.lg }} /> : null
          }
          ListEmptyComponent={
            <EmptyState
              title={tab === "pending" ? "Nenhum pendente" : "Nenhum enviado"}
              subtitle='Use "Adicionar clientes" para montar campanha'
            />
          }
          contentContainerStyle={[screenLayout.listContent, styles.listContent]}
        />
      )}

      <View style={styles.footer}>
        <PrimaryButton
          label={
            busy
              ? "Aguarde..."
              : selectedIds.length
                ? `Exportar ${selectedIds.length} sel.`
                : tab === "pending"
                  ? "Exportar pendentes"
                  : "Exportar selecionados"
          }
          onPress={handleExport}
          disabled={busy || (tab === "sent" && selectedIds.length === 0 && (stats?.dispatched ?? 0) === 0)}
        />
        {tab === "pending" ? (
          <PrimaryButton
            label={selectedIds.length ? `Marcar ${selectedIds.length} enviados` : "Marcar todos enviados"}
            variant="secondary"
            onPress={handleMarkSent}
            disabled={busy || (stats?.pending ?? 0) === 0}
          />
        ) : null}
      </View>

      <ConfirmModal
        visible={Boolean(removeTarget)}
        title="Remover da campanha"
        message={
          removeTarget
            ? `Remove "${removeTarget.name}" de "${campaignName}". Volta para a base.`
            : ""
        }
        confirmLabel="Remover"
        confirmVariant="danger"
        loading={removing}
        onCancel={() => {
          if (!removing) setRemoveTarget(null);
        }}
        onConfirm={() => {
          void confirmRemoveCustomer();
        }}
      />

      <ConfirmModal
        visible={deleteOpen}
        title="Excluir campanha"
        message={`Remove "${campaignName}" de todos os clientes.`}
        confirmLabel="Excluir"
        confirmVariant="danger"
        loading={deleting}
        onCancel={() => {
          if (!deleting) setDeleteOpen(false);
        }}
        onConfirm={() => {
          void confirmDelete();
        }}
      />

      <ConfirmModal
        visible={markSentOpen}
        title="Marcar enviados"
        message={markSentMessage}
        confirmLabel="Confirmar"
        confirmVariant="primary"
        loading={marking}
        onCancel={() => {
          if (!marking) setMarkSentOpen(false);
        }}
        onConfirm={() => {
          void confirmMarkSent();
        }}
      />

      <ConfirmModal
        visible={Boolean(infoModal)}
        mode="info"
        title={infoModal?.title || ""}
        message={infoModal?.message || ""}
        onCancel={() => setInfoModal(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  loadingWrap: { flex: 1, paddingHorizontal: spacing.lg },
  headerIcons: { flexDirection: "row", gap: spacing.xs },
  progressTrack: {
    height: 8,
    backgroundColor: colors.background,
    borderRadius: radius.sm,
    overflow: "hidden",
    marginBottom: spacing.md,
  },
  progressFill: { height: "100%", backgroundColor: colors.success, borderRadius: radius.sm },
  statsInline: { flexDirection: "row", flexWrap: "wrap", gap: spacing.lg },
  statItem: { color: colors.textSecondary, fontSize: 13 },
  statValue: { fontWeight: "800", color: colors.text, fontSize: 16 },
  input: {
    backgroundColor: colors.background,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    borderWidth: 1,
    borderColor: colors.borderLight,
    marginBottom: spacing.sm,
    fontSize: 15,
  },
  editActions: { gap: spacing.sm },
  manageChip: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.borderLight,
    backgroundColor: colors.background,
    ...(Platform.OS === "web" ? ({ cursor: "pointer" } as object) : null),
  },
  manageChipInCard: {
    alignSelf: "flex-start",
    marginTop: spacing.md,
  },
  manageChipText: {
    color: colors.primary,
    fontWeight: "700",
    fontSize: 13,
  },
  segmented: {
    flexDirection: "row",
    backgroundColor: colors.background,
    borderRadius: radius.lg,
    padding: 4,
    marginVertical: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  segment: { flex: 1, paddingVertical: spacing.sm + 2, alignItems: "center", borderRadius: radius.md },
  segmentActive: { backgroundColor: colors.surface, shadowColor: "#000", shadowOpacity: 0.06, shadowRadius: 4, elevation: 2 },
  segmentText: { color: colors.textSecondary, fontWeight: "700", fontSize: 12 },
  segmentTextActive: { color: colors.primaryDark },
  selectAllRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    marginBottom: spacing.xs,
    paddingVertical: spacing.xs,
  },
  selectAllCheckbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.surface,
  },
  checkboxPartial: {
    borderColor: colors.primary,
    backgroundColor: colors.primaryLight,
  },
  checkboxPartialMark: {
    color: colors.primary,
    fontWeight: "700",
    fontSize: 14,
    lineHeight: 16,
  },
  checkboxDisabled: {
    opacity: 0.45,
  },
  selectAllLabels: {
    flex: 1,
  },
  selectAllTitle: {
    color: colors.text,
    fontWeight: "700",
    fontSize: 14,
  },
  selectPageLink: {
    color: colors.primary,
    fontWeight: "700",
    fontSize: 13,
    marginBottom: spacing.sm,
  },
  selectActionMuted: { color: colors.textMuted },
  selectedCount: {
    color: colors.textSecondary,
    fontSize: 12,
    fontWeight: "600",
    marginTop: 2,
  },
  customerRow: {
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
  customerRowSelected: { borderColor: colors.primary, backgroundColor: colors.primaryLight },
  customerMain: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
  },
  customerRemove: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: colors.danger,
    backgroundColor: colors.surface,
    ...(Platform.OS === "web" ? ({ cursor: "pointer" } as object) : null),
  },
  customerRemoveDisabled: {
    opacity: 0.45,
    ...(Platform.OS === "web" ? ({ cursor: "not-allowed" } as object) : null),
  },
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
  checkboxMark: { color: colors.surface, fontWeight: "700", fontSize: 12 },
  customerInfo: { flex: 1 },
  customerName: { ...typography.heading, fontSize: 15, color: colors.text },
  customerPhone: { color: colors.primary, fontWeight: "600", marginTop: spacing.xs, fontSize: 13 },
  metaRow: { flexDirection: "row", flexWrap: "wrap", gap: spacing.xs, marginTop: spacing.sm },
  metaChip: {
    fontSize: 10,
    fontWeight: "700",
    color: colors.textSecondary,
    backgroundColor: colors.background,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: radius.sm,
  },
  metaChipGood: {
    fontSize: 10,
    fontWeight: "700",
    color: colors.success,
    backgroundColor: colors.successBg,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: radius.sm,
  },
  listContent: { paddingBottom: 120 },
  footer: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    padding: spacing.lg,
    gap: spacing.sm,
  },
});
