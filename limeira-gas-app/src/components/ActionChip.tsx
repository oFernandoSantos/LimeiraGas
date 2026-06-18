import { Pressable, StyleSheet, Text } from "react-native";
import { colors, radius, spacing } from "../theme";

type Props = {
  label: string;
  onPress: () => void;
  variant?: "primary" | "success" | "neutral";
  disabled?: boolean;
};

export function ActionChip({ label, onPress, variant = "primary", disabled = false }: Props) {
  return (
    <Pressable
      style={[
        styles.chip,
        variant === "success" && styles.success,
        variant === "neutral" && styles.neutral,
        disabled && styles.chipDisabled,
      ]}
      onPress={onPress}
      disabled={disabled}
    >
      <Text
        style={[
          styles.text,
          variant === "success" && styles.textSuccess,
          variant === "neutral" && styles.textNeutral,
          disabled && styles.textDisabled,
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    backgroundColor: colors.primaryLight,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.primaryLight,
  },
  success: {
    backgroundColor: colors.successBg,
    borderColor: colors.successBg,
  },
  neutral: {
    backgroundColor: colors.neutralBg,
    borderColor: colors.border,
  },
  chipDisabled: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    opacity: 1,
  },
  text: {
    color: colors.primary,
    fontWeight: "700",
    fontSize: 12,
  },
  textSuccess: {
    color: colors.success,
  },
  textNeutral: {
    color: colors.textSecondary,
  },
  textDisabled: {
    color: colors.textMuted,
  },
});
