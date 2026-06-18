import { useCallback, useState } from "react";
import { ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";
import { getIntegrationStatus, saveMchatIntegration } from "../api";
import { ChannelStatusCard } from "../components/ChannelStatusCard";
import { ConfirmModal } from "../components/ConfirmModal";
import { PrimaryButton } from "../components/PrimaryButton";
import { SectionCard, FieldLabel } from "../components/SectionCard";
import { TopBar } from "../components/TopBar";
import type { IntegrationsScreenProps } from "../navigation/types";
import { formStyles } from "../styles/forms";
import { screenLayout } from "../styles/screenLayout";
import type { IntegrationStatus } from "../types";
import { colors, radius, spacing, typography } from "../theme";

export function IntegrationsScreen(_props: IntegrationsScreenProps) {
  const [status, setStatus] = useState<IntegrationStatus | null>(null);
  const [webhook, setWebhook] = useState("");
  const [token, setToken] = useState("");
  const [info, setInfo] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const result = await getIntegrationStatus();
    setStatus(result);
    setWebhook(result.mchat.webhook || "");
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  async function save() {
    setBusy(true);
    try {
      await saveMchatIntegration({ webhook, token });
      setInfo("Configuração MChat salva. Webhook: POST /webhooks/mchat/message");
      load();
    } catch (err) {
      setInfo(err instanceof Error ? err.message : "Erro");
    } finally {
      setBusy(false);
    }
  }

  const mchatConnected = Boolean(status?.mchat?.webhook);

  return (
    <View style={screenLayout.root}>
      <TopBar title="Conexão dos canais" subtitle="WhatsApp, redes e Maximizados Chat" />
      <ScrollView style={screenLayout.scroll} contentContainerStyle={screenLayout.scrollContent}>
        <View style={styles.heroRow}>
          <View style={styles.heroIcon}>
            <Ionicons name="link-outline" size={28} color={colors.primary} />
          </View>
          <Text style={styles.heroText}>Configure os canais para receber mensagens e pedidos no CRM.</Text>
        </View>

        <SectionCard title="Status dos canais">
          <ChannelStatusCard
            name="WhatsApp / Maximizados Chat"
            status={mchatConnected ? "connected" : "offline"}
            detail={mchatConnected ? "Webhook configurado no CRM." : "Configure o webhook abaixo para conectar."}
            metric={mchatConnected ? `Última config: ${status?.mchat?.webhook?.slice(0, 40)}…` : undefined}
          />
          <ChannelStatusCard
            name="Instagram"
            status="attention"
            detail="Integração visual — conecte via MChat ou n8n quando disponível."
          />
          <ChannelStatusCard
            name="Facebook"
            status="attention"
            detail="Integração visual — conecte via MChat ou n8n quando disponível."
          />
        </SectionCard>

        <SectionCard title="MChat / Maximizados">
          <Text style={styles.hint}>Sem API direta: importe CSV. Com webhook, receba eventos no CRM.</Text>
          <FieldLabel>Webhook URL (CRM)</FieldLabel>
          <TextInput
            style={formStyles.input}
            value={webhook}
            onChangeText={setWebhook}
            placeholder="https://seu-dominio/webhooks/mchat/message"
            placeholderTextColor={colors.textMuted}
          />
          <FieldLabel>Token / API Key</FieldLabel>
          <TextInput
            style={formStyles.input}
            value={token}
            onChangeText={setToken}
            secureTextEntry
            placeholder="Opcional"
            placeholderTextColor={colors.textMuted}
          />
          <PrimaryButton label={busy ? "Salvando..." : "Salvar MChat"} onPress={() => void save()} disabled={busy} />
        </SectionCard>

        <SectionCard title="n8n (automação)">
          <Text style={styles.line}>POST /webhooks/n8n/import</Text>
          <Text style={styles.line}>GET /customers/recompra?filter=today</Text>
          <Text style={styles.line}>GET /reports/summary</Text>
        </SectionCard>

        <SectionCard title="Últimos logs">
          {(status?.logs || []).map((log) => (
            <Text key={log.id} style={styles.log}>
              {log.provider} · {log.status} · {log.message?.slice(0, 80)}
            </Text>
          ))}
          {!status?.logs?.length ? <Text style={styles.log}>Nenhum log registrado ainda.</Text> : null}
        </SectionCard>
      </ScrollView>
      <ConfirmModal visible={Boolean(info)} mode="info" title="Integrações" message={info} onCancel={() => setInfo("")} />
    </View>
  );
}

const styles = StyleSheet.create({
  heroRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.lg,
  },
  heroIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.primaryLight,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  heroText: { flex: 1, ...typography.body, color: colors.textSecondary },
  hint: { ...typography.body, color: colors.textSecondary, marginBottom: spacing.md },
  line: { color: colors.text, marginBottom: spacing.xs, fontSize: 13, fontFamily: "monospace" },
  log: { color: colors.textSecondary, fontSize: 12, marginBottom: spacing.sm, lineHeight: 18 },
});
