import { StyleSheet } from "react-native";
import { colors, radius, spacing } from "../theme";

export const formStyles = StyleSheet.create({
  input: {
    backgroundColor: colors.surface,
    borderRadius: radius.field,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    borderWidth: 1,
    borderColor: colors.borderLight,
    fontSize: 15,
    color: colors.text,
    minHeight: 44,
  },
  inputMultiline: {
    minHeight: 88,
    textAlignVertical: "top",
  },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.pill,
    backgroundColor: colors.neutralBg,
    borderWidth: 1,
    borderColor: colors.border,
    marginRight: spacing.sm,
  },
  chipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  chipText: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  chipTextActive: {
    color: colors.surface,
    fontWeight: "700",
  },
});
