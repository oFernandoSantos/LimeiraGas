import { useState } from "react";
import {
  ActivityIndicator,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "../context/AuthContext";
import { ConfirmModal } from "../components/ConfirmModal";
import { BrandLogo } from "../components/BrandLogo";
import { PrimaryButton } from "../components/PrimaryButton";
import type { LoginScreenProps } from "../navigation/types";
import { colors, spacing, typography } from "../theme";

const BRAND = {
  green: colors.primary,
  greenDark: colors.sidebar,
  greenBorder: colors.sidebarBorder,
  greenLight: colors.primaryLight,
  yellow: colors.accent,
  yellowSoft: colors.accentBg,
  white: colors.surface,
  text: colors.text,
  textSecondary: colors.textSecondary,
  border: colors.border,
  background: colors.background,
  sidebarText: colors.sidebarText,
  sidebarMuted: colors.sidebarMuted,
  pageYellow: "#FFF8E1",
} as const;

const BENEFITS = [
  { icon: "people-outline" as const, label: "Clientes e contatos organizados" },
  { icon: "bicycle-outline" as const, label: "Pedidos e entregas em tempo real" },
  { icon: "refresh-outline" as const, label: "Recompra de gás no momento certo" },
];

const BRAND_SUBTITLE =
  "Controle clientes, pedidos, entregas e recompra de gás em um só lugar.";

type FocusField = "email" | "password" | null;

function LoginLogoPlate({
  width,
  height,
  centered = false,
}: {
  width: number;
  height: number;
  centered?: boolean;
}) {
  return (
    <View style={[styles.logoPlate, centered && styles.logoPlateCenter]}>
      <BrandLogo width={width} height={height} frame="none" />
    </View>
  );
}

export function LoginScreen(_props: LoginScreenProps) {
  const { signIn } = useAuth();
  const { width } = useWindowDimensions();
  const wide = width >= 960;
  const tablet = width >= 720 && width < 960;
  const showBrandColumn = wide || tablet;

  const [email, setEmail] = useState("admin@limeiragas.com");
  const [password, setPassword] = useState("limeira123");
  const [showPassword, setShowPassword] = useState(false);
  const [focused, setFocused] = useState<FocusField>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function handleLogin() {
    setBusy(true);
    setError("");
    try {
      await signIn(email.trim(), password);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Falha no login");
    } finally {
      setBusy(false);
    }
  }

  return (
    <View style={styles.loginPage}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.root}
        keyboardShouldPersistTaps="handled"
      >
        <View
          style={[
            styles.loginCard,
            showBrandColumn && styles.loginCardWide,
            !showBrandColumn && styles.loginCardMobile,
          ]}
        >
          {showBrandColumn ? (
            <View style={[styles.loginBrand, tablet && styles.loginBrandTablet]}>
              <View style={styles.brandAccentBar} />
              <LoginLogoPlate width={wide ? 268 : 220} height={wide ? 66 : 56} centered />
              <Text style={styles.brandHeadline}>Atendimento rápido, entregas organizadas.</Text>
              <Text style={styles.brandSubtitle}>{BRAND_SUBTITLE}</Text>

              <View style={styles.loginBenefits}>
                {BENEFITS.map((item) => (
                  <View key={item.label} style={styles.benefitCard}>
                    <View style={styles.benefitIconWrap}>
                      <Ionicons name={item.icon} size={18} color={BRAND.green} />
                    </View>
                    <Text style={styles.benefitText}>{item.label}</Text>
                  </View>
                ))}
              </View>
            </View>
          ) : null}

          <View style={[styles.loginFormPanel, showBrandColumn && styles.loginFormPanelWide]}>
            {!showBrandColumn ? (
              <View style={styles.mobileBrandHeader}>
                <LoginLogoPlate width={220} height={56} centered />
              </View>
            ) : null}

            <Text style={styles.formSubtitle}>Entrar</Text>

            <Text style={styles.label}>E-mail</Text>
            <View
              style={[
                styles.inputWrap,
                focused === "email" && styles.inputWrapFocused,
              ]}
            >
              <Ionicons name="mail-outline" size={18} color={BRAND.textSecondary} style={styles.inputIcon} />
              <TextInput
                style={styles.loginInput}
                value={email}
                onChangeText={setEmail}
                autoCapitalize="none"
                keyboardType="email-address"
                placeholder="seu@email.com"
                placeholderTextColor={BRAND.textSecondary}
                onFocus={() => setFocused("email")}
                onBlur={() => setFocused(null)}
              />
            </View>

            <Text style={styles.label}>Senha</Text>
            <View
              style={[
                styles.inputWrap,
                focused === "password" && styles.inputWrapFocused,
              ]}
            >
              <Ionicons name="lock-closed-outline" size={18} color={BRAND.textSecondary} style={styles.inputIcon} />
              <TextInput
                style={styles.loginInput}
                value={password}
                onChangeText={setPassword}
                secureTextEntry={!showPassword}
                placeholder="••••••••"
                placeholderTextColor={BRAND.textSecondary}
                onFocus={() => setFocused("password")}
                onBlur={() => setFocused(null)}
              />
              <Pressable
                onPress={() => setShowPassword((v) => !v)}
                style={styles.eyeButton}
                accessibilityRole="button"
                accessibilityLabel={showPassword ? "Ocultar senha" : "Mostrar senha"}
              >
                <Ionicons
                  name={showPassword ? "eye-off-outline" : "eye-outline"}
                  size={20}
                  color={BRAND.textSecondary}
                />
              </Pressable>
            </View>

            <View style={styles.buttonWrap}>
              <PrimaryButton label={busy ? "Entrando..." : "Entrar"} onPress={handleLogin} disabled={busy} />
            </View>

            {busy ? <ActivityIndicator color={BRAND.green} style={styles.loader} /> : null}

            <View style={styles.secureRow}>
              <Ionicons name="shield-checkmark-outline" size={16} color={BRAND.green} />
              <Text style={styles.secureText}>Ambiente administrativo seguro</Text>
            </View>

            {__DEV__ ? (
              <Text style={styles.demoHint}>Demo: admin@limeiragas.com / limeira123</Text>
            ) : null}
          </View>
        </View>
      </ScrollView>

      <ConfirmModal visible={Boolean(error)} mode="info" title="Login" message={error} onCancel={() => setError("")} />
    </View>
  );
}

