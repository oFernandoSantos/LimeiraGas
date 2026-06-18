import { Platform, StyleSheet, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { AuthProvider } from "./src/context/AuthContext";
import { RootNavigator } from "./src/navigation/RootNavigator";
import { cssVars, colors, fontFamily } from "./src/theme";

export default function App() {
  useEffect(() => {
    if (Platform.OS !== "web" || typeof document === "undefined") return;

    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href =
      "https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700;800&display=swap";
    document.head.appendChild(link);

    const style = document.createElement("style");
    style.setAttribute("data-limeira-ds", "true");
    style.textContent = `
      ${cssVars}
      html, body, #root {
        background-color: ${colors.background};
      }
      input:focus,
      input:focus-visible,
      textarea:focus,
      textarea:focus-visible {
        outline: 2px solid ${colors.primary} !important;
        outline-offset: 1px;
        box-shadow: none !important;
        border-color: ${colors.primary} !important;
      }
    `;
    document.head.appendChild(style);

    const favicon =
      document.querySelector<HTMLLinkElement>("link[rel*='icon']") ||
      document.createElement("link");
    favicon.rel = "icon";
    favicon.href = "/assets/brand/limeira/icone-limeira-gas.png";
    if (!favicon.parentElement) document.head.appendChild(favicon);

    return () => {
      style.remove();
      link.remove();
    };
  }, []);

  return (
    <View style={styles.root}>
      <StatusBar style="light" />
      <AuthProvider>
        <RootNavigator />
      </AuthProvider>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    ...(Platform.OS === "web"
      ? ({
          height: "100%",
          minHeight: "100vh",
          fontFamily,
        } as object)
      : null),
  },
});
