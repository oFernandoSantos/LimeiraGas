import { useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { createCampaign } from "../api";
import { ConfirmModal } from "../components/ConfirmModal";
import { DrilldownSelect } from "../components/DrilldownSelect";
import { MaskedField } from "../components/MaskedField";
import { PrimaryButton } from "../components/PrimaryButton";
import { SectionCard } from "../components/SectionCard";
import { ScreenHeader } from "../components/ScreenHeader";
import type { CampaignCreateScreenProps } from "../navigation/types";
import { screenLayout } from "../styles/screenLayout";
import { colors, fieldRadius, spacing, typography } from "../theme";

const NAME_MASK = "Quarta - 17/06 - Manhã";
const DATE_MASK = "dd/mm/aaaa";
const DAY_PERIODS = [
  { value: "Manhã", label: "Manhã" },
  { value: "Tarde", label: "Tarde" },
  { value: "Noite", label: "Noite" },
] as const;

type InfoModal = {
  title: string;
  message: string;
};

function capitalizeFirst(value: string) {
  if (!value) return "";
  return value.charAt(0).toUpperCase() + value.slice(1);
}

function formatScheduledDate(value: string) {
  const digits = value.replace(/\D/g, "").slice(0, 8);
  if (!digits.length) return "";
  if (digits.length <= 2) return digits;
  if (digits.length <= 4) return `${digits.slice(0, 2)}/${digits.slice(2)}`;

  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
}

function isValidDateBR(value: string) {
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(value.trim());
  if (!match) return false;

  const day = Number(match[1]);
  const month = Number(match[2]);
  const year = Number(match[3]);
  const parsed = new Date(year, month - 1, day);

  return parsed.getFullYear() === year && parsed.getMonth() === month - 1 && parsed.getDate() === day;
}

export function CampaignCreateScreen({ navigation }: CampaignCreateScreenProps) {
  const [campaignName, setCampaignName] = useState("");
  const [scheduledDate, setScheduledDate] = useState("");
  const [sendTime, setSendTime] = useState("");
  const [creating, setCreating] = useState(false);
  const [infoModal, setInfoModal] = useState<InfoModal | null>(null);

  function showInfo(title: string, message: string) {
    setInfoModal({ title, message });
  }

  function goToAddClients(name: string) {
    navigation.replace("CampaignAddFromBase", { campaignName: name });
  }

  function handleNameChange(value: string) {
    setCampaignName(capitalizeFirst(value));
  }

  function handleDateChange(value: string) {
    setScheduledDate(formatScheduledDate(value));
  }

  async function handleCreate() {
    const name = campaignName.trim();
    const date = scheduledDate.trim();
    const time = sendTime.trim();

    if (!name || !date || !time) {
      showInfo("Campanha", "Preencha nome, data e momento do dia.");
      return;
    }

    if (!isValidDateBR(date)) {
      showInfo("Campanha", "Data invalida. Use dd/mm/aaaa.");
      return;
    }

    setCreating(true);
    try {
      const campaign = await createCampaign({ name, scheduledDate: date, sendTime: time });
      goToAddClients(campaign.name);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Não foi possível criar";
      if (/ja existe|exist/i.test(message)) {
        goToAddClients(name);
        return;
      }
      showInfo("Erro", message);
    } finally {
      setCreating(false);
    }
  }

  return (
    <View style={screenLayout.root}>
      <ScreenHeader title="Criar campanha" subtitle="Configure antes de adicionar clientes" onBack={() => navigation.goBack()} />

      <ScrollView style={screenLayout.scroll} contentContainerStyle={styles.content}>
        <SectionCard title="Dados da campanha">
          <MaskedField
            label="Nome da campanha"
            value={campaignName}
            mask={NAME_MASK}
            onChangeText={handleNameChange}
            autoCapitalize="sentences"
          />

          <MaskedField
            label="Data"
            value={scheduledDate}
            mask={DATE_MASK}
            onChangeText={handleDateChange}
            keyboardType="numeric"
          />

          <DrilldownSelect
            label="Momento do dia"
            value={sendTime}
            options={DAY_PERIODS}
            onChange={setSendTime}
            mask="Manhã / Tarde / Noite"
          />
        </SectionCard>

        <View style={styles.previewBox}>
          <Text style={styles.previewLabel}>Preview</Text>
          <Text style={styles.previewName}>{campaignName.trim() || "—"}</Text>
          <Text style={styles.previewMeta}>
            {scheduledDate.trim() ? `Agenda ${scheduledDate.trim()}` : "—"}
            {sendTime ? ` · ${sendTime}` : ""}
          </Text>
        </View>

        <PrimaryButton
          label={creating ? "Criando..." : "Criar campanha"}
          onPress={handleCreate}
          disabled={creating}
        />
      </ScrollView>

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
  content: {
    padding: spacing.lg,
    paddingBottom: spacing.xxl,
    gap: spacing.lg,
  },
  previewBox: {
    backgroundColor: colors.primaryLight,
    borderRadius: fieldRadius,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.primary,
  },
  previewLabel: {
    ...typography.label,
    color: colors.primaryDark,
    textTransform: "uppercase",
    marginBottom: spacing.xs,
  },
  previewName: {
    ...typography.heading,
    fontSize: 18,
    color: colors.text,
  },
  previewMeta: {
    color: colors.textSecondary,
    marginTop: spacing.xs,
    fontSize: 13,
  },
});
