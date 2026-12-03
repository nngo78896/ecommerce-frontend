/**
 * @file frontend/admin_page/types/admin.ts
 * @description Định nghĩa toàn bộ kiểu dữ liệu TypeScript cho Hệ thống Quản trị Admin GPA Tools.
 */

export type AdminRoleId =
  | 'super_admin'
  | 'store_owner'
  | 'accountant'
  | 'store_manager'
  | 'sales_staff'
  | 'content_seo';

export type PermissionAction =
  | 'view'
  | 'create'
  | 'edit'
  | 'delete'
  | 'export'
  | 'approve';

export type AdminModuleId =
  | 'dashboard'
  | 'products'
  | 'categories'
  | 'brands'
  | 'orders'
  | 'customers'
  | 'inventory'
  | 'promotions'
  | 'content'
  | 'seo'
  | 'finance'
  | 'analytics'
  | 'reports'
  | 'employees'
  | 'activity_logs'
  | 'settings';

export type RolePermissionMatrix = Record<AdminModuleId, PermissionAction[]>;

export interface AdminEmployee {
  id: string;
  name: string;
  email: string;
  phone: string;
  roleId: AdminRoleId;
  customPermissions?: Partial<RolePermissionMatrix>;
  isActive: boolean;
  lastLoginAt?: string;
  createdAt: string;
}

export interface SeoFields {
  seoTitle: string;
  metaDescription: string;
  slug: string;
  canonicalUrl: string;
  metaRobots: 'index,follow' | 'noindex,follow' | 'noindex,nofollow';
  focusKeywords: string[];
  ogTitle: string;
  ogDescription: string;
  ogImage: string;
  imageAlt: string;
  schemaType: 'Product' | 'CollectionPage' | 'WebPage' | 'Article' | 'Organization';
}

export interface AdminProductVariant {
  id: string;
  label: string;
  sku: string;
  model?: string;
  colorName?: string;
  colorHex?: string;
  size?: string;
  powerSpec?: string;
  version?: string;
  costPrice: number | null;
  price: number;
  originalPrice?: number;
  stockQuantity: number;
  inStock: boolean;
}

export interface AdminProduct {
  id: string;
  slug: string;
  sku: string;
  barcode: string;
  name: string;
  brand: string;
  categoryId: string;
  subCategory: string;
  powerSource: 'pin' | 'dien' | 'khinen' | 'thucong';
  costPrice: number | null;
  price: number;
  originalPrice?: number;
  promoPrice?: number;
  discountPercent?: number;
  stockQuantity: number;
  minStockThreshold: number;
  isPublished: boolean;
  imageUrl?: string;
  galleryImages: string[];
  videoUrl?: string;
  shortSummary: string;
  description: string;
  specs: { label: string; value: string }[];
  origin: string;
  warrantyMonths: number;
  weightKg: number;
  dimensionsCm: string;
  relatedProductIds: string[];
  suggestedProductIds: string[];
  salesCount: number;
  rating: number;
  reviewCount: number;
  variants: AdminProductVariant[];
  seo: SeoFields;
  createdAt: string;
  updatedAt: string;
  isDemoData?: boolean;
}

export interface AdminCategory {
  id: string;
  name: string;
  slug: string;
  parentId: string | null;
  level: number;
  sortOrder: number;
  imageUrl?: string;
  description: string;
  attributeFilters: string[];
  isVisible: boolean;
  seo: SeoFields;
  updatedAt: string;
}

export interface AdminBrand {
  id: string;
  name: string;
  slug: string;
  manufacturer: string;
  origin: string;
  collections: string[];
  productGroups: string[];
  description: string;
  logoUrl?: string;
  isFeatured: boolean;
  sortOrder: number;
  seo: SeoFields;
  updatedAt: string;
}

export type OrderStatus =
  | 'new'
  | 'pending_confirm'
  | 'confirmed'
  | 'preparing'
  | 'shipping'
  | 'delivered'
  | 'completed'
  | 'cancelled'
  | 'return_requested'
  | 'refunded';

export type AdminPaymentMethod = 'cash' | 'bank_transfer' | 'cod' | 'gateway';
export type AdminPaymentStatus = 'unpaid' | 'paid' | 'partial' | 'refunded' | 'pending_reconcile';

export interface OrderItemLine {
  productId: string;
  productName: string;
  variantLabel: string;
  sku: string;
  quantity: number;
  unitPrice: number;
  unitCost: number | null;
  warrantyMonths: number;
}

export interface OrderHistoryEvent {
  id: string;
  at: string;
  actorName: string;
  fromStatus?: OrderStatus;
  toStatus: OrderStatus;
  note: string;
}

export interface AdminOrder {
  id: string;
  orderCode: string;
  createdAt: string;
  updatedAt: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  shippingAddress: string;
  items: OrderItemLine[];
  couponCode?: string;
  discountAmount: number;
  shippingFee: number;
  shippingCostByStore: number;
  subtotal: number;
  total: number;
  paymentMethod: AdminPaymentMethod;
  paymentStatus: AdminPaymentStatus;
  orderStatus: OrderStatus;
  deliveryStatus: string;
  internalNote: string;
  assignedEmployeeId?: string;
  refundAmount?: number;
  history: OrderHistoryEvent[];
  isDemoData: boolean;
}

export type CustomerGroup = 'retail' | 'loyal' | 'enterprise';

export interface CustomerCareLog {
  id: string;
  at: string;
  staffName: string;
  channel: 'phone' | 'zalo' | 'email' | 'store';
  summary: string;
}

export interface AdminCustomer {
  id: string;
  name: string;
  phone: string;
  email?: string;
  address: string;
  group: CustomerGroup;
  companyName?: string;
  taxCode?: string;
  totalOrders: number;
  totalSpent: number;
  avgOrderValue: number;
  loyaltyPoints: number;
  careLogs: CustomerCareLog[];
  internalNote: string;
  createdAt: string;
  lastOrderAt?: string;
  isDemoData: boolean;
}

