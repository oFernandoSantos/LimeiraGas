import { useState } from "react";
import {
  StyleSheet,
  Text,
  TextInput,
  type KeyboardTypeOptions,
  type TextInputProps,
  View,
} from "react-native";
import { FieldLabel } from "./SectionCard";
import { colors, fieldRadius, spacing } from "../theme";

type Props = {
  label: string;
  value: string;
  mask: string;
  onChangeText: (value: string) => void;
  onFocus?: TextInputProps["onFocus"];
  keyboardType?: KeyboardTypeOptions;
  autoCapitalize?: TextInputProps["autoCapitalize"];
  clearOnFocus?: boolean;
};

export function MaskedField({
  label,
  value,
  mask,
  onChangeText,
  onFocus,
  keyboardType,
  autoCapitalize,
  clearOnFocus = true,
}: Props) {
  const [focused, setFocused] = useState(false);
  const showMask = !value && !focused;

  function handleFocus(event: Parameters<NonNullable<TextInputProps["onFocus"]>>[0]) {
    setFocused(true);
    if (clearOnFocus && value) {
      onChangeText("");
    }
    onFocus?.(event);
  }

  return (
    <View style={styles.wrap}>
      <FieldLabel>{label}</FieldLabel>
      <View style={[styles.shell, focused && styles.shellFocused]}>
        {showMask ? <Text style={styles.maskGhost}>{mask}</Text> : null}
        <TextInput
          style={[styles.input, showMask && styles.inputOverMask]}
          value={value}
          onChangeText={onChangeText}
          keyboardType={keyboardType}
          autoCapitalize={autoCapitalize}
          onFocus={handleFocus}
          onBlur={() => setFocused(false)}
          placeholder=""
        />
      </View>
    </View>
  );
}

export const fieldShellStyle = {
  backgroundColor: colors.background,
  borderRadius: fieldRadius,
  borderWidth: 1,
  borderColor: colors.borderLight,
  paddingHorizontal: spacing.md,
  paddingVertical: spacing.md,
  minHeight: 48,
  justifyContent: "center" as const,
};

const styles = StyleSheet.create({
  wrap: {
    marginBottom: spacing.sm,
  },
  shell: {
    ...fieldShellStyle,
    position: "relative",
  },
  shellFocused: {
    borderColor: colors.primary,
  },
  maskGhost: {
    position: "absolute",
    left: spacing.md,
    right: spacing.md,
    fontSize: 15,
    color: colors.textMuted,
    pointerEvents: "none",
  },
  input: {
    fontSize: 15,
    color: colors.text,
    padding: 0,
    margin: 0,
    minHeight: 22,
    borderWidth: 0,
  },
  inputOverMask: {
    color: "transparent",
  },
});
