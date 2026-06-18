import { Platform, StyleSheet } from "react-native";
import { colors, spacing } from "../theme";

export const screenLayout = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background,
    ...(Platform.OS === "web"
      ? ({
          height: "100%",
          minHeight: "100vh",
        } as object)
      : null),
  },
  scroll: {
    flex: 1,
    ...(Platform.OS === "web" ? ({ minHeight: 0 } as object) : null),
  },
  list: {
    flex: 1,
    ...(Platform.OS === "web" ? ({ minHeight: 0 } as object) : null),
  },
  listContent: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xxxl,
    flexGrow: 1,
    width: "100%",
  },
  listHeader: {
    paddingTop: spacing.lg,
  },
  scrollContent: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    paddingBottom: spacing.xxxl,
    width: "100%",
  },
});