export interface Supplier {
  id: string;
  name: string;
  contactName: string;
  phone: string;
  email?: string;
  address: string;
  note?: string;
}

export type InventoryMovementType = 'stock_in' | 'stock_out' | 'adjustment' | 'stocktake';

export interface InventorySlip {
  id: string;
  slipCode: string;
  type: InventoryMovementType;
  productId: string;
  productName: string;
  sku: string;
  quantityChange: number;
  previousStock: number;
  newStock: number;
  unitCost: number | null;
  supplierId?: string;
  supplierName?: string;
  reason: string;
  performedBy: string;
  performedAt: string;
  isDemoData: boolean;
}

export interface PromotionCoupon {
  id: string;
  code: string;
  name: string;
  discountType: 'percent' | 'fixed';
  discountValue: number;
  minOrderValue: number;
  usageLimit: number;
  usedCount: number;
  scope: 'all' | 'product' | 'category' | 'brand';
  targetIds: string[];
  startAt: string;
  endAt: string;
  isActive: boolean;
  isDemoData: boolean;
}

export interface PromotionCampaign {
  id: string;
  name: string;
  bannerTitle: string;
  bannerImageUrl?: string;
  scopeLabel: string;
  startAt: string;
  endAt: string;
  isActive: boolean;
  isDemoData: boolean;
}

export interface ProductReviewItem {
  id: string;
  productId: string;
  productName: string;
  customerName: string;
  rating: number;
  comment: string;
  status: 'pending' | 'approved' | 'hidden';
  createdAt: string;
  isDemoData: boolean;
}

export type ContentBlockType =
  | 'logo'
  | 'header'
  | 'footer'
  | 'menu'
  | 'category_menu'
  | 'hero_banner'
  | 'slider'
  | 'popup'
  | 'featured_products'
  | 'new_products'
  | 'bestseller_products'
  | 'promo_products'
  | 'page_about'
  | 'page_contact'
  | 'page_policy'
  | 'page_buying_guide'
  | 'page_warranty'
  | 'page_shipping'
  | 'page_payment';

export interface WebsiteContentBlock {
  id: string;
  type: ContentBlockType;
  title: string;
  position: string;
  sortOrder: number;
  isVisible: boolean;
  startAt?: string;
  endAt?: string;
  summary: string;
  bodyText: string;
  linkUrl?: string;
  imageUrl?: string;
  ctaLabel?: string;
  updatedAt: string;
  updatedBy: string;
}

export interface SeoRedirectRule {
  id: string;
  fromPath: string;
  toPath: string;
  statusCode: 301 | 302;
  isActive: boolean;
  createdAt: string;
}

export interface SeoGlobalConfig {
  siteName: string;
  titleTemplate: string;
  defaultDescription: string;
  robotsTxt: string;
  sitemapEnabled: boolean;
  gscConnected: boolean;
  gscPropertyUrl: string;
  lastSitemapGeneratedAt: string;
}

export interface FinanceExpenseEntry {
  id: string;
  date: string;
  category: 'ads' | 'operating' | 'shipping_support' | 'other';
  title: string;
  amount: number;
  note?: string;
  createdBy: string;
  isDemoData: boolean;
}

export interface AnalyticsIntegrationConfig {
  ga4MeasurementId: string;
  ga4Connected: boolean;
  gscConnected: boolean;
  gtmContainerId: string;
  gtmConnected: boolean;
}

export interface AnalyticsSnapshot {
  isConnected: boolean;
  dataSourceLabel: string;
  visits: number;
  uniqueUsers: number;
  sessions: number;
  pageViews: number;
  bounceRatePercent: number | null;
  avgEngagementSeconds: number;
  searchEvents: number;
  addToCartEvents: number;
  beginCheckoutEvents: number;
  purchaseEvents: number;
  topPages: { path: string; title: string; views: number }[];
  trafficSources: { source: string; sessions: number; sharePercent: number }[];
  devices: { device: string; sessions: number; sharePercent: number }[];
  browsers: { browser: string; sharePercent: number }[];
  regions: { region: string; sessions: number }[];
}

export interface ActivityLogEntry {
  id: string;
  at: string;
  actorId: string;
  actorName: string;
  actorRole: AdminRoleId;
  action: string;
  module: AdminModuleId | 'auth';
  targetId?: string;
  targetLabel?: string;
  detail: string;
  severity: 'info' | 'warning' | 'critical';
}

export interface StoreSettings {
  storeName: string;
  tagline: string;
  logoUrl: string;
  address: string;
  phone: string;
  email: string;
  hotline: string;
  socialFacebook: string;
  socialZalo: string;
  socialTiktok: string;
  socialYoutube: string;
  currency: 'VND';
  dateFormat: 'DD/MM/YYYY' | 'YYYY-MM-DD';
  timezone: 'Asia/Ho_Chi_Minh';
  vatRatePercent: number;
  freeShippingThreshold: number;
  defaultShippingFee: number;
  enableCod: boolean;
  enableBankTransfer: boolean;
  enablePaymentGateway: boolean;
  notifyNewOrderEmail: boolean;
  notifyLowStock: boolean;
  warrantyPolicySummary: string;
  returnPolicyDays: number;
  maintenanceMode: boolean;
  updatedAt: string;
}

export interface AdminSessionUser {
  id: string;
  name: string;
  email: string;
  phone: string;
  roleId: AdminRoleId;
  effectivePermissions: RolePermissionMatrix;
}

export interface AdminAuthStatus {
  needsSetup: boolean;
  envPasscodeConfigured: boolean;
}
