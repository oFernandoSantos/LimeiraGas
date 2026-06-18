import { ScrollView, StyleSheet, Text, View } from "react-native";
import { formatMchatTagLabel } from "../utils/mchatTags";
import { colors, radius, spacing, typography } from "../theme";

type Props = {
  tags: string[];
  compact?: boolean;
};

export function MchatTagList({ tags, compact = false }: Props) {
  if (tags.length === 0) {
    if (compact) return null;
    return <Text style={styles.empty}>Sem etiqueta MChat</Text>;
  }

  return (
    <ScrollView
      horizontal={compact}
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={[styles.row, compact && styles.rowCompact]}
    >
      {tags.map((tag) => (
        <View key={tag} style={[styles.chip, compact && styles.chipCompact]}>
          <Text style={[styles.label, compact && styles.labelCompact]}>
            {formatMchatTagLabel(tag)}
          </Text>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
  },
  rowCompact: {
    flexWrap: "nowrap",
    marginTop: spacing.sm,
  },
  chip: {
    backgroundColor: "#eef4ff",
    borderColor: "#c7d7fe",
    borderWidth: 1,
    borderRadius: radius.xl,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  chipCompact: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
  label: {
    ...typography.caption,
    color: "#3538cd",
    fontWeight: "700",
  },
  labelCompact: {
    fontSize: 11,
  },
  empty: {
    ...typography.caption,
    color: colors.textMuted,
    fontStyle: "italic",
  },
});
