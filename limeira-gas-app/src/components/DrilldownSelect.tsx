import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { FieldLabel } from "./SectionCard";
import { fieldShellStyle } from "./MaskedField";
import { colors, spacing } from "../theme";

type Option = {
  value: string;
  label: string;
};

type Props = {
  label?: string;
  value: string;
  options: readonly Option[];
  onChange: (value: string) => void;
  mask?: string;
  placeholder?: string;
};

export function DrilldownSelect({
  label,
  value,
  options,
  onChange,
  mask = "Manhã / Tarde / Noite",
  placeholder = "Selecione",
}: Props) {
  const [open, setOpen] = useState(false);
  const selected = options.find((option) => option.value === value);

  function handleSelect(next: string) {
    onChange(next);
    setOpen(false);
  }

  return (
    <View style={styles.wrap}>
      {label ? <FieldLabel>{label}</FieldLabel> : null}
      <View style={[styles.shell, open && styles.shellOpen]}>
        <Pressable style={styles.trigger} onPress={() => setOpen((prev) => !prev)}>
          {!selected ? <Text style={styles.maskGhost}>{mask}</Text> : null}
          <Text style={[styles.triggerText, !selected && styles.triggerHidden]}>
            {selected?.label ?? placeholder}
          </Text>
          <Text style={[styles.chevron, open && styles.chevronOpen]}>›</Text>
        </Pressable>

        {open ? (
          <View style={styles.list}>
            {options.map((option) => {
              const active = option.value === value;
              return (
                <Pressable
                  key={option.value}
                  style={[styles.option, active && styles.optionActive]}
                  onPress={() => handleSelect(option.value)}
                >
                  <Text style={[styles.optionText, active && styles.optionTextActive]}>{option.label}</Text>
                  {active ? <Text style={styles.check}>✓</Text> : null}
                </Pressable>
              );
            })}
          </View>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    marginBottom: spacing.sm,
  },
  shell: {
    ...fieldShellStyle,
    paddingHorizontal: 0,
    paddingVertical: 0,
    overflow: "hidden",
  },
  shellOpen: {
    borderColor: colors.primary,
  },
  trigger: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    minHeight: 48,
  },
  triggerText: {
    flex: 1,
    fontSize: 15,
    color: colors.text,
    fontWeight: "500",
  },
  triggerHidden: {
    opacity: 0,
  },
  maskGhost: {
    position: "absolute",
    left: spacing.md,
    fontSize: 15,
    color: colors.textMuted,
  },
  chevron: {
    color: colors.textSecondary,
    fontSize: 22,
    fontWeight: "300",
    transform: [{ rotate: "90deg" }],
  },
  chevronOpen: {
    color: colors.primary,
    transform: [{ rotate: "-90deg" }],
  },
  list: {
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
    backgroundColor: colors.surface,
  },
  option: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
  },
  optionActive: {
    backgroundColor: colors.primaryLight,
  },
  optionText: {
    fontSize: 15,
    color: colors.text,
  },
  optionTextActive: {
    color: colors.primaryDark,
    fontWeight: "700",
  },
  check: {
    color: colors.primary,
    fontWeight: "700",
    fontSize: 16,
  },
});
