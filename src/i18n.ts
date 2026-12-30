import type { CategoryId, Language, PaymentMethod } from './types';

const BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];

export function toLocalDigits(value: number | string, lang: Language): string {
  const str = String(value);
  if (lang === 'en') return str;
  return str.replace(/\d/g, (d) => BN_DIGITS[Number(d)] ?? d);
}

export function formatCurrency(amount: number, lang: Language): string {
  const rounded = Math.round(amount);
  const formatted = rounded.toLocaleString('en-US');
  return `৳${toLocalDigits(formatted, lang)}`;
}

export function formatTime(iso: string, lang: Language): string {
  const date = new Date(iso);
  const hours = date.getHours();
  const minutes = String(date.getMinutes()).padStart(2, '0');
  const h12 = hours % 12 || 12;
  const suffix =
    lang === 'bn'
      ? hours >= 18
        ? 'রাত'
        : hours >= 15
          ? 'বিকাল'
          : hours >= 12
            ? 'দুপুর'
            : 'সকাল'
      : hours >= 12
        ? 'PM'
        : 'AM';
  return lang === 'bn'
    ? `${suffix} ${toLocalDigits(`${h12}:${minutes}`, 'bn')}`
    : `${h12}:${minutes} ${suffix}`;
}

export function formatDateTime(iso: string, lang: Language): string {
  const date = new Date(iso);
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const year = date.getFullYear();
  const dateStr = toLocalDigits(`${day}/${month}/${year}`, lang);
  return `${dateStr}, ${formatTime(iso, lang)}`;
}

export const CATEGORIES: { id: CategoryId; bn: string; en: string }[] = [
  { id: 'all', bn: 'সব', en: 'All' },
  { id: 'staples', bn: 'চাল ও ডাল', en: 'Staples' },
  { id: 'oil_spice', bn: 'তেল ও মসলা', en: 'Oil & Spice' },
  { id: 'fresh', bn: 'সবজি ও ডিম', en: 'Fresh' },
  { id: 'beverage', bn: 'চা ও দুধ', en: 'Beverage' },
  { id: 'daily', bn: 'অন্যান্য', en: 'Daily' },
];

export const UNIT_OPTIONS: { bn: string; en: string }[] = [
  { bn: 'কেজি', en: 'kg' },
  { bn: 'লিটার', en: 'L' },
  { bn: '৫০০মি.লি', en: '500ml' },
  { bn: 'প্যাক', en: 'pack' },
  { bn: 'পিস', en: 'pcs' },
  { bn: 'হালি', en: '4 pcs' },
  { bn: 'ডজন', en: 'doz' },
  { bn: 'পোয়া', en: '250g' },
  { bn: '২০০গ্রা', en: '200g' },
];

export function getPaymentLabel(method: PaymentMethod, lang: Language): string {
  const map: Record<PaymentMethod, { bn: string; en: string }> = {
    cash: { bn: 'নগদ', en: 'Cash' },
    bkash: { bn: 'বিকাশ', en: 'bKash' },
    nagad: { bn: 'নগদ অ্যাপ', en: 'Nagad' },
    due: { bn: 'বাকি', en: 'Due' },
  };
  return map[method][lang];
}

export function getCategoryLabel(
  category: CategoryId,
  lang: Language
): string {
  const found = CATEGORIES.find((c) => c.id === category);
  return found ? found[lang] : category;
}

