import { Ionicons } from "@expo/vector-icons";
import { Platform, Pressable, StyleSheet } from "react-native";
import { colors } from "../theme";

type IconName = "edit" | "trash" | "sent";

type Props = {
  name: IconName;
  onPress: () => void;
  disabled?: boolean;
  active?: boolean;
  tone?: "default" | "success" | "info" | "danger" | "dangerOutline";
};

const ICON_SIZE = 18;

export function MiniIconButton({
  name,
  onPress,
  disabled = false,
  active = false,
  tone = "default",
}: Props) {
  const resolvedTone =
    tone !== "default"
      ? tone
      : name === "sent"
        ? "success"
        : name === "edit"
          ? "info"
          : "dangerOutline";

  const sentMuted = name === "sent" && disabled;
  const sentReady = name === "sent" && !disabled && !active;
  const sentDone = name === "sent" && !disabled && active;

  const sentIconColor = sentMuted ? colors.textMuted : colors.surface;

  return (
    <Pressable
      style={[
        styles.button,
        sentReady && resolvedTone === "success" && styles.buttonSuccess,
        sentDone && styles.buttonSentActive,
        sentMuted && styles.buttonMuted,
        name === "edit" && resolvedTone === "info" && styles.buttonInfo,
        name === "trash" && resolvedTone === "dangerOutline" && styles.buttonDangerOutline,
        disabled && name !== "sent" && styles.buttonDisabled,
      ]}
      onPress={onPress}
      disabled={disabled}
      hitSlop={8}
      accessibilityRole="button"
    >
      {name === "sent" ? (
        <Ionicons
          name={sentDone ? "checkmark-circle" : "checkmark-circle-outline"}
          size={ICON_SIZE}
          color={sentIconColor}
        />
      ) : null}
      {name === "edit" ? <Ionicons name="pencil" size={ICON_SIZE} color={colors.surface} /> : null}
      {name === "trash" ? <Ionicons name="trash-outline" size={ICON_SIZE} color={colors.danger} /> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    ...(Platform.OS === "web" ? ({ cursor: "pointer" } as object) : null),
  },
  buttonSuccess: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  buttonInfo: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  buttonDangerOutline: {
    backgroundColor: colors.surface,
    borderColor: colors.danger,
  },
  buttonSentActive: {
    backgroundColor: colors.success,
    borderColor: colors.success,
  },
  buttonMuted: {
    backgroundColor: colors.background,
    borderColor: colors.borderLight,
    ...(Platform.OS === "web" ? ({ cursor: "not-allowed" } as object) : null),
  },
  buttonDisabled: {
    opacity: 0.45,
  },
});
