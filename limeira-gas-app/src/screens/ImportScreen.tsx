import { useState } from "react";
import { ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { importCsv } from "../api";
import { ConfirmModal } from "../components/ConfirmModal";
import { PrimaryButton } from "../components/PrimaryButton";
import { SectionCard, FieldLabel } from "../components/SectionCard";
import { TopBar } from "../components/TopBar";
import type { ImportScreenProps } from "../navigation/types";
import { formStyles } from "../styles/forms";
import { screenLayout } from "../styles/screenLayout";
import type { ImportReport } from "../types";
import { colors, spacing, typography } from "../theme";

export function ImportScreen(_props: ImportScreenProps) {
  const [csv, setCsv] = useState("");
  const [origin, setOrigin] = useState("planilha");
  const [busy, setBusy] = useState(false);
  const [report, setReport] = useState<ImportReport | null>(null);
  const [error, setError] = useState("");

  async function runImport(dryRun: boolean) {
    setBusy(true);
    setError("");
    try {
      const result = await importCsv({ csv, originDefault: origin, dryRun });
      setReport(result.report);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Falha na importação");
    } finally {
      setBusy(false);
    }
  }

  return (
    <View style={screenLayout.root}>
      <TopBar title="Importar contatos" subtitle="Envie CSV ou export do MChat em poucos passos" />
      <ScrollView style={screenLayout.scroll} contentContainerStyle={screenLayout.scrollContent}>
        <SectionCard title="Passo 1 · Colar arquivo">
          <Text style={styles.hint}>
            Cabeçalho na 1ª linha. Colunas: nome, telefone, bairro, endereço...
          </Text>
          <TextInput
            style={[formStyles.input, formStyles.inputMultiline, styles.textarea]}
            value={csv}
            onChangeText={setCsv}
            multiline
            placeholder="nome;telefone;bairro..."
            placeholderTextColor={colors.textMuted}
          />
          <FieldLabel>Origem da importação</FieldLabel>
          <TextInput
            style={formStyles.input}
            value={origin}
            onChangeText={setOrigin}
            placeholderTextColor={colors.textMuted}
          />
        </SectionCard>

        {report ? (
          <SectionCard title="Relatório">
            <Text style={styles.reportOk}>Importação concluída!</Text>
            <Text style={styles.line}>Lidas: {report.read}</Text>
            <Text style={styles.line}>Novos: {report.imported}</Text>
            <Text style={styles.line}>Atualizados: {report.updated}</Text>
            <Text style={styles.line}>Duplicados: {report.duplicates}</Text>
            <Text style={styles.line}>Telefones inválidos: {report.invalidPhones}</Text>
            <Text style={styles.line}>Sem telefone: {report.noPhone}</Text>
          </SectionCard>
        ) : null}

        <View style={styles.actions}>
          <PrimaryButton
            label={busy ? "Aguarde..." : "Preview (dry-run)"}
            variant="secondary"
            onPress={() => void runImport(true)}
            disabled={busy || !csv.trim()}
          />
          <PrimaryButton
            label={busy ? "Aguarde..." : "Importar agora"}
            onPress={() => void runImport(false)}
            disabled={busy || !csv.trim()}
          />
        </View>
      </ScrollView>
      <ConfirmModal visible={Boolean(error)} mode="info" title="Importação" message={error} onCancel={() => setError("")} />
    </View>
  );
}

const styles = StyleSheet.create({
  hint: { ...typography.body, color: colors.textSecondary, marginBottom: spacing.md },
  textarea: { minHeight: 180, fontSize: 13 },
  reportOk: {
    marginBottom: spacing.md,
    fontWeight: "700",
    color: colors.primary,
    fontSize: 15,
  },
  line: { color: colors.text, marginBottom: spacing.xs, fontSize: 14 },
  actions: { gap: spacing.sm, marginTop: spacing.sm },
});
