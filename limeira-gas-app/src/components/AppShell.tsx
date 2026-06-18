import type { ComponentType } from "react";
import { Platform, View, StyleSheet } from "react-native";
import { useNavigation, useRoute } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { AppSidebar } from "./AppSidebar";
import type { RootStackParamList } from "../navigation/types";
import { colors } from "../theme";

export function withAppShell<P extends object>(Component: ComponentType<P>) {
  return function Wrapped(props: P) {
    const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
    const route = useRoute();
    const activeRoute = route.name as keyof RootStackParamList;

    return (
      <View style={styles.root}>
        <AppSidebar navigation={navigation} activeRoute={activeRoute} />
        <View style={styles.content}>
          <Component {...props} />
        </View>
      </View>
    );
  };
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    flexDirection: Platform.OS === "web" ? "row" : "column",
    backgroundColor: colors.background,
    ...(Platform.OS === "web" ? ({ minHeight: "100vh" } as object) : null),
  },
  content: {
    flex: 1,
    minWidth: 0,
    ...(Platform.OS === "web" ? ({ minHeight: "100vh" } as object) : null),
  },
});
