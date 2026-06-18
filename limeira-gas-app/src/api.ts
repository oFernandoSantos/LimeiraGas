import { Platform } from "react-native";
import { API_URL } from "./config";
import type {
  AuthUser,
  CampaignCustomerListResponse,
  CampaignSummary,
  Customer,
  CustomerListResponse,
  CustomerUpdatePayload,
  DeliveryListResponse,
  ImportReport,
  IntegrationStatus,
  MessageListResponse,
  Order,
  OrderListResponse,
  Product,
  StockMovement,
  ProductListResponse,
  ReportSummary,
  Stats,
} from "./types";

let authToken: string | null = null;

export function setAuthToken(token: string | null) {
  authToken = token;
}

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (authToken) headers.Authorization = `Bearer ${authToken}`;

  const response = await fetch(`${API_URL}${path}`, {
    headers,
    ...options,
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: response.statusText }));
    throw new Error(error.error || "Erro na API");
  }

  return response.json() as Promise<T>;
}

export function login(email: string, password: string) {
  return request<{ token: string; user: AuthUser }>("/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
}

export function getMe(token: string) {
  setAuthToken(token);
  return request<{ user: AuthUser }>("/auth/me");
}

export function getStats() {
  return request<Stats>("/stats");
}

export function getReportSummary() {
  return request<ReportSummary>("/reports/summary");
}

export function listCustomers(params: {
  search?: string;
  status?: string;
  mchatTag?: string;
  campaign?: string;
  campaignDispatched?: boolean;
  page?: number;
  limit?: number;
}) {
  const query = new URLSearchParams();
  if (params.search) query.set("search", params.search);
  if (params.status) query.set("status", params.status);
  if (params.mchatTag) query.set("mchatTag", params.mchatTag);
  if (params.campaign) query.set("campaign", params.campaign);
  if (params.campaignDispatched === true) query.set("campaignDispatched", "true");
  if (params.campaignDispatched === false) query.set("campaignDispatched", "false");
  query.set("page", String(params.page || 1));
  query.set("limit", String(params.limit || 30));
  return request<CustomerListResponse>(`/customers?${query.toString()}`);
}

export function listRecompraCustomers(params?: { filter?: string; page?: number; limit?: number }) {
  const query = new URLSearchParams();
  query.set("filter", params?.filter || "today");
  query.set("page", String(params?.page || 1));
  query.set("limit", String(params?.limit || 50));
  return request<CustomerListResponse>(`/customers/recompra?${query.toString()}`);
}

export function bulkUpdateCustomers(payload: {
  ids: number[];
  status?: string;
  priority?: string;
  optOut?: boolean;
  allowsMessages?: boolean;
}) {
  return request<{ ok: boolean; updated: number }>("/customers/bulk", {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export function getCustomer(id: number) {
  return request<Customer>(`/customers/${id}`);
}

export function updateCustomer(id: number, payload: CustomerUpdatePayload) {
  return request<Customer>(`/customers/${id}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export function createCustomer(payload: {
  phoneNormalized: string;
  phoneOriginal?: string;
  name?: string;
  personName?: string;
  addressClean?: string;
  neighborhood?: string;
  city?: string;
  status?: string;
}) {
  return request<Customer>("/customers", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function createOrder(payload: {
  customerId: number;
  product?: string;
  productId?: number;
  quantity?: number;
  totalAmount?: number;
  paymentMethod?: string;
  items?: Array<{
    productId?: number;
    product?: string;
    quantity?: number;
    unitPrice?: number;
  }>;
}) {
  return request<Order>("/orders", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function cancelOrder(id: number) {
  return request<Order>(`/orders/${id}/cancel`, { method: "POST" });
}

export function listOrders(params?: { page?: number; limit?: number; status?: string }) {
  const query = new URLSearchParams();
  query.set("page", String(params?.page || 1));
  query.set("limit", String(params?.limit || 30));
  if (params?.status) query.set("status", params.status);
  return request<OrderListResponse>(`/orders?${query.toString()}`);
}

export function listDeliveries(params?: { status?: string; page?: number }) {
  const query = new URLSearchParams();
  query.set("page", String(params?.page || 1));
  query.set("limit", "50");
  if (params?.status) query.set("status", params.status);
  return request<DeliveryListResponse>(`/deliveries?${query.toString()}`);
}

export function updateDelivery(id: number, payload: { status?: string; driver?: string; notes?: string }) {
  return request(`/deliveries/${id}`, { method: "PATCH", body: JSON.stringify(payload) });
}

export function listProducts(params?: {
  search?: string;
  category?: string;
  active?: boolean;
  lowStock?: boolean;
}) {
  const query = new URLSearchParams();
  if (params?.search) query.set("search", params.search);
  if (params?.category) query.set("category", params.category);
  if (params?.active === true) query.set("active", "true");
  if (params?.active === false) query.set("active", "false");
  if (params?.lowStock) query.set("lowStock", "true");
  const suffix = query.toString() ? `?${query.toString()}` : "";
  return request<ProductListResponse>(`/products${suffix}`);
}

export function getProduct(id: number) {
  return request<Product>(`/products/${id}`);
}

export function createProduct(payload: Record<string, unknown>) {
  return request<Product>("/products", { method: "POST", body: JSON.stringify(payload) });
}

export function deleteProduct(id: number) {
  return request<{ ok: boolean; deleted?: boolean; inactivated?: boolean; product?: Product }>(
    `/products/${id}`,
    { method: "DELETE" }
  );
}

export function listProductStockMovements(productId: number, page = 1) {
  return request<{ items: StockMovement[]; total: number; page: number; limit: number }>(
    `/products/${productId}/stock-movements?page=${page}&limit=30`
  );
}

export function registerStockEntry(
  productId: number,
  payload: { quantity: number; reason?: string; notes?: string; unitCost?: number }
) {
  return request(`/products/${productId}/stock/entry`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function registerStockExit(
  productId: number,
  payload: { quantity: number; reason?: string; notes?: string }
) {
  return request(`/products/${productId}/stock/exit`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function adjustProductStock(
  productId: number,
  payload: { newStock: number; reason?: string; notes?: string }
) {
  return request(`/products/${productId}/stock/adjust`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function updateProduct(id: number, payload: Record<string, unknown>) {
  return request(`/products/${id}`, { method: "PATCH", body: JSON.stringify(payload) });
}

export function listMessages(params?: { customerId?: number; page?: number }) {
  const query = new URLSearchParams();
  query.set("page", String(params?.page || 1));
  if (params?.customerId) query.set("customerId", String(params.customerId));
  return request<MessageListResponse>(`/messages?${query.toString()}`);
}

export function createMessage(payload: {
  customerId: number;
  body: string;
  channel?: string;
  type?: string;
  status?: string;
}) {
  return request("/messages", { method: "POST", body: JSON.stringify(payload) });
}

export function importCsv(payload: { csv: string; dryRun?: boolean; originDefault?: string }) {
  return request<{ ok: boolean; report: ImportReport }>("/import/csv", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function getSettings() {
  return request<{ settings: Record<string, string> }>("/settings");
}

export function saveSettings(settings: Record<string, string>) {
  return request("/settings", { method: "PATCH", body: JSON.stringify({ settings }) });
}

export function getIntegrationStatus() {
  return request<IntegrationStatus>("/integrations/status");
}

export function saveMchatIntegration(payload: { webhook: string; token: string }) {
  return request("/integrations/mchat", { method: "POST", body: JSON.stringify(payload) });
}

export function getHealth() {
  return request<{ ok: boolean; service: string }>("/health");
}

export function getCampaigns() {
  return request<{ items: CampaignSummary[] }>("/campaigns");
}

export function createCampaign(payload: { name: string; scheduledDate: string; sendTime: string }) {
  return request<{ id: number; name: string; scheduledDate: string; sendTime: string }>("/campaigns", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function updateCampaign(oldName: string, name: string) {
  return request<{ ok: boolean; name: string }>(`/campaigns/${encodeURIComponent(oldName)}`, {
    method: "PATCH",
    body: JSON.stringify({ name }),
  });
}

export function deleteCampaign(name: string) {
  return request<{ ok: boolean; cleared: number }>(`/campaigns/${encodeURIComponent(name)}`, {
    method: "DELETE",
  });
}

export function listCampaignCustomers(params: {
  campaign: string;
  dispatched?: boolean;
  page?: number;
  limit?: number;
  search?: string;
}) {
  const query = new URLSearchParams();
  if (params.dispatched === true) query.set("dispatched", "true");
  if (params.dispatched === false) query.set("dispatched", "false");
  if (params.search) query.set("search", params.search);
  query.set("page", String(params.page || 1));
  query.set("limit", String(params.limit || 50));
  return request<CampaignCustomerListResponse>(
    `/campaigns/${encodeURIComponent(params.campaign)}/customers?${query.toString()}`
  );
}

export async function listAllCampaignCustomerIds(params: {
  campaign: string;
  dispatched?: boolean;
  search?: string;
}) {
  const ids: number[] = [];
  let page = 1;
  let total = 0;

  do {
    const result = await listCampaignCustomers({ ...params, page, limit: 200 });
    ids.push(...result.items.map((item) => item.id));
    total = result.total;
    page += 1;
  } while (ids.length < total);

  return ids;
}

export function listCampaignProspects(params: {
  campaign: string;
  status?: string;
  page?: number;
  limit?: number;
  search?: string;
}) {
  const query = new URLSearchParams();
  if (params.status) query.set("status", params.status);
  if (params.search) query.set("search", params.search);
  query.set("page", String(params.page || 1));
  query.set("limit", String(params.limit || 50));
  return request<CampaignCustomerListResponse>(
    `/campaigns/${encodeURIComponent(params.campaign)}/prospects?${query.toString()}`
  );
}

export function assignCustomersToCampaign(campaign: string, customerIds: number[]) {
  return request<{ ok: boolean; campaign: string; updated: number }>(
    `/campaigns/${encodeURIComponent(campaign)}/assign`,
    { method: "POST", body: JSON.stringify({ customerIds }) }
  );
}

export function removeCustomersFromCampaign(campaign: string, customerIds: number[]) {
  return request<{ ok: boolean; campaign: string; updated: number }>(
    `/campaigns/${encodeURIComponent(campaign)}/unassign`,
    { method: "POST", body: JSON.stringify({ customerIds }) }
  );
}

export function markCampaignDispatched(campaign: string, customerIds?: number[]) {
  return request<{ ok: boolean; campaign: string; updated: number }>("/campaigns/dispatch", {
    method: "POST",
    body: JSON.stringify({ campaign, customerIds }),
  });
}

export async function downloadCampaignExport(
  campaign: string,
  options?: { customerIds?: number[]; pendingOnly?: boolean }
) {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (authToken) headers.Authorization = `Bearer ${authToken}`;

  const response = await fetch(`${API_URL}/campaigns/export`, {
    method: "POST",
    headers,
    body: JSON.stringify({
      campaign,
      customerIds: options?.customerIds,
      pendingOnly: options?.pendingOnly ?? true,
    }),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: response.statusText }));
    throw new Error(error.error || "Erro ao exportar CSV");
  }

  const blob = await response.blob();
  const safeName = campaign.replace(/[^\w\-]+/g, "_");
  const filename = `mchat_${safeName}_export.csv`;

  if (Platform.OS === "web") {
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = filename;
    anchor.click();
    URL.revokeObjectURL(url);
  }
}
