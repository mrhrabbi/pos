import { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowRight, LogOut, ShoppingBag } from 'lucide-react';
import { BarcodeScannerModal } from './components/BarcodeScannerModal';
import { BottomNav } from './components/BottomNav';
import { BrandLogo } from './components/BrandLogo';
import { CartSheet } from './components/CartSheet';
import { ItemsView } from './components/ItemsView';
import { LanguageToggle } from './components/LanguageToggle';
import { LoginView } from './components/LoginView';
import { PosGridView } from './components/PosGridView';
import { ReceiptModal } from './components/ReceiptModal';
import { ReceiveView } from './components/ReceiveView';
import { SalesView } from './components/SalesView';
import { SerialPrintModal } from './components/SerialPrintModal';
import { INITIAL_PRODUCTS, normalizeStoredProducts } from './data/products';
import { useBarcodeScanner } from './hooks/useBarcodeScanner';
import { STRINGS, formatCurrency } from './i18n';
import type {
  AppTab,
  CartItem,
  ClosedShiftRecord,
  Language,
  PaymentMethod,
  Product,
  ReceiveRecord,
  SaleRecord,
  SerialUnit,
  ShiftEvent,
} from './types';
import { playScanBeep } from './utils/audio';
import { generateSerialBatch, isStoreSerialCode } from './utils/barcode';

