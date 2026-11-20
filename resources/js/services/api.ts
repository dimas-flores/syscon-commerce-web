import type { CostResult } from '../components/backoffice/PriceImport';
import type { CostRow } from '../lib/priceImport';
import type {
  Quote,
  ServiceOrder,
  Warranty,
  AdminOrder,
  AdminProduct,
  AdminOrderList,
  AdminPage,
  DestinationStock,
  StockDestination,
  StockMovement,
  AdminPayment,
  AuditEntry,
  InternalUse,
  IssuedPassword,
  NewAdmin,
  Purchase,
  StaffAccount,
  Billing,
  Delivery,
  DeliveryOptions,
  Invoice,
  InvoiceCustomer,
  InvoiceSeries,
  Order,
  OrderInvoice,
  OrderNotification,
  Payment,
  Product,
  RucInfo,
  StoreSale,
  CashSession,
  CustomerMatch,
  SaleRow,
  SalesSummary,
  Profile,
  Supplier,
  CategoryMargin,
  PriceReference,
  PriceSource,
  PriceSuggestion,
  Complaint,
  ComplaintInput,
  SupplierHistory,
  SignUp,
  SupplierJob,
  User,
} from '../types';
import type { PriceRange } from '../components/backoffice/PriceRanges';
import { inventoryListError } from '../lib/inventory';
import type { ExitRow, ExitTotals } from '../components/backoffice/ExitControl';

type Envelope<T> = { success: boolean; message?: string; data: T };
export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
  }
}

/** Window event fired when the server reports that the session closed for inactivity. */
export const SESSION_EXPIRED = 'syscon:session-expired';

/** Reads a fresh security token from the app page, for a tab whose session token changed. */
async function renewCsrf(): Promise<boolean> {
  const html = await fetch('/', { credentials: 'same-origin' })
    .then((page) => page.text())
    .catch(() => '');
  const token = new DOMParser()
    .parseFromString(html, 'text/html')
    .querySelector<HTMLMetaElement>('meta[name="csrf-token"]')?.content;
  const meta = document.querySelector<HTMLMetaElement>('meta[name="csrf-token"]');
  if (!token || !meta) return false;
  meta.content = token;
  return true;
}

