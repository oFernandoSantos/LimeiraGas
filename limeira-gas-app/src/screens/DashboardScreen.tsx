import { useCallback, useState } from "react";
import { Platform, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import { getStats } from "../api";
import { useAuth } from "../context/AuthContext";
import { ErrorBanner } from "../components/ErrorBanner";
import { LoadingView } from "../components/LoadingView";
import { PageHeader } from "../components/PageHeader";
import { PrimaryButton } from "../components/PrimaryButton";
import { SectionCard } from "../components/SectionCard";
import { StatCard } from "../components/StatCard";
import { WelcomeCard } from "../components/WelcomeCard";
import type { DashboardScreenProps } from "../navigation/types";
import type { Stats } from "../types";
import { colors, spacing } from "../theme";
import { screenLayout } from "../styles/screenLayout";

export function DashboardScreen({ navigation }: DashboardScreenProps) {
  const { user } = useAuth();
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    setError("");
    try {
      setStats(await getStats());
    } catch {
      setError("API offline. Rode limeira-gas-api na porta 3001.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  if (loading && !stats) {
    return (
      <View style={screenLayout.root}>
        <PageHeader title="Dashboard" subtitle="Visão geral da operação" />
        <LoadingView label="Carregando painel..." />
      </View>
    );
  }

  return (
    <View style={screenLayout.root}>
      <PageHeader
        title="Dashboard"
        subtitle="Visão geral da operação"
        right={
          Platform.OS === "web" ? (
            <PrimaryButton label="Novo pedido" onPress={() => navigation.navigate("Orders")} compact />
          ) : undefined
        }
      />
      <ScrollView
        style={screenLayout.scroll}
        contentContainerStyle={screenLayout.scrollContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(true); }} tintColor={colors.primary} />
        }
      >
        <ErrorBanner message={error} />
        <WelcomeCard userName={user?.name} />

        <SectionCard title="Números principais">
          <View style={styles.grid}>
            <StatCard label="Total de contatos" value={stats?.total ?? 0} icon="people-outline" subtitle="Na base do CRM" />
            <StatCard label="Confirmados" value={stats?.confirmed ?? 0} icon="checkmark-circle-outline" accent={colors.success} />
            <StatCard label="Prováveis" value={stats?.probable ?? 0} icon="help-circle-outline" accent={colors.warning} />
            <StatCard label="Não classificados" value={stats?.notClassified ?? 0} icon="ellipse-outline" accent={colors.neutral} />
          </View>
        </SectionCard>

        <SectionCard title="Operação de hoje">
          <View style={styles.grid}>
            <StatCard label="Pedidos hoje" value={stats?.ordersToday ?? 0} icon="receipt-outline" accent={colors.primary} />
            <StatCard label="Fat. hoje" value={`R$ ${(stats?.revenueToday ?? 0).toFixed(0)}`} icon="cash-outline" />
            <StatCard label="Entregas pendentes" value={stats?.pendingDeliveries ?? 0} icon="bicycle-outline" accent={colors.warning} subtitle="Aguardando saída" />
            <StatCard label="Estoque baixo" value={stats?.lowStock ?? 0} icon="warning-outline" accent={colors.warning} />
          </View>
        </SectionCard>

        <SectionCard title="Atalhos rápidos">
          <Text style={styles.hint}>Acesso direto às áreas mais usadas no dia a dia.</Text>
          <View style={styles.links}>
            <Text style={styles.link} onPress={() => navigation.navigate("CustomersList")}>→ Base de clientes</Text>
            <Text style={styles.link} onPress={() => navigation.navigate("Recompra")}>→ Clientes para chamar</Text>
            <Text style={styles.link} onPress={() => navigation.navigate("ImportContacts")}>→ Importar contatos</Text>
            <Text style={styles.link} onPress={() => navigation.navigate("Orders")}>→ Ver pedidos</Text>
          </View>
          {Platform.OS !== "web" ? (
            <View style={styles.mobileAction}>
              <PrimaryButton label="Novo pedido" onPress={() => navigation.navigate("Orders")} />
            </View>
          ) : null}
        </SectionCard>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  hint: { color: colors.textSecondary, fontSize: 14, lineHeight: 20 },
  links: { marginTop: spacing.lg, gap: spacing.sm },
  link: { color: colors.primary, fontWeight: "700", fontSize: 15 },
  mobileAction: { marginTop: spacing.lg },
});
