export type UserRole = 'super_admin' | 'cashier';

export type CategoryId =
  | 'all'
  | 'staples'
  | 'oil_spice'
  | 'fresh'
  | 'beverage'
  | 'daily';

export type Language = 'bn' | 'en';

export type BrandId =
  | 'local'
  | 'pran'
  | 'radhuni'
  | 'aci_pure'
  | 'fresh'
  | 'teer'
  | 'rupchanda'
  | 'aarong'
  | 'ispahani'
  | 'bashundhara'
  | 'olympic'
  | 'marks'
  | 'diploma'
  | 'dano'
  | 'maggi'
  | 'unilever';

export type ArtworkKey =
  | 'flour'
  | 'sugar'
  | 'salt'
  | 'garlic'
  | 'ginger'
  | 'chili'
  | 'turmeric'
  | 'mustard_oil'
  | 'tea'
  | 'milk'
  | 'powder_milk'
  | 'biscuit'
  | 'noodles'
  | 'soap'
  | 'generic';

export interface AppUser {
  username: string;
  password: string;
  role: UserRole;
  displayNameBn: string;
  displayNameEn: string;
}

export interface UserProfile {
  username: string;
  displayName: string;
  designation: string;
  phone?: string;
  address?: string;
  photoDataUrl?: string;
  updatedAt: string;
}

export interface ActiveSession {
  sessionId: string;
  username: string;
  role: UserRole;
  loginAt: string;
  lastSeenAt: string;
}

export interface Product {
  id: string;
  nameBn: string;
  nameEn: string;
  brandId?: BrandId;
  category: Exclude<CategoryId, 'all'>;
  costPrice: number;
  price: number;
  barcode: string;
  unitBn: string;
  unitEn: string;
  stock: number;
  imageUrl?: string;
  artwork?: ArtworkKey;
}

export interface SerialUnit {
  serialCode: string;
  productId: string;
  supplierBarcode: string;
  status: 'available' | 'sold';
  createdAt: string;
  soldAt?: string;
  invoiceNo?: string;
}

export interface CartItem {
  product: Product;
  quantity: number;
  serialCodes?: string[];
}

export type PaymentMethod = 'cash' | 'bkash' | 'nagad' | 'due';

export interface SaleItem {
  productId: string;
  nameBn: string;
  nameEn: string;
  unitBn: string;
  unitEn: string;
  costPrice?: number;
  price: number;
  quantity: number;
  serialCodes?: string[];
}

export interface SaleRecord {
  id: string;
  invoiceNo: string;
  createdAt: string;
  cashierName?: string;
  items: SaleItem[];
  subtotal: number;
  discount: number;
  total: number;
  paymentMethod: PaymentMethod;
  received: number;
  change: number;
  customerName?: string;
  refundedAt?: string;
  refundId?: string;
}

export interface RefundRecord {
  id: string;
  originalSaleId: string;
  invoiceNo: string;
  createdAt: string;
  cashierName: string;
  originalCashierName?: string;
  paymentMethod: PaymentMethod;
  amount: number;
  cashRefunded: number;
  items: SaleItem[];
  reason?: string;
}

export interface ReceiveRecord {
  id: string;
  productId: string;
  barcode: string;
  nameBn: string;
  nameEn: string;
  unitBn: string;
  unitEn: string;
  quantity: number;
  costPrice: number;
  price: number;
  isNewProduct: boolean;
  serialCodes?: string[];
  receivedBy: string;
  createdAt: string;
}

export interface ShiftEvent {
  event: 'login' | 'logout';
  at: string;
  username?: string;
}

export type ShiftControlStatus = 'open' | 'paused';

export interface ShiftControlState {
  dateKey: string;
  status: ShiftControlStatus;
  updatedAt: string;
  updatedBy: string;
}

export interface CounterSession {
  id: string;
  dateKey: string;
  cashierName: string;
  role: UserRole;
  status: 'open' | 'closed';
  openedAt: string;
  closedAt?: string;
  openingFloatCash: number;
  orderCount: number;
  grossSales: number;
  refundCount: number;
  totalRefunds: number;
  cashSales: number;
  cashRefunds: number;
  digitalSales: number;
  dueSales: number;
  expectedCash: number;
  countedCash?: number;
  diff?: number;
}

export interface CashHandoverLog {
  id: string;
  dateKey: string;
  cashierName: string;
  loginAt: string;
  logoutAt: string;
  sessionSales: number;
  sessionRefunds: number;
  openingCash: number;
  expectedCash: number;
  countedCash: number;
  diff: number;
  overrideByAdmin?: boolean;
}

export interface CashierShiftBreakdown {
  cashierName: string;
  role: UserRole;
  orderCount: number;
  grossSales: number;
  refundCount: number;
  refundAmount: number;
  netSales: number;
  cashSales: number;
  cashRefunds: number;
  digitalSales: number;
  dueSales: number;
  loginCount: number;
  logoutCount: number;
  latestHandover?: CashHandoverLog;
}

export interface StockAuditRow {
  productId: string;
  nameBn: string;
  nameEn: string;
  unitBn: string;
  unitEn: string;
  systemStock: number;
  countedStock: number;
  diff: number;
}

export interface ClosedShiftRecord {
  id: string;
  dateKey: string; // YYYY-MM-DD
  monthKey: string; // YYYY-MM
  cashierName: string;
  closedAt: string;
  loginCount: number;
  logoutCount: number;
  events: ShiftEvent[];
  orderCount: number;
  grossSales?: number;
  refundCount?: number;
  totalRefunds?: number;
  cashRefunds?: number;
  totalSales: number;
  totalCost: number;
  totalDiscount: number;
  netProfit: number;
  cashSales: number;
  digitalSales: number;
  dueSales: number;
  openingCash: number;
  expectedCash: number;
  countedCash: number;
  cashDiff: number;
  cashierBreakdowns?: CashierShiftBreakdown[];
  stockAudits: StockAuditRow[];
  stockMismatchCount: number;
}

export type OfferDiscountType = 'percent' | 'fixed';
export type OfferScope = 'all' | 'category' | 'product';

export interface Offer {
  id: string;
  titleBn: string;
  titleEn: string;
  descriptionBn?: string;
  descriptionEn?: string;
  discountType: OfferDiscountType;
  discountValue: number;
  scope: OfferScope;
  categoryId?: Exclude<CategoryId, 'all'>;
  productId?: string;
  validUntil?: string; // YYYY-MM-DD
  active: boolean;
  createdAt: string;
}

export type ReceiptPaperSize = 'auto' | '58mm' | '80mm' | 'a4';

export type AppTab = 'pos' | 'receive' | 'sales' | 'items' | 'dash';
