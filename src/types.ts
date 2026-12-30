export type Language = 'bn' | 'en';

export type CategoryId =
  | 'all'
  | 'staples'
  | 'oil_spice'
  | 'fresh'
  | 'beverage'
  | 'daily';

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
  category: Exclude<CategoryId, 'all'>;
  price: number;
  unitBn: string;
  unitEn: string;
  stock: number;
  imageUrl?: string;
  artwork?: ArtworkKey;
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export type PaymentMethod = 'cash' | 'bkash' | 'nagad' | 'due';

export interface SaleItem {
  productId: string;
  nameBn: string;
  nameEn: string;
  unitBn: string;
  unitEn: string;
  price: number;
  quantity: number;
}

export interface SaleRecord {
  id: string;
  invoiceNo: string;
  createdAt: string;
  items: SaleItem[];
  subtotal: number;
  discount: number;
  total: number;
  paymentMethod: PaymentMethod;
  received: number;
  change: number;
  customerName?: string;
}

export type AppTab = 'pos' | 'sales' | 'items';
