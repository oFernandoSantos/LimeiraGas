import { Ionicons } from "@expo/vector-icons";
import { Platform, Pressable, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { useAuth } from "../context/AuthContext";
import { SearchBar } from "./SearchBar";
import { colors, radius, shadows, spacing, typography } from "../theme";

type Props = {
  title: string;
  subtitle?: string;
  right?: React.ReactNode;
  onBack?: () => void;
  search?: string;
  onSearchChange?: (value: string) => void;
  searchPlaceholder?: string;
  variant?: "bar" | "light";
};

export function PageHeader({
  title,
  subtitle,
  right,
  onBack,
  search,
  onSearchChange,
  searchPlaceholder = "Busca rápida...",
  variant = "bar",
}: Props) {
  const { user, setSidebarOpen } = useAuth();
  const { width } = useWindowDimensions();
  const narrow = width < 640;
  const showMenu = Platform.OS !== "web" && !onBack && variant === "bar";
  const isBar = variant === "bar";

  return (
    <View style={[isBar ? styles.barWrap : styles.lightWrap, isBar && shadows.header]}>
      <View style={[styles.row, narrow && styles.rowNarrow]}>
        <View style={styles.leading}>
          {onBack ? (
            <Pressable style={isBar ? styles.iconBtnBar : styles.iconBtnLight} onPress={onBack} accessibilityLabel="Voltar">
              <Ionicons name="chevron-back" size={22} color={isBar ? colors.sidebarText : colors.text} />
            </Pressable>
          ) : showMenu ? (
            <Pressable style={styles.iconBtnBar} onPress={() => setSidebarOpen(true)} accessibilityLabel="Abrir menu">
              <Ionicons name="menu" size={22} color={colors.sidebarText} />
            </Pressable>
          ) : null}
          <View style={styles.titles}>
            <Text style={isBar ? styles.barTitle : styles.lightTitle} numberOfLines={2}>
              {title}
            </Text>
            {subtitle ? (
              <Text style={isBar ? styles.barSubtitle : styles.lightSubtitle} numberOfLines={2}>
                {subtitle}
              </Text>
            ) : null}
          </View>
        </View>

        <View style={[styles.trailing, narrow && styles.trailingNarrow]}>
          {right}
          {isBar && user ? (
            <View style={styles.userChip}>
              <Ionicons name="person-circle-outline" size={20} color={colors.accent} />
              {!narrow ? (
                <Text style={styles.userName} numberOfLines={1}>
                  {user.name?.split(" ")[0] || "Usuário"}
                </Text>
              ) : null}
            </View>
          ) : null}
        </View>
      </View>

      {onSearchChange ? (
        <View style={styles.searchWrap}>
          <SearchBar
            value={search || ""}
            onChangeText={onSearchChange}
            placeholder={searchPlaceholder}
            compact={isBar}
          />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  barWrap: {
    backgroundColor: colors.sidebar,
    paddingTop: Platform.OS === "web" ? spacing.lg : spacing.xxl,
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
    borderBottomWidth: 3,
    borderBottomColor: colors.accent,
  },
  lightWrap: {
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.md,
    width: "100%",
  },
  rowNarrow: {
    flexDirection: "column",
    alignItems: "stretch",
  },
  leading: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    flex: 1,
    minWidth: 0,
  },
  trailing: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    flexShrink: 0,
  },
  trailingNarrow: {
    width: "100%",
    justifyContent: "flex-start",
    flexWrap: "wrap",
  },
  iconBtnBar: {
    width: 36,
    height: 36,
    borderRadius: radius.md,
    backgroundColor: "rgba(255,255,255,0.1)",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  iconBtnLight: {
    width: 36,
    height: 36,
    borderRadius: radius.md,
    backgroundColor: colors.neutralBg,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  titles: { flex: 1, minWidth: 0 },
  barTitle: { ...typography.title, color: colors.sidebarText, fontSize: 20 },
  barSubtitle: { color: colors.sidebarMuted, fontSize: 13, marginTop: 2, lineHeight: 18 },
  lightTitle: { ...typography.title, color: colors.text, fontSize: 22 },
  lightSubtitle: { color: colors.textSecondary, fontSize: 14, marginTop: spacing.xs, lineHeight: 20 },
  userChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "rgba(255,255,255,0.1)",
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
    borderRadius: radius.md,
    maxWidth: 140,
  },
  userName: { color: colors.sidebarText, fontWeight: "700", fontSize: 13 },
  searchWrap: { marginTop: spacing.sm, width: "100%" },
});