function getTodayKey(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

const KEYS = {
  auth: 'mir_store_auth_session',
  user: 'mir_store_auth_user',
  lang: 'mir_store_lang',
  products: 'mir_store_products_v1',
  sales: 'mir_store_sales_v1',
  receives: 'mir_store_receives_v1',
  serials: 'mir_store_serials_v1',
  serialSeq: 'mir_store_serial_seq_v1',
  storeOnly: 'mir_store_only_mode',
  shiftEvents: 'mir_store_shift_events_v1',
  archive: 'mir_store_shift_archive_v1',
  seq: 'mir_store_invoice_seq_v1',
} as const;

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function App() {
  const [lang, setLang] = useState<Language>(() => {
    try {
      const saved = localStorage.getItem(KEYS.lang);
      return saved === 'en' ? 'en' : 'bn';
    } catch {
      return 'bn';
    }
  });

  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => {
    try {
      return sessionStorage.getItem(KEYS.auth) === '1';
    } catch {
      return false;
    }
  });

  const [currentUser, setCurrentUser] = useState<string>(() => {
    try {
      return sessionStorage.getItem(KEYS.user) || 'admin';
    } catch {
      return 'admin';
    }
  });

  const [products, setProducts] = useState<Product[]>(() => {
    const stored = readStorage<Partial<Product>[] | null>(KEYS.products, null);
    if (!stored || !Array.isArray(stored) || stored.length === 0) {
      return INITIAL_PRODUCTS;
    }
    return normalizeStoredProducts(stored);
  });

  const [sales, setSales] = useState<SaleRecord[]>(() =>
    readStorage<SaleRecord[]>(KEYS.sales, [])
  );
  const [receives, setReceives] = useState<ReceiveRecord[]>(() =>
    readStorage<ReceiveRecord[]>(KEYS.receives, [])
  );
  const [serials, setSerials] = useState<SerialUnit[]>(() =>
    readStorage<SerialUnit[]>(KEYS.serials, [])
  );
  const [serialSeq, setSerialSeq] = useState<number>(() =>
    readStorage<number>(KEYS.serialSeq, 1001)
  );
  const [storeOnlyMode, setStoreOnlyMode] = useState<boolean>(() =>
    readStorage<boolean>(KEYS.storeOnly, false)
  );
  const [invoiceSeq, setInvoiceSeq] = useState<number>(() =>
    readStorage<number>(KEYS.seq, 1001)
  );
  const [shiftEventsMap, setShiftEventsMap] = useState<
    Record<string, ShiftEvent[]>
  >(() => readStorage<Record<string, ShiftEvent[]>>(KEYS.shiftEvents, {}));
  const [archivedShifts, setArchivedShifts] = useState<ClosedShiftRecord[]>(
    () => readStorage<ClosedShiftRecord[]>(KEYS.archive, [])
  );

  const todayKey = getTodayKey();
  const shiftKey = `${todayKey}:${currentUser}`;
  const todayShiftEvents = shiftEventsMap[shiftKey] ?? [];
  const closedToday = useMemo(
    () =>
      archivedShifts.find(
        (s) => s.dateKey === todayKey && s.cashierName === currentUser
      ),
    [archivedShifts, todayKey, currentUser]
  );

  const [activeTab, setActiveTab] = useState<AppTab>('pos');
  const [cartQuantities, setCartQuantities] = useState<Record<string, number>>({});
  const [cartSerials, setCartSerials] = useState<Record<string, string[]>>({});
  const [cartOpen, setCartOpen] = useState(false);
  const [cameraScanOpen, setCameraScanOpen] = useState(false);
  const [activeReceipt, setActiveReceipt] = useState<{
    sale: SaleRecord;
    isNew: boolean;
  } | null>(null);
  const [serialPrintData, setSerialPrintData] = useState<{
    product: Product;
    codes: string[];
  } | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const t = STRINGS[lang];

  useEffect(() => {
    document.documentElement.lang = lang;
    try {
      localStorage.setItem(KEYS.lang, lang);
    } catch {
      // Ignore
    }
  }, [lang]);

  useEffect(() => {
    try {
      localStorage.setItem(KEYS.products, JSON.stringify(products));
    } catch {
      // Ignore
    }
  }, [products]);

  useEffect(() => {
    try {
      localStorage.setItem(KEYS.sales, JSON.stringify(sales));
    } catch {
      // Ignore
    }
  }, [sales]);

  useEffect(() => {
    try {
      localStorage.setItem(KEYS.receives, JSON.stringify(receives));
    } catch {
      // Ignore
    }
  }, [receives]);

  useEffect(() => {
    try {
      localStorage.setItem(KEYS.serials, JSON.stringify(serials));
    } catch {
      // Ignore
    }
  }, [serials]);

  useEffect(() => {
    try {
      localStorage.setItem(KEYS.serialSeq, JSON.stringify(serialSeq));
    } catch {
      // Ignore
    }
  }, [serialSeq]);

  useEffect(() => {
    try {
      localStorage.setItem(KEYS.storeOnly, JSON.stringify(storeOnlyMode));
    } catch {
      // Ignore
    }
  }, [storeOnlyMode]);

  useEffect(() => {
    try {
      localStorage.setItem(KEYS.seq, JSON.stringify(invoiceSeq));
    } catch {
      // Ignore
    }
  }, [invoiceSeq]);

  useEffect(() => {
    try {
      localStorage.setItem(KEYS.shiftEvents, JSON.stringify(shiftEventsMap));
    } catch {
      // Ignore
    }
  }, [shiftEventsMap]);

  useEffect(() => {
    try {
      localStorage.setItem(KEYS.archive, JSON.stringify(archivedShifts));
    } catch {
      // Ignore
    }
  }, [archivedShifts]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 2600);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const handleBarcodeLookup = useCallback(
    (rawCode: string) => {
      const code = rawCode.trim();
      if (!code) return;

      // 1. Mir Store unique single-use serial sticker check
      if (isStoreSerialCode(code)) {
        const normalized = code.toUpperCase();
        const serial = serials.find(
          (s) => s.serialCode.toUpperCase() === normalized
        );
        if (!serial) {
          playScanBeep(false);
          setToast(t.serialNotFound(normalized));
          return;
        }
        if (serial.status === 'sold') {
          playScanBeep(false);
          setToast(t.serialAlreadySold(normalized));
          return;
        }
        const alreadyInCart = Object.values(cartSerials).some((list) =>
          list.includes(serial.serialCode)
        );
        if (alreadyInCart) {
          playScanBeep(false);
          setToast(t.serialAlreadyInCart(normalized));
          return;
        }
        const product = products.find((p) => p.id === serial.productId);
        if (!product) {
          playScanBeep(false);
          setToast(t.serialNotFound(normalized));
          return;
        }
        const name = lang === 'bn' ? product.nameBn : product.nameEn;
        playScanBeep(true);
        setCartQuantities((prev) => ({
          ...prev,
          [product.id]: (prev[product.id] ?? 0) + 1,
        }));
        setCartSerials((prev) => ({
          ...prev,
          [product.id]: [...(prev[product.id] ?? []), serial.serialCode],
        }));
        setToast(t.serialAdded(name, serial.serialCode));
        return;
      }

      // 2. If Store-Only Mode is ON, block ALL external / supplier barcodes!
      if (storeOnlyMode) {
        playScanBeep(false);
        setToast(t.externalBarcodeBlocked);
        return;
      }

      // 3. Regular catalog barcode lookup
      const found = products.find(
        (p) => p.barcode.trim().toLowerCase() === code.toLowerCase()
      );
      if (!found) {
        playScanBeep(false);
        setToast(t.barcodeNotFound(code));
        return;
      }
      const name = lang === 'bn' ? found.nameBn : found.nameEn;
      if (found.stock <= 0) {
        playScanBeep(false);
        setToast(t.barcodeOutOfStock(name));
        return;
      }
      playScanBeep(true);
      setCartQuantities((prev) => ({
        ...prev,
        [found.id]: (prev[found.id] ?? 0) + 1,
      }));
      setToast(t.barcodeAdded(name));
    },
    [products, serials, cartSerials, storeOnlyMode, lang, t]
  );

  const handleGlobalHidScan = useCallback(
    (code: string) => {
      if (activeTab === 'receive') {
        window.dispatchEvent(new CustomEvent('mir-receive-scan', { detail: code }));
        return;
      }
      handleBarcodeLookup(code);
    },
    [activeTab, handleBarcodeLookup]
  );

  const scanner = useBarcodeScanner({
    enabled:
      isAuthenticated &&
      (activeTab === 'pos' || activeTab === 'receive') &&
      !cartOpen &&
      !cameraScanOpen &&
      !activeReceipt &&
      !serialPrintData,
    onScan: handleGlobalHidScan,
  });

  const cartItems = useMemo<CartItem[]>(() => {
    const list: CartItem[] = [];
    for (const product of products) {
      const qty = cartQuantities[product.id];
      if (qty && qty > 0) {
        list.push({
          product,
          quantity: qty,
          serialCodes: cartSerials[product.id],
        });
      }
    }
    return list;
  }, [products, cartQuantities, cartSerials]);

  const cartCount = useMemo(
    () => cartItems.reduce((sum, item) => sum + item.quantity, 0),
    [cartItems]
  );

  const cartSubtotal = useMemo(
    () =>
      cartItems.reduce(
        (sum, item) => sum + item.product.price * item.quantity,
        0
      ),
    [cartItems]
  );

  const appendShiftEvent = useCallback(
    (user: string, event: 'login' | 'logout') => {
      const key = `${getTodayKey()}:${user}`;
      const entry: ShiftEvent = { event, at: new Date().toISOString() };
      setShiftEventsMap((prev) => ({
        ...prev,
        [key]: [...(prev[key] ?? []), entry],
      }));
    },
    []
  );

  const handleLogin = (username: string) => {
    const cleanUser = username.trim() || 'admin';
    try {
      sessionStorage.setItem(KEYS.auth, '1');
      sessionStorage.setItem(KEYS.user, cleanUser);
    } catch {
      // Ignore
    }
    setCurrentUser(cleanUser);
    setIsAuthenticated(true);
    appendShiftEvent(cleanUser, 'login');
  };

  const handleLogout = () => {
    appendShiftEvent(currentUser, 'logout');
    try {
      sessionStorage.removeItem(KEYS.auth);
      sessionStorage.removeItem(KEYS.user);
    } catch {
      // Ignore
    }
    setCartOpen(false);
    setCameraScanOpen(false);
    setActiveReceipt(null);
    setSerialPrintData(null);
    setIsAuthenticated(false);
  };

  const handleCloseShift = (record: ClosedShiftRecord) => {
    setArchivedShifts((prev) => {
      const exists = prev.some(
        (s) =>
          s.dateKey === record.dateKey && s.cashierName === record.cashierName
      );
      if (exists) return prev;
      return [record, ...prev];
    });
    setToast(t.shiftClosedToast);
  };

  const handleIncrement = (product: Product) => {
    if (product.stock <= 0) return;
    setCartQuantities((prev) => ({
      ...prev,
      [product.id]: (prev[product.id] ?? 0) + 1,
    }));
  };

  const handleIncrementById = (productId: string) => {
    setCartQuantities((prev) => ({
      ...prev,
      [productId]: (prev[productId] ?? 0) + 1,
    }));
  };

  const handleDecrement = (productId: string) => {
    setCartQuantities((prev) => {
      const current = prev[productId] ?? 0;
      if (current <= 1) {
        const next = { ...prev };
        delete next[productId];
        return next;
      }
      return { ...prev, [productId]: current - 1 };
    });
    setCartSerials((prev) => {
      const existing = prev[productId];
      if (!existing || existing.length === 0) return prev;
      const nextList = existing.slice(0, -1);
      const next = { ...prev };
      if (nextList.length === 0) delete next[productId];
      else next[productId] = nextList;
      return next;
    });
  };

  const handleRemoveCartItem = (productId: string) => {
    setCartQuantities((prev) => {
      const next = { ...prev };
      delete next[productId];
      return next;
    });
    setCartSerials((prev) => {
      if (!(productId in prev)) return prev;
      const next = { ...prev };
      delete next[productId];
      return next;
    });
  };

  const handleClearCart = () => {
    setCartQuantities({});
    setCartSerials({});
    setCartOpen(false);
  };

  const handleCompleteSale = (payload: {
    discount: number;
    paymentMethod: PaymentMethod;
    received: number;
    customerName?: string;
  }) => {
    if (closedToday) {
      setToast(t.shiftClosedLockedSell);
      return;
    }
    const subtotal = cartSubtotal;
    const total = Math.max(0, subtotal - payload.discount);
    const change =
      payload.paymentMethod === 'cash'
        ? Math.max(0, payload.received - total)
        : 0;
    const invoiceNo = `#MS-${invoiceSeq}`;
    const soldAt = new Date().toISOString();

    const soldSerialSet = new Set<string>();
    const record: SaleRecord = {
      id: `s-${Date.now()}`,
      invoiceNo,
      createdAt: soldAt,
      cashierName: currentUser,
      items: cartItems.map(({ product, quantity, serialCodes }) => {
        serialCodes?.forEach((c) => soldSerialSet.add(c));
        return {
          productId: product.id,
          nameBn: product.nameBn,
          nameEn: product.nameEn,
          unitBn: product.unitBn,
          unitEn: product.unitEn,
          costPrice: product.costPrice,
          price: product.price,
          quantity,
          serialCodes:
            serialCodes && serialCodes.length > 0 ? serialCodes : undefined,
        };
      }),
      subtotal,
      discount: payload.discount,
      total,
      paymentMethod: payload.paymentMethod,
      received: payload.received,
      change,
      customerName: payload.customerName,
    };

    if (soldSerialSet.size > 0) {
      setSerials((prev) =>
        prev.map((s) =>
          soldSerialSet.has(s.serialCode)
            ? { ...s, status: 'sold', soldAt, invoiceNo }
            : s
        )
      );
    }

    setSales((prev) => [record, ...prev]);
    setInvoiceSeq((prev) => prev + 1);
    setProducts((prev) =>
      prev.map((p) => {
        const sold = cartQuantities[p.id];
        if (!sold) return p;
        return { ...p, stock: Math.max(0, p.stock - sold) };
      })
    );
    setCartQuantities({});
    setCartSerials({});
    setCartOpen(false);
    setActiveReceipt({ sale: record, isNew: true });
  };

  const handleReceiveExisting = (payload: {
    productId: string;
    quantity: number;
    costPrice: number;
    price: number;
    generateSerials: boolean;
  }) => {
    const target = products.find((p) => p.id === payload.productId);
    if (!target) return;

    const updatedProduct: Product = {
      ...target,
      stock: target.stock + payload.quantity,
      costPrice: payload.costPrice,
      price: payload.price,
    };

    setProducts((prev) =>
      prev.map((p) => (p.id === payload.productId ? updatedProduct : p))
    );

    let newCodes: string[] | undefined;
    const now = new Date().toISOString();
    if (payload.generateSerials) {
      const batch = generateSerialBatch(serialSeq, payload.quantity);
      newCodes = batch.codes;
      setSerialSeq(batch.nextSeq);
      setSerials((prev) => [
        ...batch.codes.map<SerialUnit>((code) => ({
          serialCode: code,
          productId: target.id,
          supplierBarcode: target.barcode,
          status: 'available',
          createdAt: now,
        })),
        ...prev,
      ]);
    }

    const record: ReceiveRecord = {
      id: `r-${Date.now()}`,
      productId: target.id,
      barcode: target.barcode,
      nameBn: target.nameBn,
      nameEn: target.nameEn,
      unitBn: target.unitBn,
      unitEn: target.unitEn,
      quantity: payload.quantity,
      costPrice: payload.costPrice,
      price: payload.price,
      isNewProduct: false,
      serialCodes: newCodes,
      receivedBy: currentUser,
      createdAt: now,
    };
    setReceives((prev) => [record, ...prev]);
    playScanBeep(true);
    setToast(
      t.receiveSaved(
        lang === 'bn' ? target.nameBn : target.nameEn,
        payload.quantity
      )
    );
    if (newCodes && newCodes.length > 0) {
      setSerialPrintData({ product: updatedProduct, codes: newCodes });
    }
  };

  const handleReceiveNew = (
    product: Product,
    quantity: number,
    generateSerials: boolean
  ) => {
    setProducts((prev) => [product, ...prev]);

    let newCodes: string[] | undefined;
    const now = new Date().toISOString();
    if (generateSerials) {
      const batch = generateSerialBatch(serialSeq, quantity);
      newCodes = batch.codes;
      setSerialSeq(batch.nextSeq);
      setSerials((prev) => [
        ...batch.codes.map<SerialUnit>((code) => ({
          serialCode: code,
          productId: product.id,
          supplierBarcode: product.barcode,
          status: 'available',
          createdAt: now,
        })),
        ...prev,
      ]);
    }

    const record: ReceiveRecord = {
      id: `r-${Date.now()}`,
      productId: product.id,
      barcode: product.barcode,
      nameBn: product.nameBn,
      nameEn: product.nameEn,
      unitBn: product.unitBn,
      unitEn: product.unitEn,
      quantity,
      costPrice: product.costPrice,
      price: product.price,
      isNewProduct: true,
      serialCodes: newCodes,
      receivedBy: currentUser,
      createdAt: now,
    };
    setReceives((prev) => [record, ...prev]);
    playScanBeep(true);
    setToast(
      t.receiveSaved(lang === 'bn' ? product.nameBn : product.nameEn, quantity)
    );
    if (newCodes && newCodes.length > 0) {
      setSerialPrintData({ product, codes: newCodes });
    }
  };

  const handleSaveProduct = (product: Product) => {
    setProducts((prev) => {
      const exists = prev.some((p) => p.id === product.id);
      if (exists) {
        return prev.map((p) => (p.id === product.id ? product : p));
      }
      return [product, ...prev];
    });
    setToast(t.itemSaved);
  };

  const handleDeleteProduct = (productId: string) => {
    setProducts((prev) => prev.filter((p) => p.id !== productId));
    handleRemoveCartItem(productId);
    setToast(t.itemDeleted);
  };

  return (
    <div className="min-h-dvh w-full max-w-[430px] mx-auto bg-[#F5F6F4] sm:shadow-[0_0_0_1px_rgba(17,24,20,0.08),0_24px_60px_-24px_rgba(17,24,20,0.22)] relative flex flex-col">
      {!isAuthenticated ? (
        <LoginView
          lang={lang}
          onChangeLang={setLang}
          onLoginSuccess={handleLogin}
        />
      ) : (
        <>
          <header className="sticky top-0 z-30 h-[52px] px-3 bg-white/95 backdrop-blur-md border-b border-[#E2E5DF] flex items-center justify-between gap-3 no-print">
            <div className="flex items-center gap-2 min-w-0">
              <BrandLogo className="w-7 h-7 shrink-0" />
              <span className="text-[17px] font-bold tracking-tight text-[#111814] whitespace-nowrap truncate">
                {t.storeName}
              </span>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <LanguageToggle lang={lang} onChange={setLang} />
              <button
                type="button"
                onClick={handleLogout}
                aria-label={t.logout}
                title={t.logout}
                className="w-10 h-10 -mr-1 flex items-center justify-center rounded-xl text-[#525D56] hover:text-[#111814] hover:bg-[#F3F4F1] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B6B46]"
              >
                <LogOut className="w-[18px] h-[18px]" />
              </button>
            </div>
          </header>

          <main className="flex-1 no-print">
            {activeTab === 'pos' && (
              <PosGridView
                lang={lang}
                currentUser={currentUser}
                products={products}
                cartItems={cartItems}
                cartQuantities={cartQuantities}
                cartSubtotal={cartSubtotal}
                scannerConnected={scanner.isConnected}
                scannerDeviceName={scanner.lastDeviceName}
                webHidSupported={scanner.webHidSupported}
                storeOnlyMode={storeOnlyMode}
                onToggleStoreOnly={() => setStoreOnlyMode((v) => !v)}
                onConnectScanner={() => void scanner.connectUsbScanner()}
                onBarcodeSubmit={handleBarcodeLookup}
                onOpenCameraScanner={() => setCameraScanOpen(true)}
                onIncrement={handleIncrement}
                onDecrement={handleDecrement}
                onRemoveItem={handleRemoveCartItem}
                onClearCart={handleClearCart}
              />
            )}
            {activeTab === 'receive' && (
              <ReceiveView
                lang={lang}
                currentUser={currentUser}
                products={products}
                receives={receives}
                scannerConnected={scanner.isConnected}
                onReceiveExisting={handleReceiveExisting}
                onReceiveNew={handleReceiveNew}
                onPrintSerials={(product, codes) =>
                  setSerialPrintData({ product, codes })
                }
              />
            )}
            {activeTab === 'sales' && (
              <SalesView
                lang={lang}
                currentUser={currentUser}
                todayKey={todayKey}
                sales={sales}
                products={products}
                shiftEvents={todayShiftEvents}
                archivedShifts={archivedShifts}
                closedToday={closedToday}
                onSelectSale={(sale) =>
                  setActiveReceipt({ sale, isNew: false })
                }
                onCloseShift={handleCloseShift}
              />
            )}
            {activeTab === 'items' && (
              <ItemsView
                lang={lang}
                products={products}
                serials={serials}
                onSaveProduct={handleSaveProduct}
                onDeleteProduct={handleDeleteProduct}
                onPrintSerials={(product, codes) =>
                  setSerialPrintData({ product, codes })
                }
              />
            )}
          </main>

          {activeTab === 'pos' && closedToday && (
            <div className="fixed bottom-[64px] left-1/2 -translate-x-1/2 w-full max-w-[430px] px-3 z-20 no-print">
              <div className="w-full h-11 px-3 rounded-xl bg-[#FEF3F2] border border-[#FECDCA] text-[#B42318] text-[12.5px] font-bold flex items-center justify-center">
                {t.shiftClosedLockedSell}
              </div>
            </div>
          )}

          {activeTab === 'pos' && !closedToday && cartCount > 0 && !cartOpen && (
            <div className="fixed bottom-[64px] left-1/2 -translate-x-1/2 w-full max-w-[430px] px-3 z-20 pointer-events-none no-print">
              <button
                type="button"
                onClick={() => setCartOpen(true)}
                className="pointer-events-auto w-full h-12 px-4 rounded-2xl bg-[#0B6B46] hover:bg-[#085437] active:scale-[0.98] text-white shadow-[0_10px_24px_-8px_rgba(11,107,70,0.55)] flex items-center justify-between transition-all duration-150"
              >
                <div className="flex items-center gap-2 text-[14.5px] font-semibold">
                  <ShoppingBag className="w-[18px] h-[18px]" />
                  <span>{t.itemsCount(cartCount)}</span>
                  <span aria-hidden="true" className="text-white/60">
                    ·
                  </span>
                  <span className="font-bold tabular-nums text-[15.5px]">
                    {formatCurrency(cartSubtotal, lang)}
                  </span>
                </div>
                <div className="flex items-center gap-1 text-[14px] font-semibold whitespace-nowrap">
                  <span>{t.checkout}</span>
                  <ArrowRight className="w-4 h-4" />
                </div>
              </button>
            </div>
          )}

          <BottomNav
            lang={lang}
            activeTab={activeTab}
            onSelect={setActiveTab}
          />

          {cartOpen && (
            <CartSheet
              lang={lang}
              items={cartItems}
              onClose={() => setCartOpen(false)}
              onIncrement={handleIncrementById}
              onDecrement={handleDecrement}
              onClear={handleClearCart}
              onCompleteSale={handleCompleteSale}
            />
          )}

          {cameraScanOpen && (
            <BarcodeScannerModal
              lang={lang}
              onClose={() => setCameraScanOpen(false)}
              onDetected={(code) => {
                setCameraScanOpen(false);
                handleBarcodeLookup(code);
              }}
            />
          )}

          {activeReceipt && (
            <ReceiptModal
              lang={lang}
              sale={activeReceipt.sale}
              isNewSale={activeReceipt.isNew}
              onClose={() => setActiveReceipt(null)}
            />
          )}

          {serialPrintData && (
            <SerialPrintModal
              lang={lang}
              product={serialPrintData.product}
              serialCodes={serialPrintData.codes}
              onClose={() => setSerialPrintData(null)}
            />
          )}

          {toast && (
            <div
              role="status"
              className="fixed top-[62px] left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-xl bg-[#111814] text-white text-[13px] font-semibold shadow-md text-center max-w-[92vw] leading-snug animate-fade-in no-print"
            >
              {toast}
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default App;
