import { useCallback, useState } from "react";
import { FlatList, Linking, Platform, Pressable, RefreshControl, StyleSheet, Text, View } from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import { createMessage, listRecompraCustomers } from "../api";
import { ConfirmModal } from "../components/ConfirmModal";
import { EmptyState } from "../components/EmptyState";
import { ErrorBanner } from "../components/ErrorBanner";
import { FilterChips } from "../components/FilterChips";
import { ListRowCard } from "../components/ListRowCard";
import { PrimaryButton } from "../components/PrimaryButton";
import { StatusBadge } from "../components/StatusBadge";
import { TopBar } from "../components/TopBar";
import { fillMessageTemplate, MESSAGE_TEMPLATES, whatsAppUrl } from "../constants";
import type { RecompraScreenProps } from "../navigation/types";
import { screenLayout } from "../styles/screenLayout";
import type { Customer } from "../types";
import { colors, spacing, typography } from "../theme";

const FILTERS = [
  { value: "today", label: "Chamar hoje" },
  { value: "overdue", label: "Atrasados" },
  { value: "window", label: "25-35 dias" },
  { value: "inactive", label: "Inativos 60d" },
] as const;

function formatPhone(phone: string) {
  if (phone.length !== 13) return phone;
  return `(${phone.slice(2, 4)}) ${phone.slice(4, 9)}-${phone.slice(9)}`;
}

export function RecompraScreen({ navigation }: RecompraScreenProps) {
  const [filter, setFilter] = useState("today");
  const [items, setItems] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");

  const load = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    setError("");
    try {
      const result = await listRecompraCustomers({ filter });
      setItems(result.items);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao carregar");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [filter]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  async function copyAndOpen(customer: Customer) {
    const name = customer.personName || customer.name || "cliente";
    const msg = fillMessageTemplate(MESSAGE_TEMPLATES.recompra, name);
    if (Platform.OS === "web" && typeof navigator !== "undefined" && navigator.clipboard) {
      await navigator.clipboard.writeText(msg);
    }
    await createMessage({ customerId: customer.id, body: msg, type: "recompra", status: "copiada" }).catch(() => null);
    Linking.openURL(whatsAppUrl(customer.phoneNormalized, msg));
  }

  return (
    <View style={screenLayout.root}>
      <TopBar title="Clientes que podem precisar de gás" subtitle="Oportunidades de recompra e contato" />
      <View style={styles.filters}>
        <FilterChips options={FILTERS as unknown as { value: string; label: string }[]} value={filter} onChange={setFilter} />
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
              load(true);
            }}
            tintColor={colors.primary}
          />
        }
        ListEmptyComponent={
          !loading ? (
            <EmptyState title="Nenhum cliente" subtitle="Ajuste o filtro ou registre pedidos." icon="call-outline" />
          ) : null
        }
        renderItem={({ item }) => {
          const name = item.personName || item.name || "Sem nome";
          return (
            <ListRowCard>
              <Pressable onPress={() => navigation.navigate("CustomerDetail", { customerId: item.id })}>
                <View style={styles.cardHeader}>
                  <Text style={styles.name}>{name}</Text>
                  <StatusBadge status={item.status} />
                </View>
                <Text style={styles.phone}>{formatPhone(item.phoneNormalized)}</Text>
                <Text style={styles.meta}>
                  {item.neighborhood || "Sem bairro"} · Pontuação {item.score}
                </Text>
              </Pressable>
              <View style={styles.actions}>
                <PrimaryButton label="Copiar + WhatsApp" variant="secondary" onPress={() => void copyAndOpen(item)} />
              </View>
            </ListRowCard>
          );
        }}
        contentContainerStyle={screenLayout.listContent}
      />
      <ConfirmModal visible={Boolean(info)} mode="info" title="Recompra" message={info} onCancel={() => setInfo("")} />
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
  phone: { color: colors.primary, fontWeight: "700", marginTop: spacing.sm },
  meta: { color: colors.textSecondary, fontSize: 12, marginTop: spacing.xs },
  actions: { marginTop: spacing.md },
});