async function request<T>(path: string, options: RequestInit = {}, retried = false): Promise<T> {
  const csrf = document.querySelector<HTMLMetaElement>('meta[name="csrf-token"]')?.content ?? '';
  let response: Response;
  try {
    response = await fetch(`/web-api${path}`, {
      credentials: 'same-origin',
      ...options,
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        'X-CSRF-TOKEN': csrf,
        ...options.headers,
      },
    });
  } catch {
    throw new ApiError('No se pudo conectar. Comprueba tu conexión e inténtalo de nuevo.', 0);
  }
  // 419: the token is stale and the server did nothing, so it is safe to send it again once.
  if (response.status === 419 && !retried && (await renewCsrf()))
    return request<T>(path, options, true);
  const result = (await response.json().catch(() => null)) as Envelope<T> | null;
  // The server closed the session for inactivity; IdleSession sends the visitor to sign in.
  if (response.headers.get('X-Session-Expired')) window.dispatchEvent(new Event(SESSION_EXPIRED));
  const nextCsrf = response.headers.get('X-CSRF-TOKEN');
  const csrfMeta = document.querySelector<HTMLMetaElement>('meta[name="csrf-token"]');
  if (nextCsrf && csrfMeta) csrfMeta.content = nextCsrf;
  if (!response.ok || !result?.success) {
    // BFF validation answers `errors`; the platform's 422 envelope carries them in `data`.
    const data = result?.data as unknown;
    const validation =
      (result as (Envelope<T> & { errors?: Record<string, string[]> }) | null)?.errors ??
      (response.status === 422 && data && typeof data === 'object' && !Array.isArray(data)
        ? (data as Record<string, string[]>)
        : undefined);
    throw new ApiError(
      validation
        ? Object.values(validation).flat().join(' ')
        : (result?.message ?? 'Ocurrió un error inesperado.'),
      response.status,
    );
  }
  return result.data;
}
const json = (body: unknown) => JSON.stringify(body);
/** Query string without empty filters. */
const query = (filters: Record<string, string | number | undefined>) => {
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([key, value]) => {
    if (value !== undefined && value !== '') params.set(key, String(value));
  });
  const text = params.toString();
  return text ? `?${text}` : '';
};
export type OrderFilters = {
  status?: string;
  q?: string;
  from?: string;
  to?: string;
  page?: number;
};
export type PaymentFilters = { status?: string; q?: string; page?: number };
let productsCache: { at: number; data: Product[] } | null = null;
export const api = {
  // The catalog is the same for everyone and the cart, checkout and listings all read it: a short
  // in-memory cache avoids waiting for it again on every page change.
  products: async () => {
    if (productsCache && Date.now() - productsCache.at < 30_000) return productsCache.data;
    const data = (await request<Product[]>('/catalog/products')).filter(
      (product) => product.category !== 'Pruebas locales',
    );
    productsCache = { at: Date.now(), data };
    return data;
  },
  adminProducts: () => request<AdminProduct[]>('/admin/products'),
  categories: async () =>
    (await request<string[]>('/catalog/categories')).filter(
      (category) => category !== 'Pruebas locales',
    ),
  brands: () => request<string[]>('/catalog/brands'),
  product: (id: string) => request<Product>(`/product/${encodeURIComponent(id)}`),
  register: (profile: SignUp) =>
    request<string>('/register', { method: 'POST', body: json(profile) }),
  googleLogin: (credential: string) =>
    request<{ created: boolean }>('/login/google', { method: 'POST', body: json({ credential }) }),
  /** Sends the "No soy un robot" token; the session then allows a few sign-in tries. */
  captcha: (token: string) => request<null>('/captcha', { method: 'POST', body: json({ token }) }),
  /** Purchase without registering: the server creates the account and opens the session. */
  guest: (profile: {
    email: string;
    firstName: string;
    lastName: string;
    phone: string;
    termsAccepted: boolean;
  }) => request<unknown>('/guest', { method: 'POST', body: json(profile) }),
  /** `login` is the account e-mail or its mobile number. */
  login: (login: string, password: string) =>
    request<unknown>('/login', { method: 'POST', body: json({ login, password }) }),
  logout: () => request<null>('/logout', { method: 'POST' }),
  /** Tells the server the visitor is still active on an open page. */
  pingSession: () => request<null>('/session/ping', { method: 'POST' }),
  me: () => request<User>('/me'),
  changePassword: (passwords: {
    currentPassword: string;
    newPassword: string;
    newPassword_confirmation: string;
  }) => request<null>('/password', { method: 'POST', body: json(passwords) }),
  /** Asks for the reset link; the answer is the same whether or not the e-mail has an account. */
  forgotPassword: (email: string) =>
    request<null>('/password/forgot', { method: 'POST', body: json({ email }) }),
  resetPassword: (payload: {
    email: string;
    token: string;
    newPassword: string;
    newPassword_confirmation: string;
  }) => request<null>('/password/reset', { method: 'POST', body: json(payload) }),
  orders: () => request<Order[]>('/orders'),
  order: (id: string) => request<Order>(`/orders/${encodeURIComponent(id)}`),
  /** Documents of the customer's order that SUNAT accepted (drafts are never listed). */
  lookupRuc: (ruc: string) => request<RucInfo>(`/lookup/ruc/${encodeURIComponent(ruc)}`),
  orderInvoices: (id: string) =>
    request<OrderInvoice[]>(`/orders/${encodeURIComponent(id)}/invoices`),
  profile: () => request<Profile>('/profile'),
  updateProfile: (profile: Omit<Profile, 'email'>) =>
    request<Profile>('/profile', { method: 'PATCH', body: json(profile) }),
  inventorySummary: (page: number) =>
    request<AdminPage<ExitRow> & { totals?: ExitTotals }>(
      `/admin/inventory/summary?page=${page}&perPage=20`,
    ),
  cancelOrder: (id: string) =>
    request<Order>(`/orders/${encodeURIComponent(id)}/cancel`, { method: 'POST' }),
  deliveryOptions: () => request<DeliveryOptions>('/delivery-options'),
  /** Retrying with the same idempotencyKey returns the order already created. */
  createOrder: (order: {
    items: { productId: string; quantity: number }[];
    billing: Billing;
    delivery: Delivery;
    idempotencyKey: string;
  }) => request<Order>('/orders', { method: 'POST', body: json(order) }),
  /** MANUAL returns the order's existing request; a gateway reuses its pending attempt or opens a new one. */
  createPayment: (
    orderId: string,
    provider: 'MANUAL' | 'YAPE' | 'SANDBOX' | 'MERCADOPAGO' = 'MANUAL',
    operation?: string,
  ) =>
    request<Payment>('/payments', {
      method: 'POST',
      body: json(operation ? { orderId, provider, operation } : { orderId, provider }),
    }),
  paymentMethods: () =>
    request<{
      manual: boolean;
      gateways: string[];
      reservationHours?: number;
      /** Yape directo de la tienda; null cuando no está configurado. */
      yape?: { phone: string; holder: string } | null;
    }>('/payment-methods'),
  payment: (id: string) => request<Payment>(`/payments/${encodeURIComponent(id)}`),
  saveProduct: (product: Omit<Product, 'id'>) =>
    request<Product>('/admin/products', { method: 'POST', body: json(product) }),
  adminOrders: (filters: OrderFilters) => request<AdminOrderList>(`/admin/orders${query(filters)}`),
  adminOrder: (id: string) => request<AdminOrder>(`/admin/orders/${encodeURIComponent(id)}`),
  adminPayments: (filters: PaymentFilters) =>
    request<AdminPage<AdminPayment>>(`/admin/payments${query(filters)}`),
  warranties: (page: number, q: string) =>
    request<AdminPage<Warranty>>(`/admin/warranties?page=${page}&q=${encodeURIComponent(q)}`),
  createWarranty: (values: Record<string, string>) =>
    request('/admin/warranties', { method: 'POST', body: JSON.stringify(values) }),
  services: (page: number, q: string) =>
    request<AdminPage<ServiceOrder>>(`/admin/services?page=${page}&q=${encodeURIComponent(q)}`),
  createService: (values: Record<string, string>) =>
    request('/admin/services', { method: 'POST', body: JSON.stringify(values) }),
  serviceStatus: (id: string, status: string) =>
    request(`/admin/services/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),
  quotes: (page: number) => request<AdminPage<Quote>>(`/admin/quotes?page=${page}`),
  quote: (id: string) => request<Quote>(`/admin/quotes/${encodeURIComponent(id)}`),
  createQuote: (quote: {
    customerName: string;
    customerDocument: string;
    customerPhone: string;
    validDays: number;
    items: { productId: string; quantity: number }[];
  }) => request<Quote>('/admin/quotes', { method: 'POST', body: JSON.stringify(quote) }),
  createSale: (sale: {
    items: { productId: string; quantity: number }[];
    customerId: string | null;
    billing: Billing;
    payment: { method: string; reference: string | null };
    idempotencyKey: string;
  }) => request<StoreSale>('/admin/sales', { method: 'POST', body: json(sale) }),
  cashCurrent: () => request<CashSession | null>('/admin/cash/current'),
  openCash: (openingAmount: string) =>
    request<CashSession>('/admin/cash/open', { method: 'POST', body: json({ openingAmount }) }),
  cashMovement: (movement: { type: 'IN' | 'OUT'; amount: string; reason: string }) =>
    request<CashSession>('/admin/cash/movements', { method: 'POST', body: json(movement) }),
  closeCash: (countedCash: string, notes: string) =>
    request<CashSession>('/admin/cash/close', {
      method: 'POST',
      body: json({ countedCash, notes: notes || null }),
    }),
  cashSessions: (page: number) =>
    request<AdminPage<CashSession>>(`/admin/cash/sessions${query({ page })}`),
  searchCustomers: (q: string) => request<CustomerMatch[]>(`/admin/customers${query({ q })}`),
  salesSummary: (period: { from: string; to: string }) =>
    request<SalesSummary>(`/admin/reports/summary${query(period)}`),
  sales: (filters: { from: string; to: string; page: number; mismatched?: string }) =>
    request<AdminPage<SaleRow>>(`/admin/reports/sales${query(filters)}`),
  /** CSV with every sale of the period, downloaded by the browser. */
  salesCsvUrl: (filters: { from: string; to: string; mismatched?: string }) =>
    `/web-api/admin/reports/sales${query({ ...filters, format: 'csv' })}`,
  resendNotification: (id: string) =>
    request<OrderNotification>(`/admin/notifications/${encodeURIComponent(id)}/resend`, {
      method: 'POST',
    }),
  setOrderStatus: (id: string, status: string) =>
    request<Order>(`/admin/orders/${encodeURIComponent(id)}/status`, {
      method: 'PATCH',
      body: json({ status }),
    }),
  confirmPayment: (id: string, reference: string) =>
    request<Payment>(`/admin/payments/${encodeURIComponent(id)}/confirm`, {
      method: 'POST',
      body: json({ reference }),
    }),
  sendContact: (message: {
    name: string;
    email?: string;
    phone?: string;
    subject: string;
    orderReference?: string;
    message: string;
  }) => request<{ id: string }>('/contact', { method: 'POST', body: json(message) }),
  submitComplaint: (sheet: ComplaintInput) =>
    request<Complaint>('/complaints', { method: 'POST', body: json(sheet) }),
  complaints: (status?: Complaint['status']) =>
    request<Complaint[]>(`/admin/complaints${query({ status })}`),
  respondComplaint: (id: string, response: string) =>
    request<Complaint>(`/admin/complaints/${encodeURIComponent(id)}/respond`, {
      method: 'POST',
      body: json({ response }),
    }),
  priceSuggestions: () => request<PriceSuggestion[]>('/admin/pricing/suggestions'),
  approvePrice: (productId: string, price: string) =>
    request<{ productId: string; price: string }>(`/admin/pricing/products/${productId}/approve`, {
      method: 'POST',
      body: json({ price }),
    }),
  dismissPrice: (productId: string) =>
    request<null>(`/admin/pricing/products/${productId}/dismiss`, { method: 'POST' }),
  priceSources: () => request<PriceSource[]>('/admin/pricing/sources'),
  savePriceSource: (source: { name: string; website: string; active?: boolean }, id?: string) =>
    request<PriceSource>(id ? `/admin/pricing/sources/${id}` : '/admin/pricing/sources', {
      method: id ? 'PATCH' : 'POST',
      body: json(source),
    }),
  priceReferences: () => request<PriceReference[]>('/admin/pricing/references'),
  savePriceReference: (reference: {
    productId: string;
    sourceId: string;
    url: string;
    price?: string;
  }) =>
    request<PriceReference>('/admin/pricing/references', {
      method: 'POST',
      body: json(reference),
    }),
  manualReferencePrice: (id: string, price: string) =>
    request<PriceReference>(`/admin/pricing/references/${id}/price`, {
      method: 'POST',
      body: json({ price }),
    }),
  refreshReference: (id: string) =>
    request<PriceReference>(`/admin/pricing/references/${id}/refresh`, { method: 'POST' }),
  deleteReference: (id: string) =>
    request<null>(`/admin/pricing/references/${id}`, { method: 'DELETE' }),
  importCosts: (rows: CostRow[], apply: boolean) =>
    request<CostResult>('/admin/pricing/import', {
      method: 'POST',
      body: JSON.stringify({ rows, apply }),
    }),
  priceRanges: () => request<PriceRange[]>('/admin/pricing/ranges'),
  savePriceRanges: (ranges: PriceRange[]) =>
    request<PriceRange[]>('/admin/pricing/ranges', {
      method: 'PUT',
      body: JSON.stringify({ ranges }),
    }),
  categoryMargins: () => request<CategoryMargin[]>('/admin/pricing/margins'),
  saveCategoryMargin: (categoryId: string, margin: string | null) =>
    request<CategoryMargin>(`/admin/pricing/margins/${categoryId}`, {
      method: 'PUT',
      body: json({ margin }),
    }),
  suppliers: () => request<Supplier[]>('/admin/suppliers'),
  createSupplier: (supplier: { name: string; feedUrl: string; minIntervalMinutes: number }) =>
    request<Supplier>('/admin/suppliers', { method: 'POST', body: json(supplier) }),
  runSupplier: (id: string) =>
    request<SupplierJob>(`/admin/suppliers/${encodeURIComponent(id)}/run`, { method: 'POST' }),
  supplierJobs: () => request<SupplierJob[]>('/admin/supplier-jobs'),
  supplierHistory: (jobId: string) =>
    request<SupplierHistory[]>(`/admin/supplier-jobs/${encodeURIComponent(jobId)}/history`),
  users: (filters: { role?: string; status?: string; q?: string; page?: number }) =>
    request<AdminPage<StaffAccount>>(`/admin/users${query(filters)}`),
  createAdmin: (admin: NewAdmin) =>
    request<IssuedPassword>('/admin/users', { method: 'POST', body: json(admin) }),
  validateUser: (id: string) =>
    request<StaffAccount>(`/admin/users/${encodeURIComponent(id)}/validate`, { method: 'POST' }),
  suspendUser: (id: string) =>
    request<StaffAccount>(`/admin/users/${encodeURIComponent(id)}/suspend`, { method: 'POST' }),
  reactivateUser: (id: string) =>
    request<StaffAccount>(`/admin/users/${encodeURIComponent(id)}/reactivate`, { method: 'POST' }),
  changeUserRole: (id: string, role: 'ADMIN' | 'CUSTOMER') =>
    request<StaffAccount>(`/admin/users/${encodeURIComponent(id)}/role`, {
      method: 'POST',
      body: json({ role }),
    }),
  /** `null` goes back to the standard admin permissions. */
  setUserPermissions: (id: string, permissions: string[] | null) =>
    request<StaffAccount>(`/admin/users/${encodeURIComponent(id)}/permissions`, {
      method: 'PUT',
      body: json(permissions === null ? { default: true } : { permissions }),
    }),
  resetUserPassword: (id: string) =>
    request<IssuedPassword>(`/admin/users/${encodeURIComponent(id)}/reset-password`, {
      method: 'POST',
    }),
  audit: (filters: { userId?: string; role?: string; from?: string; to?: string; page?: number }) =>
    request<AdminPage<AuditEntry>>(`/admin/audit${query(filters)}`),
  purchases: (page: number) => request<AdminPage<Purchase>>(`/admin/purchases${query({ page })}`),
  createPurchase: (purchase: {
    supplierName: string;
    documentRef: string | null;
    notes: string | null;
    items: { productId: string; quantity: number; unitCost: string; officeQuantity: number }[];
  }) => request<Purchase>('/admin/purchases', { method: 'POST', body: json(purchase) }),
  internalUses: (page: number) =>
    request<AdminPage<InternalUse>>(`/admin/internal-uses${query({ page })}`),
  createInternalUse: (use: { productId: string; quantity: number; reason: string }) =>
    request<InternalUse>('/admin/internal-uses', { method: 'POST', body: json(use) }),
  destinationStock: (filters: { q?: string; page?: number }) =>
    request<AdminPage<DestinationStock>>(`/admin/inventory/stock${query(filters)}`).catch(
      (error: unknown) => {
        throw inventoryListError(error);
      },
    ),
  transferStock: (transfer: {
    productId: string;
    from: StockDestination;
    to: StockDestination;
    quantity: number;
    reason: string;
  }) =>
    request<{ stock: DestinationStock; movement: StockMovement }>('/admin/inventory/transfers', {
      method: 'POST',
      body: json(transfer),
    }),
  stockMovements: (filters: {
    productId?: string;
    destination?: StockDestination;
    page?: number;
  }) =>
    request<AdminPage<StockMovement>>(`/admin/inventory/movements${query(filters)}`).catch(
      (error: unknown) => {
        throw inventoryListError(error);
      },
    ),
  /** The platform assigns series and number; asking again for the order's document returns it. */
  createInvoice: (
    invoice: InvoiceCustomer & {
      orderId: string;
      type: string;
      series: string | null;
      referencedSerialNumber: string | null;
      /** Notes: reason (catalog 09/10), explanation and, depending on it, items or amount. */
      noteCode?: string;
      noteReason?: string;
      amount?: string;
      items?: { productId: string; quantity: number }[];
    },
  ) => request<Invoice>('/admin/invoices', { method: 'POST', body: json(invoice) }),
  invoice: (id: string) => request<Invoice>(`/admin/invoices/${encodeURIComponent(id)}`),
  /** Draft only: fixes the customer before the document is sent. */
  updateInvoice: (id: string, customer: InvoiceCustomer) =>
    request<Invoice>(`/admin/invoices/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: json(customer),
    }),
  invoiceSeries: () => request<InvoiceSeries[]>('/admin/invoice-series'),
  createInvoiceSeries: (series: { type: string; series: string; startAfter: number }) =>
    request<InvoiceSeries>('/admin/invoice-series', { method: 'POST', body: json(series) }),
  setInvoiceSeriesActive: (id: number, active: boolean) =>
    request<InvoiceSeries>(`/admin/invoice-series/${id}`, {
      method: 'PATCH',
      body: json({ active }),
    }),
  voidInvoice: (id: string, reason: string) =>
    request<Invoice>(`/admin/invoices/${encodeURIComponent(id)}/void`, {
      method: 'POST',
      body: json({ reason }),
    }),
  checkInvoiceVoid: (id: string) =>
    request<Invoice>(`/admin/invoices/${encodeURIComponent(id)}/void/check`, { method: 'POST' }),
  reconcileInvoice: (id: string) =>
    request<Invoice>(`/admin/invoices/${encodeURIComponent(id)}/reconcile`, { method: 'POST' }),
  submitInvoice: (id: string) =>
    request<Invoice>(`/admin/invoices/${encodeURIComponent(id)}/submit`, { method: 'POST' }),
};
