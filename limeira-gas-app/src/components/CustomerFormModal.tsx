import { useState } from "react";
import { Modal, StyleSheet, Text, TextInput, View } from "react-native";
import { createCustomer } from "../api";
import { PrimaryButton } from "./PrimaryButton";
import { FieldLabel } from "./SectionCard";
import { formStyles } from "../styles/forms";
import { colors, radius, shadows, spacing, typography } from "../theme";

type Props = {
  visible: boolean;
  onClose: () => void;
  onCreated: (customerId: number) => void;
};

export function CustomerFormModal({ visible, onClose, onCreated }: Props) {
  const [phone, setPhone] = useState("");
  const [name, setName] = useState("");
  const [personName, setPersonName] = useState("");
  const [address, setAddress] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit() {
    const digits = phone.replace(/\D/g, "");
    if (digits.length < 10) {
      setError("Informe telefone com DDD.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const customer = await createCustomer({
        phoneNormalized: digits,
        phoneOriginal: phone.trim(),
        name: name.trim() || undefined,
        personName: personName.trim() || undefined,
        addressClean: address.trim() || undefined,
      });
      onCreated(customer.id);
      setPhone("");
      setName("");
      setPersonName("");
      setAddress("");
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao criar cliente");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <Text style={styles.title}>Novo cliente</Text>
          {error ? <Text style={styles.error}>{error}</Text> : null}
          <FieldLabel>Telefone (WhatsApp)</FieldLabel>
          <TextInput
            style={formStyles.input}
            value={phone}
            onChangeText={setPhone}
            keyboardType="phone-pad"
            placeholder="41999999999"
            placeholderTextColor={colors.textMuted}
          />
          <FieldLabel>Nome / apelido</FieldLabel>
          <TextInput style={formStyles.input} value={name} onChangeText={setName} placeholderTextColor={colors.textMuted} />
          <FieldLabel>Nome da pessoa</FieldLabel>
          <TextInput
            style={formStyles.input}
            value={personName}
            onChangeText={setPersonName}
            placeholderTextColor={colors.textMuted}
          />
          <FieldLabel>Endereço</FieldLabel>
          <TextInput
            style={[formStyles.input, formStyles.inputMultiline]}
            value={address}
            onChangeText={setAddress}
            multiline
            placeholderTextColor={colors.textMuted}
          />
          <View style={styles.actions}>
            <PrimaryButton label="Cancelar" variant="secondary" onPress={onClose} compact />
            <PrimaryButton label="Salvar" onPress={submit} disabled={busy} compact />
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.45)",
    justifyContent: "center",
    padding: spacing.lg,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    ...shadows.card,
  },
  title: { ...typography.heading, marginBottom: spacing.md, color: colors.text },
  error: { color: colors.danger, marginBottom: spacing.sm },
  actions: {
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: spacing.sm,
    marginTop: spacing.lg,
  },
});
