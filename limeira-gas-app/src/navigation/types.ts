import type { NativeStackScreenProps } from "@react-navigation/native-stack";

export type CustomersListParams = {
  campaign?: string;
  pendingOnly?: boolean;
  campaignDraft?: string;
};

export type RootStackParamList = {
  Login: undefined;
  Dashboard: undefined;
  CustomersList: CustomersListParams | undefined;
  CustomerDetail: { customerId: number; campaignDraft?: string };
  ImportContacts: undefined;
  ClassifyContacts: undefined;
  Orders: undefined;
  Deliveries: undefined;
  Products: undefined;
  Recompra: undefined;
  CampaignsList: undefined;
  CampaignCreate: undefined;
  CampaignDetail: { campaignName: string };
  CampaignAddFromBase: { campaignName: string };
  Messages: undefined;
  Reports: undefined;
  Integrations: undefined;
  Settings: undefined;
};

export type LoginScreenProps = NativeStackScreenProps<RootStackParamList, "Login">;
export type DashboardScreenProps = NativeStackScreenProps<RootStackParamList, "Dashboard">;
export type CustomersListScreenProps = NativeStackScreenProps<RootStackParamList, "CustomersList">;
export type CustomerDetailScreenProps = NativeStackScreenProps<RootStackParamList, "CustomerDetail">;
export type OrdersScreenProps = NativeStackScreenProps<RootStackParamList, "Orders">;
export type SettingsScreenProps = NativeStackScreenProps<RootStackParamList, "Settings">;
export type CampaignsListScreenProps = NativeStackScreenProps<RootStackParamList, "CampaignsList">;
export type CampaignDetailScreenProps = NativeStackScreenProps<RootStackParamList, "CampaignDetail">;
export type CampaignAddFromBaseScreenProps = NativeStackScreenProps<RootStackParamList, "CampaignAddFromBase">;
export type CampaignCreateScreenProps = NativeStackScreenProps<RootStackParamList, "CampaignCreate">;
export type RecompraScreenProps = NativeStackScreenProps<RootStackParamList, "Recompra">;
export type ImportScreenProps = NativeStackScreenProps<RootStackParamList, "ImportContacts">;
export type DeliveriesScreenProps = NativeStackScreenProps<RootStackParamList, "Deliveries">;
export type ProductsScreenProps = NativeStackScreenProps<RootStackParamList, "Products">;
export type MessagesScreenProps = NativeStackScreenProps<RootStackParamList, "Messages">;
export type ReportsScreenProps = NativeStackScreenProps<RootStackParamList, "Reports">;
export type IntegrationsScreenProps = NativeStackScreenProps<RootStackParamList, "Integrations">;
export type ClassifyScreenProps = NativeStackScreenProps<RootStackParamList, "ClassifyContacts">;

declare global {
  namespace ReactNavigation {
    interface RootParamList extends RootStackParamList {}
  }
}
