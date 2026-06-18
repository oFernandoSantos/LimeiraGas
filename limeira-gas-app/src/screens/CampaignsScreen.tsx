import { useCallback, useMemo, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import { deleteCampaign, getCampaigns, markCampaignDispatched } from "../api";
import { ConfirmModal } from "../components/ConfirmModal";
import { EmptyState } from "../components/EmptyState";
import { ErrorBanner } from "../components/ErrorBanner";
import { MiniIconButton } from "../components/MiniIconButton";
import { PrimaryButton } from "../components/PrimaryButton";
import { ScreenHeader } from "../components/ScreenHeader";
import { StatCard } from "../components/StatCard";
import type { CampaignsListScreenProps } from "../navigation/types";
import { screenLayout } from "../styles/screenLayout";
import type { CampaignSummary } from "../types";
import { colors, radius, shadows, spacing, typography } from "../theme";

type InfoModal = {
  title: string;
  message: string;
};

function campaignProgress(item: CampaignSummary) {
  if (!item.total) return 0;
  return Math.round((item.dispatched / item.total) * 100);
}

function markAllSentInList(items: CampaignSummary[], name: string) {
  return items.map((item) =>
    item.name === name ? { ...item, dispatched: item.total, pending: 0 } : item
  );
}

export function CampaignsScreen({ navigation }: CampaignsListScreenProps) {
  const [items, setItems] = useState<CampaignSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [busyName, setBusyName] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<CampaignSummary | null>(null);
  const [sentTarget, setSentTarget] = useState<CampaignSummary | null>(null);
  const [infoModal, setInfoModal] = useState<InfoModal | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [marking, setMarking] = useState(false);
  const [error, setError] = useState("");

  const totals = useMemo(
    () =>
      items.reduce(
        (acc, item) => ({
          total: acc.total + item.total,
          dispatched: acc.dispatched + item.dispatched,
          pending: acc.pending + item.pending,
        }),
        { total: 0, dispatched: 0, pending: 0 }
      ),
    [items]
  );

  const load = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    setError("");
    try {
      const result = await getCampaigns();
      setItems(result.items);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao carregar campanhas");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  function openCampaign(item: CampaignSummary) {
    navigation.navigate("CampaignDetail", { campaignName: item.name });
  }

  function openCreate() {
    navigation.navigate("CampaignCreate");
  }

  function showInfo(title: string, message: string) {
    setInfoModal({ title, message });
  }

  function openDeleteModal(item: CampaignSummary) {
    setDeleteTarget(item);
  }

  function closeDeleteModal() {
    if (deleting) return;
    setDeleteTarget(null);
  }

  function closeSentModal() {
    if (marking) return;
    setSentTarget(null);
  }

  async function confirmDelete() {
    if (!deleteTarget) return;

    setDeleting(true);
    setBusyName(deleteTarget.name);
    try {
      await deleteCampaign(deleteTarget.name);
      setItems((prev) => prev.filter((row) => row.name !== deleteTarget.name));
      setDeleteTarget(null);
      showInfo("Campanha excluída", `"${deleteTarget.name}" foi removida.`);
    } catch (err) {
      setDeleteTarget(null);
      showInfo("Erro", err instanceof Error ? err.message : "Falha ao excluir");
      await load(true);
    } finally {
      setDeleting(false);
      setBusyName("");
    }
  }

  function handleMarkAllSent(item: CampaignSummary) {
    if (item.total === 0) {
      showInfo("Campanha vazia", `"${item.name}" não tem clientes. Adicione clientes antes de marcar enviada.`);
      return;
    }

    if (item.pending === 0) {
      showInfo("Campanha enviada", `"${item.name}" já foi enviada para todos.`);
      return;
    }

    setSentTarget(item);
  }

  async function confirmMarkSent() {
    if (!sentTarget) return;

    setMarking(true);
    setBusyName(sentTarget.name);
    try {
      const result = await markCampaignDispatched(sentTarget.name);
      setItems((prev) => markAllSentInList(prev, sentTarget.name));
      setSentTarget(null);
      showInfo("Envio registrado", `${result.updated} contato(s) marcados como enviados.`);
      await load(true);
    } catch (err) {
      setSentTarget(null);
      showInfo("Erro", err instanceof Error ? err.message : "Falha ao marcar enviados");
      await load(true);
    } finally {
      setMarking(false);
      setBusyName("");
    }
  }

  function renderCampaign(item: CampaignSummary) {
    const allSent = item.total > 0 && item.pending === 0;
    const sentDisabled = busyName === item.name || item.total === 0;
    const progress = campaignProgress(item);
    const busy = busyName === item.name;

    return (
      <View style={styles.card}>
        <View style={styles.cardTop}>
          <View style={styles.titleBlock}>
            <Text style={styles.cardTitle}>{item.name}</Text>
            {item.sendTime ? <Text style={styles.cardMeta}>Envio {item.sendTime}</Text> : null}
          </View>
          <View style={styles.cardActions}>
            {busy ? <ActivityIndicator size="small" color={colors.primary} style={styles.actionBusy} /> : null}
            <MiniIconButton
              name="sent"
              active={allSent}
              disabled={sentDisabled}
              onPress={() => handleMarkAllSent(item)}
            />
            <MiniIconButton name="edit" disabled={busy} onPress={() => openCampaign(item)} />
            <MiniIconButton name="trash" disabled={busy} onPress={() => openDeleteModal(item)} />
          </View>
        </View>

        <View style={styles.progressTrack}>
          <View style={[styles.progressFill, { width: `${progress}%` }, allSent && styles.progressDone]} />
        </View>

        <View style={styles.statsRow}>
          <View style={styles.statBox}>
            <Text style={styles.statNum}>{item.total}</Text>
            <Text style={styles.statLbl}>total</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={[styles.statNum, { color: colors.success }]}>{item.dispatched}</Text>
            <Text style={styles.statLbl}>enviados</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={[styles.statNum, { color: colors.warning }]}>{item.pending}</Text>
            <Text style={styles.statLbl}>pendentes</Text>
          </View>
          <View style={styles.badgeWrap}>
            {item.pending > 0 ? (
              <View style={styles.pendingBadge}>
                <Text style={styles.pendingText}>Ativa</Text>
              </View>
            ) : item.total > 0 ? (
              <View style={styles.doneBadge}>
                <Text style={styles.doneText}>Enviada</Text>
              </View>
            ) : (
              <View style={styles.emptyBadge}>
                <Text style={styles.emptyBadgeText}>Vazia</Text>
              </View>
            )}
          </View>
        </View>
      </View>
    );
  }

  const listHeader = (
    <View style={screenLayout.listHeader}>
      <ErrorBanner message={error} />
      <View style={styles.summaryGrid}>
        <StatCard label="Contatos" value={totals.total} />
        <StatCard label="Enviados" value={totals.dispatched} accent={colors.success} />
        <StatCard label="Pendentes" value={totals.pending} accent={colors.warning} />
      </View>
      <PrimaryButton label="Criar campanha" onPress={openCreate} />
      <Text style={styles.sectionTitle}>Suas campanhas</Text>
    </View>
  );

  return (
    <View style={screenLayout.root}>
      <ScreenHeader title="Campanhas" subtitle={`${items.length} cadastradas · disparos MChat`} />
      {loading && items.length === 0 ? (
        <View style={styles.loadingWrap}>
          {listHeader}
          <ActivityIndicator color={colors.primary} style={{ marginTop: spacing.xxl }} />
        </View>
      ) : (
        <FlatList
          style={screenLayout.list}
          data={items}
          keyExtractor={(item) => item.name}
          ListHeaderComponent={listHeader}
          renderItem={({ item }) => renderCampaign(item)}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                load(true);
              }}
              tintColor={colors.primary}
            />
          }
          ListEmptyComponent={<EmptyState title="Nenhuma campanha" subtitle="Crie a primeira acima" />}
          contentContainerStyle={screenLayout.listContent}
        />
      )}

      <ConfirmModal
        visible={Boolean(deleteTarget)}
        title="Excluir campanha"
        message={
          deleteTarget
            ? `Remove "${deleteTarget.name}" e libera ${deleteTarget.total} cliente(s) desta campanha.`
            : ""
        }
        confirmLabel="Excluir"
        confirmVariant="danger"
        loading={deleting}
        onCancel={closeDeleteModal}
        onConfirm={() => {
          void confirmDelete();
        }}
      />

      <ConfirmModal
        visible={Boolean(sentTarget)}
        title="Marcar enviados"
        message={
          sentTarget
            ? `Marcar ${sentTarget.pending} pendentes de "${sentTarget.name}" como enviados no dia?`
            : ""
        }
        confirmLabel="Confirmar"
        confirmVariant="primary"
        loading={marking}
        onCancel={closeSentModal}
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
  summaryGrid: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm, marginBottom: spacing.lg },
  sectionTitle: {
    ...typography.label,
    color: colors.textSecondary,
    textTransform: "uppercase",
    marginBottom: spacing.sm,
    marginTop: spacing.xs,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    ...shadows.card,
  },
  cardTop: { flexDirection: "row", alignItems: "flex-start", gap: spacing.sm },
  titleBlock: { flex: 1 },
  cardActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    zIndex: 2,
  },
  actionBusy: { marginRight: spacing.xs },
  cardTitle: { ...typography.heading, fontSize: 17, color: colors.text },
  cardMeta: { color: colors.primary, fontSize: 12, fontWeight: "600", marginTop: 2 },
  progressTrack: {
    height: 6,
    backgroundColor: colors.background,
    borderRadius: radius.sm,
    overflow: "hidden",
    marginTop: spacing.md,
    marginBottom: spacing.md,
  },
  progressFill: { height: "100%", backgroundColor: colors.warning, borderRadius: radius.sm },
  progressDone: { backgroundColor: colors.success },
  statsRow: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  statBox: { minWidth: 52 },
  statNum: { fontSize: 18, fontWeight: "800", color: colors.text },
  statLbl: { fontSize: 10, color: colors.textMuted, fontWeight: "600", textTransform: "uppercase" },
  badgeWrap: { marginLeft: "auto" },
  pendingBadge: {
    backgroundColor: colors.warningBg,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
  pendingText: { color: colors.warning, fontWeight: "700", fontSize: 10 },
  doneBadge: {
    backgroundColor: colors.successBg,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
  doneText: { color: colors.success, fontWeight: "700", fontSize: 10 },
  emptyBadge: {
    backgroundColor: colors.background,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
  emptyBadgeText: { color: colors.textMuted, fontWeight: "700", fontSize: 10 },
});
