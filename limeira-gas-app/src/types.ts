export type AuthUser = {

  id: number;

  name: string;

  email: string;

  role: "admin" | "gerente" | "atendente" | "entregador" | string;

};



export type Customer = {

  id: number;

  name: string | null;

  personName: string | null;

  phoneNormalized: string;

  phoneOriginal: string | null;

  sources?: string | null;

  origin?: string | null;

  priority?: string;

  mchatTag?: string | null;

  status: string;

  score: number;

  addressClean: string | null;

  neighborhood: string | null;

  city: string | null;

  notes?: string | null;

  campaignScheduled?: string | null;

  campaignDispatched?: boolean;

  campaignDispatchedAt?: string | null;

  allowsMessages: boolean;

  optOut: boolean;

  hasDelivery: boolean;

  readyWhatsapp?: boolean;

  lastOrderDate?: string | null;

  nextContactDate?: string | null;

  topProduct?: string | null;

  orders?: Order[];

};



export type OrderItem = {
  id: number;
  orderId?: number;
  productId?: number | null;
  productName: string;
  quantity: number;
  unitPrice: number;
  subtotal: number;
};

export type Order = {

  id: number;

  customerId?: number;

  product: string;

  quantity: number;

  totalAmount: number | null;

  status: string;

  orderDate: string;

  paymentMethod?: string | null;

  items?: OrderItem[];

  customer?: Pick<Customer, "id" | "name" | "personName" | "phoneNormalized">;

  delivery?: Delivery | null;

};



export type Delivery = {

  id: number;

  orderId: number;

  status: string;

  driver?: string | null;

  notes?: string | null;

  order?: Order & { customer?: Customer };

};



export type Product = {
  id: number;
  name: string;
  description?: string | null;
  category: string;
  sku?: string | null;
  unit: string;
  salePrice: number;
  cost: number;
  stock: number;
  minStock: number;
  active: boolean;
  notes?: string | null;
};

export type StockMovement = {
  id: number;
  productId: number;
  movementType: string;
  quantity: number;
  previousStock: number;
  newStock: number;
  unitCost?: number | null;
  reason?: string | null;
  referenceType?: string | null;
  referenceId?: number | null;
  userId?: number | null;
  notes?: string | null;
  createdAt: string;
  user?: { id: number; name: string } | null;
  product?: Pick<Product, "id" | "name" | "unit">;
};



export type Message = {

  id: number;

  customerId: number;

  channel: string;

  type: string;

  body: string;

  status: string;

  sentAt?: string | null;

  createdAt: string;

  customer?: Pick<Customer, "id" | "name" | "personName" | "phoneNormalized">;

};



export type Stats = {

  total: number;

  withAddress: number;

  optOut: number;

  confirmed: number;

  probable?: number;

  notClassified?: number;

  ordersTotal?: number;

  pendingDeliveries?: number;

  ordersToday?: number;

  revenueToday?: number;

  lowStock?: number;

};



export type ReportSummary = {

  total: number;

  confirmed: number;

  probable: number;

  notClassified: number;

  optOut: number;

  recompraToday: number;

  ordersToday: number;

  revenueToday: number;

  revenueMonth: number;

  lowStock: number;

  pendingDeliveries: number;

  topProducts?: Array<{ name: string; quantity: number; revenue: number }>;

};



export type ImportReport = {

  read: number;

  imported: number;

  updated: number;

  duplicates: number;

  invalidPhones: number;

  noPhone: number;

  noName: number;

};



export type IntegrationStatus = {

  mchat: { connected: boolean; webhook: string; tokenConfigured: boolean };

  logs: Array<{ id: number; provider: string; status: string; message?: string | null; createdAt: string }>;

};



export type PaginatedResponse<T> = {

  items: T[];

  total: number;

  page: number;

  limit: number;

};



export type CustomerListResponse = PaginatedResponse<Customer>;

export type OrderListResponse = PaginatedResponse<Order>;

export type DeliveryListResponse = PaginatedResponse<Delivery>;

export type ProductListResponse = { items: Product[] };

export type MessageListResponse = PaginatedResponse<Message>;



export type CustomerUpdatePayload = {

  name?: string | null;

  personName?: string | null;

  addressClean?: string | null;

  neighborhood?: string | null;

  city?: string | null;

  status?: string;

  priority?: string;

  allowsMessages?: boolean;

  optOut?: boolean;

  notes?: string | null;

  campaignScheduled?: string | null;

  campaignDispatched?: boolean;

};



export type CampaignSummary = {

  name: string;

  scheduledDate?: string | null;

  sendTime?: string | null;

  total: number;

  dispatched: number;

  pending: number;

};



export type CampaignCustomer = {

  id: number;

  name: string | null;

  personName: string | null;

  phoneNormalized: string;

  campaignScheduled?: string | null;

  campaignDispatched: boolean;

  campaignDispatchedAt?: string | null;

  mchatTag?: string | null;

  notes?: string | null;

  status?: string;

  score?: number;

  addressClean?: string | null;

  inCampaign?: boolean;

};



export type CampaignCustomerListResponse = PaginatedResponse<CampaignCustomer>;


