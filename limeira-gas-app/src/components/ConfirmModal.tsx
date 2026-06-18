import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { PrimaryButton } from "./PrimaryButton";
import { colors, radius, shadows, spacing, typography } from "../theme";

type Props = {
  visible: boolean;
  title: string;
  message: string;
  mode?: "confirm" | "info";
  confirmLabel?: string;
  cancelLabel?: string;
  confirmVariant?: "primary" | "danger";
  loading?: boolean;
  onCancel: () => void;
  onConfirm?: () => void;
};

export function ConfirmModal({
  visible,
  title,
  message,
  mode = "confirm",
  confirmLabel = "Confirmar",
  cancelLabel = "Cancelar",
  confirmVariant = "danger",
  loading = false,
  onCancel,
  onConfirm,
}: Props) {
  const isInfo = mode === "info";

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <Pressable style={styles.backdrop} onPress={loading ? undefined : onCancel}>
        <Pressable style={styles.card} onPress={(event) => event.stopPropagation()}>
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.message}>{message}</Text>
          {isInfo ? (
            <PrimaryButton label="Ok" onPress={onCancel} disabled={loading} />
          ) : (
            <View style={styles.actions}>
              <View style={styles.actionButton}>
                <PrimaryButton label={cancelLabel} variant="outline" onPress={onCancel} disabled={loading} />
              </View>
              <View style={styles.actionButton}>
                <PrimaryButton
                  label={loading ? "Aguarde..." : confirmLabel}
                  variant={confirmVariant}
                  onPress={onConfirm || onCancel}
                  disabled={loading}
                />
              </View>
            </View>
          )}
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: colors.overlay,
    alignItems: "center",
    justifyContent: "center",
    padding: spacing.lg,
  },
  card: {
    width: "100%",
    maxWidth: 420,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.xl,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.card,
  },
  title: {
    ...typography.heading,
    fontSize: 18,
    color: colors.text,
    marginBottom: spacing.sm,
  },
  message: {
    ...typography.body,
    color: colors.textSecondary,
    marginBottom: spacing.xl,
  },
  actions: {
    flexDirection: "row",
    gap: spacing.sm,
  },
  actionButton: {
    flex: 1,
  },
});