const styles = StyleSheet.create({
  loginPage: {
    flex: 1,
    backgroundColor: BRAND.background,
    ...(Platform.OS === "web" ? ({ minHeight: "100vh" } as object) : {}),
  },
  scroll: {
    flex: 1,
  },
  root: {
    flexGrow: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.xxl,
    minHeight: Platform.OS === "web" ? ("100vh" as unknown as number) : undefined,
  },
  loginCard: {
    width: "100%",
    maxWidth: 440,
    backgroundColor: BRAND.white,
    borderRadius: 28,
    borderWidth: 1,
    borderColor: BRAND.border,
    overflow: "hidden",
    shadowColor: BRAND.greenDark,
    shadowOffset: { width: 0, height: 20 },
    shadowOpacity: 0.14,
    shadowRadius: 40,
    elevation: 10,
  },
  loginCardWide: {
    maxWidth: 1120,
    minHeight: 580,
    flexDirection: "row",
    alignItems: "stretch",
  },
  loginCardMobile: {
    maxWidth: 480,
  },
  loginBrand: {
    flex: 0.58,
    backgroundColor: BRAND.greenDark,
    paddingHorizontal: spacing.xxxl + 8,
    paddingVertical: spacing.xxxl + 8,
    justifyContent: "center",
    alignItems: "center",
    gap: spacing.md,
    minWidth: 0,
    position: "relative",
    overflow: "hidden",
    borderRightWidth: 1,
    borderRightColor: BRAND.greenBorder,
    ...(Platform.OS === "web"
      ? ({
          backgroundImage: `linear-gradient(165deg, ${BRAND.greenDark} 0%, ${BRAND.green} 100%)`,
        } as object)
      : {}),
  },
  brandAccentBar: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 4,
    backgroundColor: BRAND.yellow,
  },
  logoPlate: {
    alignSelf: "center",
    backgroundColor: BRAND.white,
    borderRadius: 16,
    paddingHorizontal: 22,
    paddingVertical: 16,
    borderWidth: 1,
    borderColor: BRAND.border,
    shadowColor: BRAND.greenDark,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.1,
    shadowRadius: 14,
    elevation: 4,
    alignItems: "center",
  },
  logoPlateCenter: {
    alignSelf: "center",
  },
  loginBrandTablet: {
    flex: 0.52,
    paddingHorizontal: spacing.xxl,
  },
  brandHeadline: {
    ...typography.heading,
    fontSize: 26,
    lineHeight: 34,
    color: BRAND.sidebarText,
    marginTop: spacing.lg,
    maxWidth: 420,
    textAlign: "center",
  },
  brandSubtitle: {
    ...typography.body,
    fontSize: 15,
    lineHeight: 23,
    color: BRAND.sidebarMuted,
    maxWidth: 400,
    textAlign: "center",
  },
  loginBenefits: {
    marginTop: spacing.lg,
    gap: spacing.sm,
    maxWidth: 420,
    width: "100%",
    alignSelf: "center",
  },
  benefitCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    backgroundColor: BRAND.white,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: BRAND.border,
    borderLeftWidth: 4,
    borderLeftColor: BRAND.yellow,
    paddingVertical: spacing.sm + 2,
    paddingHorizontal: spacing.md,
  },
  benefitIconWrap: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: BRAND.greenLight,
    alignItems: "center",
    justifyContent: "center",
  },
  benefitText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 19,
    fontWeight: "600",
    color: BRAND.text,
  },
  loginFormPanel: {
    flex: 1,
    backgroundColor: BRAND.white,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.xxl,
    justifyContent: "center",
    gap: 2,
  },
  loginFormPanelWide: {
    flex: 0.42,
    paddingHorizontal: 48,
    paddingVertical: 48,
  },
  mobileBrandHeader: {
    alignItems: "center",
    marginBottom: spacing.lg,
  },
  formSubtitle: {
    ...typography.title,
    fontSize: 26,
    lineHeight: 32,
    color: BRAND.greenDark,
    marginBottom: spacing.lg,
    textAlign: "center",
  },
  label: {
    ...typography.bodyStrong,
    color: BRAND.text,
    marginTop: spacing.md,
    marginBottom: spacing.xs,
    fontSize: 13,
  },
  inputWrap: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1.5,
    borderColor: BRAND.border,
    borderRadius: 12,
    backgroundColor: BRAND.white,
    minHeight: 50,
    paddingHorizontal: spacing.md,
  },
  inputWrapFocused: {
    borderColor: BRAND.green,
    backgroundColor: "#FAFFFC",
    shadowColor: BRAND.green,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.15,
    shadowRadius: 6,
    elevation: 2,
  },
  inputIcon: {
    marginRight: spacing.sm,
  },
  loginInput: {
    flex: 1,
    fontSize: 15,
    color: BRAND.text,
    paddingVertical: Platform.OS === "web" ? 14 : spacing.sm,
    ...(Platform.OS === "web" ? ({ outlineStyle: "none" } as object) : {}),
  },
  eyeButton: {
    padding: spacing.xs,
    marginLeft: spacing.xs,
  },
  buttonWrap: {
    marginTop: spacing.xl,
  },
  loader: {
    marginTop: spacing.sm,
  },
  secureRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.xs,
    marginTop: spacing.lg,
  },
  secureText: {
    fontSize: 12,
    color: BRAND.textSecondary,
    fontWeight: "500",
  },
  demoHint: {
    color: BRAND.textSecondary,
    fontSize: 11,
    marginTop: spacing.md,
    textAlign: "center",
    opacity: 0.75,
  },
});
