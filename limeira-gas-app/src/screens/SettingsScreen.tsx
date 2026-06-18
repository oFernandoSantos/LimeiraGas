import { useEffect, useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { getHealth } from "../api";
import { API_URL, DEV_PC_IP } from "../config";
import { PageHeader } from "../components/PageHeader";
import { SectionCard } from "../components/SectionCard";
import type { SettingsScreenProps } from "../navigation/types";
import { colors, spacing } from "../theme";
import { screenLayout } from "../styles/screenLayout";

export function SettingsScreen(_props: SettingsScreenProps) {
  const [online, setOnline] = useState<boolean | null>(null);

  useEffect(() => {
    getHealth()
      .then((res) => setOnline(res.ok))
      .catch(() => setOnline(false));
  }, []);

  return (
    <View style={screenLayout.root}>
      <PageHeader title="Configurações" subtitle="Conexão, sistema e regras de uso" />

      <ScrollView style={screenLayout.scroll} contentContainerStyle={screenLayout.scrollContent}>
        <SectionCard title="API">
          <Row label="URL" value={API_URL} />
          <Row
            label="Status"
            value={online === null ? "Verificando..." : online ? "Online" : "Offline"}
            valueColor={online ? colors.success : colors.danger}
          />
        </SectionCard>

        <SectionCard title="Sistema">
          <Row label="App" value="LimeiraGas CRM" />
          <Row label="Versão" value="1.0.0" />
          <Row label="Plataforma" value="Android + iOS (Expo)" />
          <Row label="Banco" value="MySQL Hostinger (nuvem)" />
        </SectionCard>

        <SectionCard title="Regras de uso">
          <Text style={styles.note}>
            • Não disparar campanha em massa para 24 mil contatos{"\n"}
            • Respeitar opt-out (SAIR){"\n"}
            • MChat = atendimento · CRM = fonte da verdade{"\n"}
            • allows_messages só com opt-in real
          </Text>
        </SectionCard>

        <SectionCard title="Celular físico">
          <Text style={styles.note}>
            Celular e PC na mesma Wi-Fi. IP atual:{" "}
            <Text style={styles.code}>{DEV_PC_IP}</Text>
            {"\n\n"}
            Se não conectar, edite{" "}
            <Text style={styles.code}>.env</Text> ou{" "}
            <Text style={styles.code}>src/config.ts</Text>.
            {"\n\n"}
            Emulador Android: USE_ANDROID_EMULATOR = true
          </Text>
        </SectionCard>
      </ScrollView>
    </View>
  );
}

function Row({
  label,
  value,
  valueColor = colors.text,
}: {
  label: string;
  value: string;
  valueColor?: string;
}) {
  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={[styles.rowValue, { color: valueColor }]} numberOfLines={2}>
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: spacing.md,
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  rowLabel: { color: colors.textSecondary, fontSize: 14, flex: 1 },
  rowValue: { fontSize: 14, fontWeight: "600", flex: 1.2, textAlign: "right" },
  note: { color: colors.textSecondary, fontSize: 14, lineHeight: 22 },
  code: { fontFamily: "monospace", color: colors.primary, fontWeight: "700" },
});
