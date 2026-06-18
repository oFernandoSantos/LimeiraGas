import { StyleSheet, TextInput, View } from "react-native";
import { colors, radius, spacing } from "../theme";

type Props = {
  value: string;
  onChangeText: (value: string) => void;
  placeholder?: string;
  compact?: boolean;
};

export function SearchBar({
  value,
  onChangeText,
  placeholder = "Buscar...",
  compact = false,
}: Props) {
  return (
    <View style={styles.wrap}>
      <TextInput
        style={[styles.input, compact && styles.inputCompact]}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={compact ? "rgba(248,250,252,0.65)" : colors.textMuted}
        autoCapitalize="none"
        autoCorrect={false}
        clearButtonMode="while-editing"
        accessibilityLabel={placeholder}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    marginBottom: 0,
  },
  input: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderWidth: 1,
    borderColor: colors.borderLight,
    fontSize: 15,
    color: colors.text,
    minHeight: 44,
  },
  inputCompact: {
    backgroundColor: "rgba(255,255,255,0.12)",
    borderColor: "rgba(255,255,255,0.22)",
    color: colors.sidebarText,
  },
});
