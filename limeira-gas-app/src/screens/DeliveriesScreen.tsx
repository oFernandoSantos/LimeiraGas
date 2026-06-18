import { useCallback, useState } from "react";
import { Alert, FlatList, RefreshControl, StyleSheet, Text, View } from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import { listDeliveries, updateDelivery } from "../api";
import { ActionChip } from "../components/ActionChip";
import { EmptyState } from "../components/EmptyState";
import { ErrorBanner } from "../components/ErrorBanner";
import { FilterChips } from "../components/FilterChips";
import { ListRowCard } from "../components/ListRowCard";
import { StatusBadge } from "../components/StatusBadge";
import { TopBar } from "../components/TopBar";
import type { DeliveriesScreenProps } from "../navigation/types";
import { screenLayout } from "../styles/screenLayout";
import type { Delivery } from "../types";
import { colors, spacing, typography } from "../theme";

const STATUS_FILTERS = [
  { value: "", label: "Todos" },
  { value: "pendente", label: "Pendente" },
  { value: "saiu", label: "Saiu" },
  { value: "entregue", label: "Entregue" },
  { value: "ausente", label: "Ausente" },
];

export function DeliveriesScreen(_props: DeliveriesScreenProps) {
  const [status, setStatus] = useState("");
  const [items, setItems] = useState<Delivery[]>([]);
  const [error, setError] = useState("");
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    setError("");
    try {
      const result = await listDeliveries({ status: status || undefined });
      setItems(result.items);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao carregar entregas");
    } finally {
      setRefreshing(false);
    }
  }, [status]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  async function markStatus(id: number, next: string) {
    setError("");
    try {
      await updateDelivery(id, { status: next });
      if (next === "entregue") {
        Alert.alert("Entrega concluída", "Estoque baixado automaticamente para os produtos do pedido.");
      }
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao atualizar entrega");
    }
  }

  return (
    <View style={screenLayout.root}>
      <TopBar title="Entregas" subtitle="Marcar entregue baixa estoque automaticamente" />
      <View style={styles.filters}>
        <FilterChips options={STATUS_FILTERS} value={status} onChange={setStatus} />
      </View>
      <View style={styles.bannerWrap}>
        <ErrorBanner message={error} />
      </View>
      <FlatList
        style={screenLayout.list}
        data={items}
        keyExtractor={(item) => String(item.id)}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              load();
            }}
            tintColor={colors.primary}
          />
        }
        ListEmptyComponent={
          <EmptyState title="Sem entregas" subtitle="Registre pedidos para gerar entregas." icon="bicycle-outline" />
        }
        renderItem={({ item }) => {
          const customer = item.order?.customer;
          const name = customer?.personName || customer?.name || "Cliente";
          return (
            <ListRowCard>
              <View style={styles.cardHeader}>
                <Text style={styles.name}>{name}</Text>
                <StatusBadge status={item.status} kind="delivery" />
              </View>
              <Text style={styles.meta}>{customer?.addressClean || "Sem endereço cadastrado"}</Text>
              {item.order?.product ? (
                <Text style={styles.orderLine}>Pedido: {item.order.product}</Text>
              ) : null}
              <View style={styles.row}>
                {item.status !== "saiu" ? (
                  <ActionChip label="Saiu" onPress={() => void markStatus(item.id, "saiu")} />
                ) : null}
                {item.status !== "entregue" ? (
                  <ActionChip label="Entregue" variant="success" onPress={() => void markStatus(item.id, "entregue")} />
                ) : null}
                {item.status !== "ausente" ? (
                  <ActionChip label="Ausente" variant="neutral" onPress={() => void markStatus(item.id, "ausente")} />
                ) : null}
              </View>
            </ListRowCard>
          );
        }}
        contentContainerStyle={screenLayout.listContent}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  filters: { paddingHorizontal: spacing.lg, paddingTop: spacing.sm },
  bannerWrap: { paddingHorizontal: spacing.lg },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: spacing.sm,
  },
  name: { ...typography.heading, fontSize: 15, flex: 1 },
  meta: { color: colors.textSecondary, fontSize: 13, marginTop: spacing.sm, lineHeight: 19 },
  orderLine: { color: colors.text, fontSize: 13, fontWeight: "600", marginTop: spacing.xs },
  row: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm, marginTop: spacing.md },
});