export const STRINGS = {
  bn: {
    storeName: 'মীর স্টোর',
    storeTagline: 'মুদি দোকান পস সিস্টেম',
    storeAddress: 'সুপার শপ ও মুদি স্টোর',
    storePhone: 'মোবা: ০১৭০০-০০০০০০',
    username: 'ইউজারনেম',
    password: 'পাসওয়ার্ড',
    usernamePlaceholder: 'admin লিখুন',
    passwordPlaceholder: 'পাসওয়ার্ড লিখুন',
    signIn: 'লগইন করুন',
    invalidCredentials: 'ভুল ইউজারনেম অথবা পাসওয়ার্ড',
    defaultHint: 'ইউজার: admin · পাসওয়ার্ড: admin',
    showPassword: 'পাসওয়ার্ড দেখুন',
    hidePassword: 'পাসওয়ার্ড লুকান',
    logout: 'লগআউট',
    cashier: 'ক্যাশিয়ার',
    scannerConnected: 'স্ক্যানার সংযুক্ত',
    scannerNotConnected: 'স্ক্যানার যুক্ত নয়',
    connectScanner: 'USB স্ক্যানার যুক্ত করুন',
    scannerSheetTitle: 'বারকোড স্ক্যানার স্ট্যাটাস',
    scannerHidHint: 'USB বা Bluetooth বারকোড স্ক্যানার ফোনে/পিসিতে লাগালে সরাসরি স্ক্যান করতে পারবেন।',
    scannerWebHidOk: 'এই ব্রাউজারে USB স্ক্যানার পেয়ার করা যাবে।',
    scannerWebHidNo: 'ক্যামেরা দিয়ে স্ক্যান করুন অথবা ম্যানুয়ালি বারকোড লিখুন।',
    openCameraScan: 'ক্যামেরা স্ক্যানার খুলুন',
    barcodeInputPlaceholder: 'বারকোড লিখুন বা স্ক্যান করুন...',
    addByBarcode: 'যোগ',
    scanBarcode: 'স্ক্যান',
    scanCameraTitle: 'বারকোড স্ক্যান করুন',
    scanCameraHint: 'বারকোডটি ফ্রেমের মাঝখানে ধরুন',
    scanUnsupported: 'এই ব্রাউজারে সরাসরি ক্যামেরা বারকোড ডিটেকশন সাপোর্ট নেই। নিচে বারকোডটি লিখুন অথবা USB স্ক্যানার ব্যবহার করুন।',
    scanPermissionDenied: 'ক্যামেরা ব্যবহারের অনুমতি পাওয়া যায়নি। ম্যানুয়ালি বারকোড লিখুন।',
    barcodeAdded: (name: string) => `${name} কার্টে যোগ হয়েছে`,
    barcodeNotFound: (code: string) => `বারকোড পাওয়া যায়নি: ${code}`,
    barcodeOutOfStock: (name: string) => `${name} এর স্টক শেষ`,
    tabPos: 'বিক্রি',
    tabSales: 'হিসাব',
    tabItems: 'পণ্য',
    searchPlaceholder: 'নাম বা বারকোড খুঁজুন...',
    clearSearch: 'মুছুন',
    itemsCount: (n: number) => `${toLocalDigits(n, 'bn')}টি পণ্য`,
    tapToAdd: 'ট্যাপ করে যোগ করুন',
    noProductsFound: 'কোনো পণ্য পাওয়া যায়নি',
    resetFilter: 'সব পণ্য দেখুন',
    checkout: 'বিল করুন',
    currentBill: 'বর্তমান বিল',
    clearCart: 'সব মুছুন',
    emptyCart: 'কার্টে কোনো পণ্য নেই',
    subtotal: 'মোট দাম',
    discount: 'ছাড় (৳)',
    grandTotal: 'সর্বমোট বিল',
    paymentMethod: 'পেমেন্ট মাধ্যম',
    receivedAmount: 'প্রাপ্ত টাকা (৳)',
    changeAmount: 'ফেরত',
    dueAmount: 'বাকি থাকবে',
    exact: 'সঠিক',
    customerName: 'ক্রেতার নাম',
    customerPlaceholder: 'ক্রেতার নাম লিখুন (ঐচ্ছিক)',
    completeSale: 'বিক্রি সম্পন্ন করুন',
    cashMemo: 'ক্যাশ মেমো',
    invoice: 'বিল নং',
    date: 'তারিখ',
    payment: 'পেমেন্ট',
    customer: 'ক্রেতা',
    item: 'পণ্যের বিবরণ',
    qty: 'পরিমাণ×দর',
    amount: 'টাকা',
    paid: 'জমা টাকা',
    totalItemsLabel: 'মোট আইটেম',
    receiptPolicy: 'পণ্য পরিবর্তনের জন্য রসিদটি সংরক্ষণ করুন।',
    thankYou: 'মীর স্টোর থেকে কেনাকাটার জন্য ধন্যবাদ!',
    copyMemo: 'কপি',
    memoCopied: 'রসিদ কপি হয়েছে',
    print: 'প্রিন্ট করুন',
    newSale: 'নতুন বিক্রি',
    close: 'বন্ধ করুন',
    todaySales: 'মোট বিক্রি',
    totalOrders: 'মোট বিল',
    totalProfit: 'আনুমানিক লাভ',
    totalDue: 'মোট বাকি',
    filterAll: 'সব',
    filterCash: 'নগদ',
    filterDigital: 'মোবাইল',
    filterDue: 'বাকি',
    noSalesYet: 'এখনো কোনো বিক্রি হয়নি',
    noSalesHint: 'বিক্রি সম্পন্ন করলে এখানে হিসাব দেখা যাবে',
    ordersCount: (n: number) => `${toLocalDigits(n, 'bn')}টি`,
    addItem: 'নতুন পণ্য',
    editItem: 'পণ্য সংশোধন',
    brand: 'কোম্পানি / ব্র্যান্ড',
    stock: 'স্টক',
    nameBn: 'পণ্যের নাম (বাংলা)',
    nameEn: 'পণ্যের নাম (ইংরেজি)',
    category: 'ক্যাটাগরি',
    costPrice: 'ক্রয় মূল্য (৳)',
    sellingPrice: 'বিক্রয় মূল্য (৳)',
    profitLabel: 'প্রতি এককে লাভ',
    lossLabel: 'ক্ষতি',
    buyShort: 'ক্রয়',
    sellShort: 'বিক্রয়',
    barcode: 'বারকোড',
    regenerateBarcode: 'নতুন তৈরি',
    printBarcode: 'বারকোড প্রিন্ট',
    labelCopies: 'লেবেল সংখ্যা',
    labelSize: 'লেবেলের আকার',
    sizeSmall: 'ছোট (৪ কলাম)',
    sizeMedium: 'মাঝারি (২ কলাম)',
    unit: 'একক',
    productImage: 'পণ্যের ছবি (ঐচ্ছিক)',
    uploadPhoto: 'ছবি নির্বাচন করুন',
    changePhoto: 'ছবি পরিবর্তন',
    removePhoto: 'ছবি মুছুন',
    save: 'সংরক্ষণ করুন',
    delete: 'মুছে ফেলুন',
    confirmDelete: 'পণ্যটি কি নিশ্চিতভাবে মুছে ফেলবেন?',
    cancel: 'বাতিল',
    requiredField: 'নাম এবং সঠিক বিক্রয় মূল্য দিন',
    saleSaved: 'বিক্রি সম্পন্ন হয়েছে',
    itemSaved: 'পণ্য সংরক্ষিত হয়েছে',
    itemDeleted: 'পণ্য মুছে ফেলা হয়েছে',
    outOfStock: 'স্টক শেষ',
  },
  en: {
    storeName: 'Mir Store',
    storeTagline: 'Grocery Store POS',
    storeAddress: 'Super Shop & Grocery Store',
    storePhone: 'Tel: 01700-000000',
    username: 'Username',
    password: 'Password',
    usernamePlaceholder: 'Enter admin',
    passwordPlaceholder: 'Enter password',
    signIn: 'Sign In',
    invalidCredentials: 'Invalid username or password',
    defaultHint: 'User: admin · Pass: admin',
    showPassword: 'Show password',
    hidePassword: 'Hide password',
    logout: 'Sign out',
    cashier: 'Cashier',
    scannerConnected: 'Scanner Connected',
    scannerNotConnected: 'Scanner Not Connected',
    connectScanner: 'Pair USB Scanner',
    scannerSheetTitle: 'Barcode Scanner Status',
    scannerHidHint: 'Plug in any USB or Bluetooth HID barcode scanner to scan directly into the cart.',
    scannerWebHidOk: 'This browser supports direct USB scanner pairing.',
    scannerWebHidNo: 'Use the camera scanner or type the barcode manually.',
    openCameraScan: 'Open Camera Scanner',
    barcodeInputPlaceholder: 'Enter or scan barcode...',
    addByBarcode: 'Add',
    scanBarcode: 'Scan',
    scanCameraTitle: 'Scan Barcode',
    scanCameraHint: 'Align the barcode inside the frame',
    scanUnsupported: 'Live camera barcode detection is unavailable in this browser. Type the barcode below or use a USB scanner.',
    scanPermissionDenied: 'Camera access was denied. Please enter the barcode manually.',
    barcodeAdded: (name: string) => `Added ${name} to cart`,
    barcodeNotFound: (code: string) => `Barcode not found: ${code}`,
    barcodeOutOfStock: (name: string) => `${name} is out of stock`,
    tabPos: 'POS',
    tabSales: 'Sales',
    tabItems: 'Items',
    searchPlaceholder: 'Search name or barcode...',
    clearSearch: 'Clear',
    itemsCount: (n: number) => `${n} ${n === 1 ? 'item' : 'items'}`,
    tapToAdd: 'Tap to add',
    noProductsFound: 'No matching items found',
    resetFilter: 'Show all items',
    checkout: 'Checkout',
    currentBill: 'Current Bill',
    clearCart: 'Clear',
    emptyCart: 'No items in the cart',
    subtotal: 'Subtotal',
    discount: 'Discount (৳)',
    grandTotal: 'Total Bill',
    paymentMethod: 'Payment Method',
    receivedAmount: 'Received (৳)',
    changeAmount: 'Change',
    dueAmount: 'Balance Due',
    exact: 'Exact',
    customerName: 'Customer Name',
    customerPlaceholder: 'Customer name (optional)',
    completeSale: 'Complete Sale',
    cashMemo: 'Cash Memo',
    invoice: 'Invoice',
    date: 'Date',
    payment: 'Payment',
    customer: 'Customer',
    item: 'Item',
    qty: 'Qty×Rate',
    amount: 'Amount',
    paid: 'Paid',
    totalItemsLabel: 'Total Qty',
    receiptPolicy: 'Please keep this receipt for exchanges.',
    thankYou: 'Thank you for shopping at Mir Store!',
    copyMemo: 'Copy',
    memoCopied: 'Receipt copied',
    print: 'Print',
    newSale: 'New Sale',
    close: 'Close',
    todaySales: 'Total Sales',
    totalOrders: 'Orders',
    totalProfit: 'Est. Profit',
    totalDue: 'Total Due',
    filterAll: 'All',
    filterCash: 'Cash',
    filterDigital: 'Digital',
    filterDue: 'Due',
    noSalesYet: 'No sales recorded yet',
    noSalesHint: 'Completed bills will appear here',
    ordersCount: (n: number) => `${n}`,
    addItem: 'Add Item',
    editItem: 'Edit Item',
    brand: 'Brand / Company',
    stock: 'Stock',
    nameBn: 'Product Name (Bangla)',
    nameEn: 'Product Name (English)',
    category: 'Category',
    costPrice: 'Purchase Price (৳)',
    sellingPrice: 'Selling Price (৳)',
    profitLabel: 'Profit per unit',
    lossLabel: 'Loss',
    buyShort: 'Buy',
    sellShort: 'Sell',
    barcode: 'Barcode',
    regenerateBarcode: 'Generate New',
    printBarcode: 'Print Barcode',
    labelCopies: 'Label Copies',
    labelSize: 'Label Size',
    sizeSmall: 'Small (4-col)',
    sizeMedium: 'Medium (2-col)',
    unit: 'Unit',
    productImage: 'Product Photo (Optional)',
    uploadPhoto: 'Choose photo',
    changePhoto: 'Change photo',
    removePhoto: 'Remove',
    save: 'Save Item',
    delete: 'Delete',
    confirmDelete: 'Delete this item permanently?',
    cancel: 'Cancel',
    requiredField: 'Please enter name and valid selling price',
    saleSaved: 'Sale completed',
    itemSaved: 'Item saved',
    itemDeleted: 'Item deleted',
    outOfStock: 'Out',
  },
} as const;
