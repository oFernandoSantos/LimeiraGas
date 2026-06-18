import { Pressable, StyleSheet, Text } from "react-native";
import { colors, radius, spacing } from "../theme";

type Props = {
  label: string;
  onPress: () => void;
  variant?: "primary" | "secondary" | "outline" | "danger" | "success";
  disabled?: boolean;
  compact?: boolean;
};

export function PrimaryButton({
  label,
  onPress,
  variant = "primary",
  disabled = false,
  compact = false,
}: Props) {
  return (
    <Pressable
      style={({ pressed }) => [
        styles.button,
        compact && styles.compact,
        variant === "primary" && styles.primary,
        variant === "secondary" && styles.secondary,
        variant === "outline" && styles.outline,
        variant === "danger" && styles.danger,
        variant === "success" && styles.success,
        disabled && styles.disabled,
        disabled && variant === "secondary" && styles.secondaryDisabled,
        pressed && !disabled && styles.pressed,
      ]}
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
    >
      <Text
        style={[
          styles.label,
          compact && styles.compactLabel,
          variant === "primary" && styles.primaryLabel,
        variant === "secondary" && !disabled && styles.lightLabel,
        variant === "outline" && styles.outlineLabel,
        variant === "danger" && !disabled && styles.lightLabel,
        variant === "success" && !disabled && styles.lightLabel,
        disabled && variant === "secondary" && styles.secondaryDisabledLabel,
        disabled && variant !== "secondary" && styles.disabledLabel,
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    borderRadius: radius.md,
    paddingVertical: spacing.md + 2,
    paddingHorizontal: spacing.lg,
    alignItems: "center",
    justifyContent: "center",
    minHeight: 46,
  },
  primary: {
    backgroundColor: colors.accent,
  },
  compact: {
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    minHeight: 38,
  },
  pressed: { opacity: 0.92 },
  secondary: {
    backgroundColor: colors.primary,
  },
  outline: {
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.primary,
  },
  danger: {
    backgroundColor: colors.danger,
  },
  success: {
    backgroundColor: colors.success,
  },
  disabled: {
    opacity: 0.55,
  },
  secondaryDisabled: {
    backgroundColor: colors.neutralBg,
    borderWidth: 1,
    borderColor: colors.border,
    opacity: 1,
  },
  label: {
    fontWeight: "700",
    fontSize: 15,
  },
  compactLabel: {
    fontSize: 13,
  },
  primaryLabel: {
    color: colors.text,
  },
  outlineLabel: {
    color: colors.primary,
  },
  lightLabel: {
    color: colors.surface,
  },
  disabledLabel: {
    color: colors.textMuted,
  },
  secondaryDisabledLabel: {
    color: colors.textMuted,
  },
});
