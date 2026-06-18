import { ActivityIndicator, View } from "react-native";
import { NavigationContainer, DefaultTheme } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { useAuth } from "../context/AuthContext";
import { withAppShell } from "../components/AppShell";
import type { RootStackParamList } from "./types";
import { LoginScreen } from "../screens/LoginScreen";
import { DashboardScreen } from "../screens/DashboardScreen";
import { CustomersScreen } from "../screens/CustomersScreen";
import { CustomerDetailScreen } from "../screens/CustomerDetailScreen";
import { ImportScreen } from "../screens/ImportScreen";
import { ClassifyScreen } from "../screens/ClassifyScreen";
import { OrdersScreen } from "../screens/OrdersScreen";
import { DeliveriesScreen } from "../screens/DeliveriesScreen";
import { ProductsScreen } from "../screens/ProductsScreen";
import { RecompraScreen } from "../screens/RecompraScreen";
import { CampaignsScreen } from "../screens/CampaignsScreen";
import { CampaignCreateScreen } from "../screens/CampaignCreateScreen";
import { CampaignDetailScreen } from "../screens/CampaignDetailScreen";
import { CampaignAddFromBaseScreen } from "../screens/CampaignAddFromBaseScreen";
import { MessagesScreen } from "../screens/MessagesScreen";
import { ReportsScreen } from "../screens/ReportsScreen";
import { IntegrationsScreen } from "../screens/IntegrationsScreen";
import { SettingsScreen } from "../screens/SettingsScreen";
import { colors } from "../theme";

const Stack = createNativeStackNavigator<RootStackParamList>();

const navTheme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    background: colors.background,
    primary: colors.primary,
    card: colors.surface,
    text: colors.text,
    border: colors.border,
  },
};

const Dashboard = withAppShell(DashboardScreen);
const CustomersList = withAppShell(CustomersScreen);
const CustomerDetail = withAppShell(CustomerDetailScreen);
const ImportContacts = withAppShell(ImportScreen);
const ClassifyContacts = withAppShell(ClassifyScreen);
const Orders = withAppShell(OrdersScreen);
const Deliveries = withAppShell(DeliveriesScreen);
const Products = withAppShell(ProductsScreen);
const Recompra = withAppShell(RecompraScreen);
const CampaignsList = withAppShell(CampaignsScreen);
const CampaignCreate = withAppShell(CampaignCreateScreen);
const CampaignDetail = withAppShell(CampaignDetailScreen);
const CampaignAddFromBase = withAppShell(CampaignAddFromBaseScreen);
const Messages = withAppShell(MessagesScreen);
const Reports = withAppShell(ReportsScreen);
const Integrations = withAppShell(IntegrationsScreen);
const Settings = withAppShell(SettingsScreen);

export function RootNavigator() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.background }}>
        <ActivityIndicator color={colors.primary} size="large" />
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      <NavigationContainer theme={navTheme}>
        <Stack.Navigator screenOptions={{ headerShown: false, animation: "fade" }}>
          {!user ? (
            <Stack.Screen name="Login" component={LoginScreen} />
          ) : user.role === "entregador" ? (
            <Stack.Screen name="Deliveries" component={Deliveries} />
          ) : (
            <>
              <Stack.Screen name="Dashboard" component={Dashboard} />
              <Stack.Screen name="CustomersList" component={CustomersList} />
              <Stack.Screen name="CustomerDetail" component={CustomerDetail} />
              <Stack.Screen name="ImportContacts" component={ImportContacts} />
              <Stack.Screen name="ClassifyContacts" component={ClassifyContacts} />
              <Stack.Screen name="Orders" component={Orders} />
              <Stack.Screen name="Deliveries" component={Deliveries} />
              <Stack.Screen name="Products" component={Products} />
              <Stack.Screen name="Recompra" component={Recompra} />
              <Stack.Screen name="CampaignsList" component={CampaignsList} />
              <Stack.Screen name="CampaignCreate" component={CampaignCreate} />
              <Stack.Screen name="CampaignDetail" component={CampaignDetail} />
              <Stack.Screen name="CampaignAddFromBase" component={CampaignAddFromBase} />
              <Stack.Screen name="Messages" component={Messages} />
              <Stack.Screen name="Reports" component={Reports} />
              <Stack.Screen name="Integrations" component={Integrations} />
              <Stack.Screen name="Settings" component={Settings} />
            </>
          )}
        </Stack.Navigator>
      </NavigationContainer>
    </SafeAreaProvider>
  );
}
