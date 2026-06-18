import { useCallback, useState } from "react";
import { RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import { getReportSummary } from "../api";
import { ErrorBanner } from "../components/ErrorBanner";
import { SectionCard } from "../components/SectionCard";
import { StatCard } from "../components/StatCard";
import { TopBar } from "../components/TopBar";
import type { ReportsScreenProps } from "../navigation/types";
import { screenLayout } from "../styles/screenLayout";
import type { ReportSummary } from "../types";
import { colors, spacing, typography } from "../theme";

export function ReportsScreen(_props: ReportsScreenProps) {
  const [report, setReport] = useState<ReportSummary | null>(null);
  const [error, setError] = useState("");
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    setError("");
    setRefreshing(true);
    try {
      setReport(await getReportSummary());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao carregar relatórios");
    } finally {
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  return (
    <View style={screenLayout.root}>
      <TopBar title="Relatórios" subtitle="Visão clara para o dono da distribuidora" />
      <ScrollView
        style={screenLayout.scroll}
        contentContainerStyle={screenLayout.scrollContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={load} tintColor={colors.primary} />}
      >
        <ErrorBanner message={error} />
        <SectionCard title="Base de contatos">
          <View style={styles.grid}>
            <StatCard label="Total" value={report?.total ?? 0} icon="people-outline" />
            <StatCard label="Confirmados" value={report?.confirmed ?? 0} accent={colors.success} icon="checkmark-circle-outline" />
            <StatCard label="Prováveis" value={report?.probable ?? 0} accent={colors.warning} icon="help-circle-outline" />
            <StatCard label="Não classificados" value={report?.notClassified ?? 0} icon="ellipse-outline" accent={colors.neutral} />
            <StatCard label="Opt-out" value={report?.optOut ?? 0} accent={colors.danger} icon="ban-outline" />
          </View>
        </SectionCard>
        <SectionCard title="Operação">
          <View style={styles.grid}>
            <StatCard label="Recompra hoje" value={report?.recompraToday ?? 0} icon="call-outline" />
            <StatCard label="Pedidos hoje" value={report?.ordersToday ?? 0} icon="receipt-outline" />
            <StatCard label="Fat. hoje" value={`R$ ${(report?.revenueToday ?? 0).toFixed(0)}`} icon="cash-outline" />
            <StatCard label="Fat. mês" value={`R$ ${(report?.revenueMonth ?? 0).toFixed(0)}`} icon="calendar-outline" />
            <StatCard label="Estoque baixo" value={report?.lowStock ?? 0} accent={colors.warning} icon="warning-outline" />
            <StatCard label="Entregas pend." value={report?.pendingDeliveries ?? 0} icon="bicycle-outline" />
          </View>
        </SectionCard>
        <SectionCard title="Produtos mais vendidos (mês)">
          {(report?.topProducts || []).length === 0 ? (
            <Text style={styles.empty}>Sem vendas registradas no mês.</Text>
          ) : (
            (report?.topProducts || []).map((item, index) => (
              <View key={`${item.name}-${index}`} style={styles.rankRow}>
                <Text style={styles.rankPos}>{index + 1}.</Text>
                <View style={styles.rankBody}>
                  <Text style={styles.rankName}>{item.name}</Text>
                  <Text style={styles.rankMeta}>
                    {item.quantity} un · R$ {item.revenue.toFixed(2)}
                  </Text>
                </View>
              </View>
            ))
          )}
        </SectionCard>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  empty: { color: colors.textMuted, fontSize: 14 },
  rankRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  rankPos: { ...typography.bodyStrong, color: colors.primary, width: 24 },
  rankBody: { flex: 1 },
  rankName: { ...typography.bodyStrong, color: colors.text },
  rankMeta: { color: colors.textSecondary, fontSize: 13, marginTop: 2 },
});
