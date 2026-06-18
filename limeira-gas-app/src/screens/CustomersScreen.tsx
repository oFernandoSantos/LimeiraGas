import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useFocusEffect, useRoute } from "@react-navigation/native";
import { getStats, listCustomers } from "../api";
import { CustomerCard } from "../components/CustomerCard";
import { CustomerFormModal } from "../components/CustomerFormModal";
import { EmptyState } from "../components/EmptyState";
import { ErrorBanner } from "../components/ErrorBanner";
import { FilterChips } from "../components/FilterChips";
import { PageHeader } from "../components/PageHeader";
import { PrimaryButton } from "../components/PrimaryButton";
import { SearchBar } from "../components/SearchBar";
import { StatCard } from "../components/StatCard";
import { CUSTOMER_STATUSES } from "../constants";
import type { CustomersListParams, CustomersListScreenProps } from "../navigation/types";
import { screenLayout } from "../styles/screenLayout";
import type { Customer } from "../types";
import type { Stats } from "../types";
import { MCHAT_TAG_FILTERS } from "../utils/mchatTags";
import { colors, layout, spacing } from "../theme";

const PAGE_SIZE = 30;

export function CustomersScreen({ navigation }: CustomersListScreenProps) {
  const route = useRoute();
  const routeParams = (route.params || {}) as CustomersListParams;
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [mchatTag, setMchatTag] = useState("");
  const [campaignFilter, setCampaignFilter] = useState(routeParams.campaign || "");
  const [pendingOnly, setPendingOnly] = useState(Boolean(routeParams.pendingOnly));
  const [campaignDraft, setCampaignDraft] = useState(routeParams.campaignDraft || "");
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [summary, setSummary] = useState<Stats | null>(null);
  const [createVisible, setCreateVisible] = useState(false);

  const load = useCallback(
    async (pageToLoad: number, append: boolean, silent = false) => {
      if (append) setLoadingMore(true);
      else if (!silent) setLoading(true);
      setError("");

      try {
        const trimmed = search.trim();
        if (trimmed.length > 0 && trimmed.length < 3) {
          setCustomers([]);
          setTotal(0);
          return;
        }

        const result = await listCustomers({
          search: trimmed.length >= 3 ? trimmed : undefined,
          status: status || undefined,
          mchatTag: mchatTag || undefined,
          campaign: campaignFilter || undefined,
          campaignDispatched: pendingOnly ? false : undefined,
          page: pageToLoad,
          limit: PAGE_SIZE,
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
    [search, status, mchatTag, campaignFilter, pendingOnly]
  );

  useEffect(() => {
    setCampaignFilter(routeParams.campaign || "");
    setPendingOnly(Boolean(routeParams.pendingOnly));
    setCampaignDraft(routeParams.campaignDraft || "");
  }, [routeParams.campaign, routeParams.pendingOnly, routeParams.campaignDraft]);

  useEffect(() => {
    const timer = setTimeout(() => {
      load(1, false);
    }, 350);
    return () => clearTimeout(timer);
  }, [search, status, mchatTag, campaignFilter, pendingOnly, load]);

  useFocusEffect(
    useCallback(() => {
      load(1, false, true);
      getStats().then(setSummary).catch(() => setSummary(null));
    }, [load])
  );

  const hasMore = customers.length < total;

  function clearCampaignFilter() {
    setCampaignFilter("");
    setPendingOnly(false);
    setCampaignDraft("");
    navigation.setParams({
      campaign: undefined,
      pendingOnly: undefined,
      campaignDraft: undefined,
    });
  }

  const listHeader = (
    <View style={screenLayout.listHeader}>
      <View style={styles.summaryGrid}>
        <StatCard label="Total" value={summary?.total ?? total} icon="people-outline" />
        <StatCard label="Não classificados" value={summary?.notClassified ?? 0} icon="ellipse-outline" accent={colors.neutral} />
        <StatCard label="Confirmados" value={summary?.confirmed ?? 0} icon="checkmark-circle-outline" accent={colors.success} />
        <StatCard label="Pediram p/ sair" value={summary?.optOut ?? 0} icon="ban-outline" accent={colors.danger} />
      </View>
      {campaignFilter ? (
        <View style={styles.campaignBanner}>
          <Text style={styles.campaignBannerText}>
            Campanha: {campaignFilter}
            {pendingOnly ? " · só pendentes" : ""}
          </Text>
          <Pressable onPress={clearCampaignFilter}>
            <Text style={styles.campaignBannerClear}>Limpar</Text>
          </Pressable>
        </View>
      ) : null}
      {campaignDraft ? (
        <View style={styles.draftBanner}>
          <Text style={styles.draftBannerText}>
            Adicionar clientes em "{campaignDraft}". Abra a ficha → Campanha → salvar.
          </Text>
          <Pressable onPress={clearCampaignFilter}>
            <Text style={styles.campaignBannerClear}>Fechar</Text>
          </Pressable>
        </View>
      ) : null}
      <SearchBar
        value={search}
        onChangeText={setSearch}
        placeholder="Telefone, nome ou endereço (mín. 3 caracteres)"
      />
      <Text style={styles.filterLabel}>Status do cliente</Text>
      <FilterChips options={CUSTOMER_STATUSES} value={status} onChange={setStatus} />
      <Text style={styles.filterLabel}>Etiqueta MChat</Text>
      <FilterChips options={MCHAT_TAG_FILTERS} value={mchatTag} onChange={setMchatTag} />
      <ErrorBanner message={error} />
    </View>
  );

  return (
    <View style={screenLayout.root}>
      <PageHeader
        title="Base de Clientes"
        subtitle="Organize contatos, identifique clientes reais e controle a recompra."
        right={
          <View style={styles.headerActions}>
            <PrimaryButton label="Novo cliente" onPress={() => setCreateVisible(true)} compact />
            <PrimaryButton label="Importar" onPress={() => navigation.navigate("ImportContacts")} variant="outline" compact />
          </View>
        }
      />

      <CustomerFormModal
        visible={createVisible}
        onClose={() => setCreateVisible(false)}
        onCreated={(id) => navigation.navigate("CustomerDetail", { customerId: id })}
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
          renderItem={({ item }) => (
            <CustomerCard
              customer={item}
              onPress={() =>
                navigation.navigate("CustomerDetail", {
                  customerId: item.id,
                  campaignDraft: campaignDraft || undefined,
                })
              }
            />
          )}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                load(1, false, true);
              }}
              tintColor={colors.primary}
            />
          }
          onEndReached={() => {
            if (!loadingMore && hasMore && !loading) {
              load(page + 1, true, true);
            }
          }}
          onEndReachedThreshold={0.4}
          ListFooterComponent={
            loadingMore ? (
              <ActivityIndicator color={colors.primary} style={{ marginVertical: spacing.lg }} />
            ) : null
          }
          ListEmptyComponent={
            <EmptyState
              title={
                search.trim().length > 0 && search.trim().length < 3
                  ? "Digite ao menos 3 caracteres"
                  : "Nenhum cliente encontrado"
              }
              subtitle={
                search || status || mchatTag || campaignFilter
                  ? "Tente outro filtro ou limpe a busca"
                  : "Importe sua base de contatos ou cadastre um novo cliente."
              }
              icon="people-outline"
              actionLabel={!search && !status ? "Importar contatos" : undefined}
              onAction={!search && !status ? () => navigation.navigate("ImportContacts") : undefined}
            />
          }
          contentContainerStyle={[
            screenLayout.listContent,
            customers.length === 0 && styles.emptyList,
          ]}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  headerActions: { flexDirection: "row", gap: spacing.sm },
  summaryGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  loadingWrap: {
    flex: 1,
    paddingHorizontal: spacing.lg,
  },
  emptyList: {
    flexGrow: 1,
    justifyContent: "center",
  },
  filterLabel: {
    fontSize: 11,
    fontWeight: "700",
    color: colors.textSecondary,
    textTransform: "uppercase",
    marginBottom: spacing.xs,
    marginTop: spacing.sm,
  },
  campaignBanner: {
    backgroundColor: colors.primaryLight,
    borderRadius: 10,
    padding: spacing.md,
    marginBottom: spacing.md,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: spacing.sm,
  },
  campaignBannerText: {
    color: colors.primaryDark,
    fontWeight: "700",
    flex: 1,
    fontSize: 13,
  },
  campaignBannerClear: {
    color: colors.primary,
    fontWeight: "700",
    fontSize: 13,
  },
  draftBanner: {
    backgroundColor: colors.warningBg,
    borderRadius: 10,
    padding: spacing.md,
    marginBottom: spacing.md,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: spacing.sm,
  },
  draftBannerText: {
    color: colors.warning,
    fontWeight: "600",
    flex: 1,
    fontSize: 13,
    lineHeight: 18,
  },
});
