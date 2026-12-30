export type Language = 'bn' | 'en';

export type CategoryId =
  | 'all'
  | 'staples'
  | 'oil_spice'
  | 'fresh'
  | 'beverage'
  | 'daily';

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
  stockAudits: StockAuditRow[];
  stockMismatchCount: number;
}

export type ReceiptPaperSize = 'auto' | '58mm' | '80mm' | 'a4';

export type AppTab = 'pos' | 'receive' | 'sales' | 'items';
