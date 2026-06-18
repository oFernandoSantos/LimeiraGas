import { Ionicons } from "@expo/vector-icons";
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useAuth } from "../context/AuthContext";
import type { RootStackParamList } from "../navigation/types";
import { BrandLogo } from "./BrandLogo";
import { colors, layout, radius, spacing, typography } from "../theme";

type Nav = NativeStackNavigationProp<RootStackParamList>;

type Item = {
  key: keyof RootStackParamList;
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  roles?: string[];
};

const MAIN_ITEMS: Item[] = [
  { key: "Dashboard", label: "Dashboard", icon: "grid-outline" },
  { key: "CustomersList", label: "Clientes", icon: "people-outline" },
  { key: "ImportContacts", label: "Importar contatos", icon: "cloud-upload-outline", roles: ["admin", "gerente"] },
  { key: "Orders", label: "Pedidos", icon: "receipt-outline" },
  { key: "Deliveries", label: "Entregas", icon: "bicycle-outline" },
  { key: "Products", label: "Produtos/Estoque", icon: "cube-outline", roles: ["admin", "gerente"] },
  { key: "Recompra", label: "Recompra", icon: "flame-outline" },
  { key: "CampaignsList", label: "Campanhas", icon: "megaphone-outline" },
  { key: "Messages", label: "Mensagens", icon: "chatbubbles-outline" },
];

const SYSTEM_ITEMS: Item[] = [
  { key: "Reports", label: "Relatórios", icon: "bar-chart-outline", roles: ["admin", "gerente"] },
  { key: "Integrations", label: "Integrações", icon: "git-network-outline", roles: ["admin"] },
  { key: "ClassifyContacts", label: "Classificar base", icon: "funnel-outline", roles: ["admin", "gerente", "atendente"] },
  { key: "Settings", label: "Configurações", icon: "settings-outline", roles: ["admin", "gerente"] },
];

type Props = {
  navigation: Nav;
  activeRoute: keyof RootStackParamList;
  compact?: boolean;
};

export function AppSidebar({ navigation, activeRoute, compact = false }: Props) {
  const { user, signOut, sidebarOpen, setSidebarOpen } = useAuth();
  const role = user?.role || "atendente";

  const filter = (items: Item[]) =>
    items.filter((item) => !item.roles || item.roles.includes(role) || role === "admin");

  if (role === "entregador") {
    return (
      <View style={[styles.sidebar, compact && styles.sidebarCompact]}>
        <BrandLogo variant={compact ? "icon" : "horizontal"} width={compact ? 36 : 170} height={compact ? 36 : 44} frame="badge" />
        <SidebarLink
          label="Entregas"
          icon="bicycle-outline"
          active={activeRoute === "Deliveries"}
          onPress={() => navigation.navigate("Deliveries")}
          compact={compact}
        />
        <Pressable style={styles.logout} onPress={signOut}>
          <Text style={styles.logoutText}>Sair</Text>
        </Pressable>
      </View>
    );
  }

  const main = filter(MAIN_ITEMS);
  const system = filter(SYSTEM_ITEMS);

  const content = (
    <>
      <View style={styles.brandRow}>
        <BrandLogo
          variant={compact ? "icon" : "horizontal"}
          width={compact ? 40 : 180}
          height={compact ? 40 : 46}
          frame="badge"
        />
      </View>
      {!compact ? (
        <Text style={styles.user} numberOfLines={1}>
          {user?.name}
        </Text>
      ) : null}
      <ScrollView style={styles.menu} showsVerticalScrollIndicator={false}>
        {!compact ? <Text style={styles.sectionLabel}>Operação</Text> : null}
        {main.map((item) => (
          <SidebarLink
            key={item.key}
            label={item.label}
            icon={item.icon}
            active={activeRoute === item.key}
            compact={compact}
            onPress={() => {
              navigation.navigate(item.key as never);
              setSidebarOpen(false);
            }}
          />
        ))}
        {!compact && system.length > 0 ? <View style={styles.divider} /> : null}
        {!compact ? <Text style={styles.sectionLabel}>Sistema</Text> : null}
        {system.map((item) => (
          <SidebarLink
            key={item.key}
            label={item.label}
            icon={item.icon}
            active={activeRoute === item.key}
            compact={compact}
            onPress={() => {
              navigation.navigate(item.key as never);
              setSidebarOpen(false);
            }}
          />
        ))}
      </ScrollView>
      <Pressable style={styles.logout} onPress={signOut} accessibilityLabel="Sair">
        <Ionicons name="log-out-outline" size={16} color={colors.sidebarMuted} />
        {!compact ? <Text style={styles.logoutText}>Sair</Text> : null}
      </Pressable>
    </>
  );

  if (Platform.OS !== "web") {
    if (!sidebarOpen) return null;
    return (
      <Pressable style={styles.overlay} onPress={() => setSidebarOpen(false)}>
        <Pressable style={styles.drawer} onPress={(e) => e.stopPropagation()}>
          {content}
        </Pressable>
      </Pressable>
    );
  }

  return <View style={[styles.sidebar, compact && styles.sidebarCompact]}>{content}</View>;
}

function SidebarLink({
  label,
  icon,
  active,
  onPress,
  compact,
}: {
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  active: boolean;
  onPress: () => void;
  compact?: boolean;
}) {
  return (
    <Pressable
      style={[styles.link, active && styles.linkActive]}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
    >
      <Ionicons name={icon} size={18} color={active ? colors.primaryDark : colors.sidebarText} />
      {!compact ? (
        <Text style={[styles.linkText, active && styles.linkTextActive]} numberOfLines={1}>
          {label}
        </Text>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  sidebar: {
    width: layout.sidebarWidth,
    backgroundColor: colors.sidebar,
    borderRightWidth: 1,
    borderRightColor: colors.sidebarBorder,
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.md,
    ...(Platform.OS === "web" ? ({ minHeight: "100vh" } as object) : { flex: 1 }),
  },
  sidebarCompact: {
    width: layout.sidebarCompactWidth,
    alignItems: "center",
    paddingHorizontal: spacing.sm,
  },
  overlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: colors.overlay,
    zIndex: 20,
  },
  drawer: {
    width: layout.sidebarWidth,
    height: "100%",
    backgroundColor: colors.sidebar,
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.md,
  },
  brandRow: { marginBottom: spacing.sm, alignItems: "flex-start" },
  user: { color: colors.sidebarMuted, fontSize: 12, marginBottom: spacing.md },
  menu: { flex: 1 },
  sectionLabel: {
    ...typography.label,
    color: colors.sidebarMuted,
    marginBottom: spacing.sm,
    marginTop: spacing.xs,
    paddingHorizontal: spacing.sm,
    textTransform: "uppercase",
  },
  divider: {
    height: 1,
    backgroundColor: colors.sidebarBorder,
    marginVertical: spacing.md,
  },
  link: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    paddingVertical: spacing.sm + 2,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.md,
    marginBottom: 2,
  },
  linkActive: { backgroundColor: colors.sidebarActive },
  linkText: { color: colors.sidebarText, fontWeight: "600", fontSize: 13, flex: 1 },
  linkTextActive: { color: colors.primaryDark, fontWeight: "700" },
  logout: {
    marginTop: spacing.md,
    padding: spacing.sm,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  logoutText: { color: colors.sidebarMuted, fontWeight: "700", fontSize: 13 },
});
