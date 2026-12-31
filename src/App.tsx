import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, LogOut, ShoppingBag, Store } from 'lucide-react';
import { AdminDashboardView } from './components/AdminDashboardView';
import { BarcodeScannerModal } from './components/BarcodeScannerModal';
import { BottomNav } from './components/BottomNav';
import { BrandLogo } from './components/BrandLogo';
import { CartSheet } from './components/CartSheet';
import { CounterOpenView } from './components/CounterOpenView';
import { ItemsView } from './components/ItemsView';
import { LanguageToggle } from './components/LanguageToggle';
import { LoginView } from './components/LoginView';
import { LogoutCashModal } from './components/LogoutCashModal';
import { OnlineShopView } from './components/OnlineShopView';
import { PosGridView } from './components/PosGridView';
import { ProfileModal } from './components/ProfileModal';
import { ReceiptModal } from './components/ReceiptModal';
import { ReceiveView } from './components/ReceiveView';
import { SalesView } from './components/SalesView';
import { SerialPrintModal } from './components/SerialPrintModal';
import { INITIAL_PRODUCTS, normalizeStoredProducts } from './data/products';
import { getRoleLabel, getUserRole } from './data/users';
import { useBarcodeScanner } from './hooks/useBarcodeScanner';
import { STRINGS, formatCurrency } from './i18n';
import type {
  ActiveSession,
  AppTab,
  AppUser,
  CartItem,
  CashHandoverLog,
  ClosedShiftRecord,
  CounterSession,
  Language,
  Offer,
  PaymentMethod,
  Product,
  ReceiveRecord,
  RefundRecord,
  SaleRecord,
  SerialUnit,
  ShiftControlState,
  ShiftEvent,
  UserProfile,
  UserRole,
} from './types';
import { playScanBeep } from './utils/audio';
import { generateSerialBatch, isStoreSerialCode } from './utils/barcode';
import { getBdTodayKey, isWithinBdShiftWindow } from './utils/bdTime';

function isLoginPathname(): boolean {
  try {
    const clean = window.location.pathname.replace(/\/+$/, '');
    return clean === '/login' || clean === '/pos';
  } catch {
    return false;
  }
}

function generateSessionId(): string {
  return `sess-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

const KEYS = {
  auth: 'mir_store_auth_session',
  user: 'mir_store_auth_user',
  role: 'mir_store_auth_role',
  sessionId: 'mir_store_tab_session_id',
  sessionLoginAt: 'mir_store_tab_login_at',
  counterId: 'mir_store_tab_counter_id',
  lang: 'mir_store_lang',
  products: 'mir_store_products_v1',
  sales: 'mir_store_sales_v1',
  refunds: 'mir_store_refunds_v1',
  receives: 'mir_store_receives_v1',
  serials: 'mir_store_serials_v1',
  serialSeq: 'mir_store_serial_seq_v1',
  storeOnly: 'mir_store_only_mode',
  shiftEvents: 'mir_store_shift_events_v1',
  handovers: 'mir_store_handovers_v1',
  counters: 'mir_store_counter_sessions_v1',
  archive: 'mir_store_shift_archive_v1',
  offers: 'mir_store_offers_v1',
  activeSessions: 'mir_store_active_sessions_v1',
  profiles: 'mir_store_user_profiles_v1',
  shiftControl: 'mir_store_shift_control_v1',
  seq: 'mir_store_invoice_seq_v1',
} as const;

const SESSION_STALE_MS = 35_000;

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function pruneSessions(list: ActiveSession[]): ActiveSession[] {
  const now = Date.now();
  return list.filter((s) => now - new Date(s.lastSeenAt).getTime() < SESSION_STALE_MS);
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

  const [route, setRoute] = useState<'shop' | 'login'>(() =>
    isLoginPathname() ? 'login' : 'shop'
  );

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

  const [currentRole, setCurrentRole] = useState<UserRole>(() => {
    try {
      const stored = sessionStorage.getItem(KEYS.role);
      if (stored === 'super_admin' || stored === 'cashier') return stored;
      return getUserRole(sessionStorage.getItem(KEYS.user) || 'admin');
    } catch {
      return 'super_admin';
    }
  });

  const [tabSessionId, setTabSessionId] = useState<string>(() => {
    try {
      const existing = sessionStorage.getItem(KEYS.sessionId);
      if (existing) return existing;
      const fresh = generateSessionId();
      sessionStorage.setItem(KEYS.sessionId, fresh);
      return fresh;
    } catch {
      return generateSessionId();
    }
  });

  const [sessionLoginAt, setSessionLoginAt] = useState<string>(() => {
    try {
      return sessionStorage.getItem(KEYS.sessionLoginAt) || new Date().toISOString();
    } catch {
      return new Date().toISOString();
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
  const [refunds, setRefunds] = useState<RefundRecord[]>(() =>
    readStorage<RefundRecord[]>(KEYS.refunds, [])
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
  const [handoverLogs, setHandoverLogs] = useState<CashHandoverLog[]>(() =>
    readStorage<CashHandoverLog[]>(KEYS.handovers, [])
  );
  const [counterSessions, setCounterSessions] = useState<CounterSession[]>(() =>
    readStorage<CounterSession[]>(KEYS.counters, [])
  );
  const [activeCounterId, setActiveCounterId] = useState<string | null>(() => {
    try {
      return sessionStorage.getItem(KEYS.counterId) || null;
    } catch {
      return null;
    }
  });
  const [archivedShifts, setArchivedShifts] = useState<ClosedShiftRecord[]>(
    () => readStorage<ClosedShiftRecord[]>(KEYS.archive, [])
  );
  const [offers, setOffers] = useState<Offer[]>(() =>
    readStorage<Offer[]>(KEYS.offers, [])
  );
  const [activeSessions, setActiveSessions] = useState<ActiveSession[]>(() =>
    pruneSessions(readStorage<ActiveSession[]>(KEYS.activeSessions, []))
  );
  const [userProfiles, setUserProfiles] = useState<Record<string, UserProfile>>(
    () => readStorage<Record<string, UserProfile>>(KEYS.profiles, {})
  );
  const [shiftControl, setShiftControl] = useState<ShiftControlState | null>(
    () => readStorage<ShiftControlState | null>(KEYS.shiftControl, null)
  );
  const [profileModalOpen, setProfileModalOpen] = useState(false);

  // Use Bangladesh Standard Time (UTC+6) date key everywhere
  const todayKey = getBdTodayKey();

  const currentProfile = userProfiles[currentUser.toLowerCase()];

  const activeCounter = useMemo<CounterSession | null>(() => {
    if (!activeCounterId) return null;
    return (
      counterSessions.find(
        (c) => c.id === activeCounterId && c.status === 'open'
      ) ?? null
    );
  }, [counterSessions, activeCounterId]);

  // Float Cash Counter Open screen is ONLY for cashiers — Super Admin skips it completely!
  const needsCounterOpen =
    isAuthenticated && currentRole === 'cashier' && !activeCounter;

  // Day-level Final Shift Close record for today (BST)
  const closedToday = useMemo(
    () => archivedShifts.find((s) => s.dateKey === todayKey),
    [archivedShifts, todayKey]
  );

  // Live effective shift state: Super Admin explicit Open/Close overrides time window & final lock
  const todayShiftControl =
    shiftControl && shiftControl.dateKey === todayKey ? shiftControl : null;

  const shiftBlockReason: 'none' | 'final_closed' | 'paused' | 'outside_hours' =
    todayShiftControl?.status === 'open'
      ? 'none'
      : todayShiftControl?.status === 'paused'
        ? 'paused'
        : closedToday
          ? 'final_closed'
          : isWithinBdShiftWindow()
            ? 'none'
            : 'outside_hours';

  const isShiftOpen = shiftBlockReason === 'none';

  const [activeTab, setActiveTab] = useState<AppTab>('pos');
  const [cartQuantities, setCartQuantities] = useState<Record<string, number>>({});
  const [cartSerials, setCartSerials] = useState<Record<string, string[]>>({});
  const [cartOpen, setCartOpen] = useState(false);
  const [logoutModalOpen, setLogoutModalOpen] = useState(false);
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
  const isHydratingFromStorage = useRef(false);

  // Sync pathname routing (/ = public Online Shop, /login = Staff Login / POS)
  useEffect(() => {
    const onPopState = () => {
      setRoute(isLoginPathname() ? 'login' : 'shop');
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigateTo = useCallback((next: 'shop' | 'login') => {
    setRoute(next);
    const targetPath = next === 'login' ? '/login' : '/';
    try {
      if (window.location.pathname !== targetPath) {
        window.history.pushState(null, '', targetPath);
      }
    } catch {
      // Ignore
    }
  }, []);

  const openOnlineShop = useCallback(() => navigateTo('shop'), [navigateTo]);
  const openLoginRoute = useCallback(() => navigateTo('login'), [navigateTo]);

  // Real-time cross-tab synchronization via localStorage 'storage' event
  useEffect(() => {
    const handleStorage = (e: StorageEvent) => {
      if (!e.key) return;
      isHydratingFromStorage.current = true;
      try {
        switch (e.key) {
          case KEYS.products:
            if (e.newValue) {
              setProducts(normalizeStoredProducts(JSON.parse(e.newValue)));
            }
            break;
          case KEYS.sales:
            setSales(e.newValue ? (JSON.parse(e.newValue) as SaleRecord[]) : []);
            break;
          case KEYS.refunds:
            setRefunds(e.newValue ? (JSON.parse(e.newValue) as RefundRecord[]) : []);
            break;
          case KEYS.receives:
            setReceives(e.newValue ? (JSON.parse(e.newValue) as ReceiveRecord[]) : []);
            break;
          case KEYS.serials:
            setSerials(e.newValue ? (JSON.parse(e.newValue) as SerialUnit[]) : []);
            break;
          case KEYS.serialSeq:
            if (e.newValue) setSerialSeq(JSON.parse(e.newValue) as number);
            break;
          case KEYS.seq:
            if (e.newValue) setInvoiceSeq(JSON.parse(e.newValue) as number);
            break;
          case KEYS.shiftEvents:
            setShiftEventsMap(
              e.newValue ? (JSON.parse(e.newValue) as Record<string, ShiftEvent[]>) : {}
            );
            break;
          case KEYS.handovers:
            setHandoverLogs(
              e.newValue ? (JSON.parse(e.newValue) as CashHandoverLog[]) : []
            );
            break;
          case KEYS.counters:
            setCounterSessions(
              e.newValue ? (JSON.parse(e.newValue) as CounterSession[]) : []
            );
            break;
          case KEYS.archive:
            setArchivedShifts(
              e.newValue ? (JSON.parse(e.newValue) as ClosedShiftRecord[]) : []
            );
            break;
          case KEYS.offers:
            setOffers(e.newValue ? (JSON.parse(e.newValue) as Offer[]) : []);
            break;
          case KEYS.activeSessions:
            setActiveSessions(
              e.newValue
                ? pruneSessions(JSON.parse(e.newValue) as ActiveSession[])
                : []
            );
            break;
          case KEYS.profiles:
            setUserProfiles(
              e.newValue
                ? (JSON.parse(e.newValue) as Record<string, UserProfile>)
                : {}
            );
            break;
          case KEYS.shiftControl:
            setShiftControl(
              e.newValue ? (JSON.parse(e.newValue) as ShiftControlState) : null
            );
            break;
          default:
            break;
        }
      } catch {
        // Ignore malformed storage payload
      } finally {
        window.setTimeout(() => {
          isHydratingFromStorage.current = false;
        }, 0);
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  // Active simultaneous session heartbeat for this tab
  useEffect(() => {
    if (!isAuthenticated) return;

    const beat = () => {
      const current = pruneSessions(
        readStorage<ActiveSession[]>(KEYS.activeSessions, [])
      );
      const nowIso = new Date().toISOString();
      const updated = [
        ...current.filter((s) => s.sessionId !== tabSessionId),
        {
          sessionId: tabSessionId,
          username: currentUser,
          role: currentRole,
          loginAt: sessionLoginAt,
          lastSeenAt: nowIso,
        },
      ];
      try {
        localStorage.setItem(KEYS.activeSessions, JSON.stringify(updated));
      } catch {
        // Ignore
      }
      setActiveSessions(updated);
    };

    beat();
    const interval = window.setInterval(beat, 10_000);

    const handleUnload = () => {
      const current = pruneSessions(
        readStorage<ActiveSession[]>(KEYS.activeSessions, [])
      );
      const next = current.filter((s) => s.sessionId !== tabSessionId);
      try {
        localStorage.setItem(KEYS.activeSessions, JSON.stringify(next));
      } catch {
        // Ignore
      }
    };
    window.addEventListener('beforeunload', handleUnload);

    return () => {
      window.clearInterval(interval);
      window.removeEventListener('beforeunload', handleUnload);
    };
  }, [isAuthenticated, tabSessionId, currentUser, currentRole, sessionLoginAt]);

  useEffect(() => {
    document.documentElement.lang = lang;
    try {
      localStorage.setItem(KEYS.lang, lang);
    } catch {
      // Ignore
    }
  }, [lang]);

  useEffect(() => {
    if (isHydratingFromStorage.current) return;
    try {
      localStorage.setItem(KEYS.products, JSON.stringify(products));
    } catch {
      // Ignore
    }
  }, [products]);

  useEffect(() => {
    if (isHydratingFromStorage.current) return;
    try {
      localStorage.setItem(KEYS.sales, JSON.stringify(sales));
    } catch {
      // Ignore
    }
  }, [sales]);

  useEffect(() => {
    if (isHydratingFromStorage.current) return;
    try {
      localStorage.setItem(KEYS.refunds, JSON.stringify(refunds));
    } catch {
      // Ignore
    }
  }, [refunds]);

  useEffect(() => {
    if (isHydratingFromStorage.current) return;
    try {
      localStorage.setItem(KEYS.receives, JSON.stringify(receives));
    } catch {
      // Ignore
    }
  }, [receives]);

  useEffect(() => {
    if (isHydratingFromStorage.current) return;
    try {
      localStorage.setItem(KEYS.serials, JSON.stringify(serials));
    } catch {
      // Ignore
    }
  }, [serials]);

  useEffect(() => {
    if (isHydratingFromStorage.current) return;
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
    if (isHydratingFromStorage.current) return;
    try {
      localStorage.setItem(KEYS.seq, JSON.stringify(invoiceSeq));
    } catch {
      // Ignore
    }
  }, [invoiceSeq]);

  useEffect(() => {
    if (isHydratingFromStorage.current) return;
    try {
      localStorage.setItem(KEYS.counters, JSON.stringify(counterSessions));
    } catch {
      // Ignore
    }
  }, [counterSessions]);

  useEffect(() => {
    if (isHydratingFromStorage.current) return;
    try {
      localStorage.setItem(KEYS.shiftEvents, JSON.stringify(shiftEventsMap));
    } catch {
      // Ignore
    }
  }, [shiftEventsMap]);

  useEffect(() => {
    if (isHydratingFromStorage.current) return;
    try {
      localStorage.setItem(KEYS.handovers, JSON.stringify(handoverLogs));
    } catch {
      // Ignore
    }
  }, [handoverLogs]);

  useEffect(() => {
    if (isHydratingFromStorage.current) return;
    try {
      localStorage.setItem(KEYS.archive, JSON.stringify(archivedShifts));
    } catch {
      // Ignore
    }
  }, [archivedShifts]);

  useEffect(() => {
    if (isHydratingFromStorage.current) return;
    try {
      localStorage.setItem(KEYS.offers, JSON.stringify(offers));
    } catch {
      // Ignore
    }
  }, [offers]);

  useEffect(() => {
    if (isHydratingFromStorage.current) return;
    try {
      localStorage.setItem(KEYS.profiles, JSON.stringify(userProfiles));
    } catch {
      // Ignore
    }
  }, [userProfiles]);

  useEffect(() => {
    if (isHydratingFromStorage.current) return;
    try {
      if (shiftControl) {
        localStorage.setItem(KEYS.shiftControl, JSON.stringify(shiftControl));
      } else {
        localStorage.removeItem(KEYS.shiftControl);
      }
    } catch {
      // Ignore
    }
  }, [shiftControl]);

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
      !needsCounterOpen &&
      route === 'login' &&
      (activeTab === 'pos' || activeTab === 'receive') &&
      !cartOpen &&
      !logoutModalOpen &&
      !profileModalOpen &&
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

  const refundedSaleIds = useMemo(
    () => new Set(refunds.map((r) => r.originalSaleId)),
    [refunds]
  );

  const appendShiftEvent = useCallback(
    (user: string, event: 'login' | 'logout') => {
      const key = `${getBdTodayKey()}:${user}`;
      const entry: ShiftEvent = { event, at: new Date().toISOString(), username: user };
      setShiftEventsMap((prev) => ({
        ...prev,
        [key]: [...(prev[key] ?? []), entry],
      }));
    },
    []
  );

  const handleLogin = (user: AppUser) => {
    const loginAt = new Date().toISOString();
    const newSessionId = generateSessionId();
    try {
      sessionStorage.setItem(KEYS.auth, '1');
      sessionStorage.setItem(KEYS.user, user.username);
      sessionStorage.setItem(KEYS.role, user.role);
      sessionStorage.setItem(KEYS.sessionId, newSessionId);
      sessionStorage.setItem(KEYS.sessionLoginAt, loginAt);
      sessionStorage.removeItem(KEYS.counterId);
    } catch {
      // Ignore
    }
    setTabSessionId(newSessionId);
    setSessionLoginAt(loginAt);
    setCurrentUser(user.username);
    setCurrentRole(user.role);
    setActiveCounterId(null);
    setActiveTab('pos');
    setIsAuthenticated(true);
    openLoginRoute();
    appendShiftEvent(user.username, 'login');
  };

  const handleOpenCounter = (openingFloatCash: number) => {
    if (!isShiftOpen) {
      setToast(
        shiftBlockReason === 'final_closed'
          ? t.bdFinalClosedNoReopen
          : shiftBlockReason === 'paused'
            ? t.bdShiftPausedNotice
            : t.bdOutsideShiftWindow
      );
      return;
    }
    const openedAt = new Date().toISOString();
    const newCounter: CounterSession = {
      id: `cnt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      dateKey: getBdTodayKey(),
      cashierName: currentUser,
      role: currentRole,
      status: 'open',
      openedAt,
      openingFloatCash,
      orderCount: 0,
      grossSales: 0,
      refundCount: 0,
      totalRefunds: 0,
      cashSales: 0,
      cashRefunds: 0,
      digitalSales: 0,
      dueSales: 0,
      expectedCash: openingFloatCash,
    };
    try {
      sessionStorage.setItem(KEYS.counterId, newCounter.id);
    } catch {
      // Ignore
    }
    setCounterSessions((prev) => [newCounter, ...prev]);
    setActiveCounterId(newCounter.id);
    setActiveTab('pos');
  };

  const handleSaveProfile = (profile: UserProfile) => {
    setUserProfiles((prev) => ({
      ...prev,
      [profile.username.toLowerCase()]: profile,
    }));
    setProfileModalOpen(false);
    setToast(t.profileSavedToast);
  };

  const handleForceLogoutNoCounter = useCallback(() => {
    appendShiftEvent(currentUser, 'logout');
    const remaining = pruneSessions(
      readStorage<ActiveSession[]>(KEYS.activeSessions, [])
    ).filter((s) => s.sessionId !== tabSessionId);
    try {
      localStorage.setItem(KEYS.activeSessions, JSON.stringify(remaining));
      sessionStorage.removeItem(KEYS.auth);
      sessionStorage.removeItem(KEYS.user);
      sessionStorage.removeItem(KEYS.role);
      sessionStorage.removeItem(KEYS.sessionLoginAt);
      sessionStorage.removeItem(KEYS.counterId);
    } catch {
      // Ignore
    }
    setActiveSessions(remaining);
    setActiveCounterId(null);
    setLogoutModalOpen(false);
    setCartOpen(false);
    setCameraScanOpen(false);
    setActiveReceipt(null);
    setSerialPrintData(null);
    setIsAuthenticated(false);
  }, [appendShiftEvent, currentUser, tabSessionId]);

  const handleLogoutClick = () => {
    if (activeCounter) {
      setLogoutModalOpen(true);
    } else {
      handleForceLogoutNoCounter();
    }
  };

  const handleCompleteLogout = (
    handover: CashHandoverLog,
    closedCounter: CounterSession
  ) => {
    setHandoverLogs((prev) => [handover, ...prev]);
    setCounterSessions((prev) =>
      prev.map((c) => (c.id === closedCounter.id ? closedCounter : c))
    );
    handleForceLogoutNoCounter();
  };

  const handleAdminOpenShift = () => {
    if (currentRole !== 'super_admin') return;
    setShiftControl({
      dateKey: getBdTodayKey(),
      status: 'open',
      updatedAt: new Date().toISOString(),
      updatedBy: currentUser,
    });
    setToast(t.shiftOpenedToast);
  };

  const handleAdminPauseCloseShift = () => {
    if (currentRole !== 'super_admin') return;
    setShiftControl({
      dateKey: getBdTodayKey(),
      status: 'paused',
      updatedAt: new Date().toISOString(),
      updatedBy: currentUser,
    });
    setToast(t.shiftPausedToast);
  };

  const handleCloseShift = (record: ClosedShiftRecord) => {
    setArchivedShifts((prev) => {
      const idx = prev.findIndex((s) => s.dateKey === record.dateKey);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = record;
        return next;
      }
      return [record, ...prev];
    });
    setShiftControl(null);
    setToast(t.shiftClosedToast);
  };

  const handleRefundSale = (sale: SaleRecord, reason?: string) => {
    if (refundedSaleIds.has(sale.id)) return;
    const cashRefunded =
      sale.paymentMethod === 'cash' ? Math.min(sale.total, sale.received) : 0;
    const refundRec: RefundRecord = {
      id: `rf-${Date.now()}`,
      originalSaleId: sale.id,
      invoiceNo: sale.invoiceNo,
      createdAt: new Date().toISOString(),
      cashierName: currentUser,
      originalCashierName: sale.cashierName,
      paymentMethod: sale.paymentMethod,
      amount: sale.total,
      cashRefunded,
      items: sale.items,
      reason,
    };

    // Restore product stock and free serial stickers
    const restoredQtyMap = new Map<string, number>();
    const restoredSerials = new Set<string>();
    for (const item of sale.items) {
      restoredQtyMap.set(
        item.productId,
        (restoredQtyMap.get(item.productId) ?? 0) + item.quantity
      );
      item.serialCodes?.forEach((c) => restoredSerials.add(c));
    }

    setRefunds((prev) => [refundRec, ...prev]);
    setProducts((prev) =>
      prev.map((p) => {
        const back = restoredQtyMap.get(p.id);
        return back ? { ...p, stock: p.stock + back } : p;
      })
    );
    if (restoredSerials.size > 0) {
      setSerials((prev) =>
        prev.map((s) =>
          restoredSerials.has(s.serialCode)
            ? { ...s, status: 'available', soldAt: undefined, invoiceNo: undefined }
            : s
        )
      );
    }
    setToast(t.refundSuccess);
  };

  const handleSaveOffer = (offer: Offer) => {
    setOffers((prev) => [offer, ...prev]);
    setToast(t.dashOfferSaved);
  };

  const handleToggleOffer = (offerId: string) => {
    setOffers((prev) =>
      prev.map((o) => (o.id === offerId ? { ...o, active: !o.active } : o))
    );
  };

  const handleDeleteOffer = (offerId: string) => {
    setOffers((prev) => prev.filter((o) => o.id !== offerId));
    setToast(t.dashOfferDeleted);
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
    if (!isShiftOpen) {
      setToast(
        shiftBlockReason === 'final_closed'
          ? t.shiftClosedLockedSell
          : shiftBlockReason === 'paused'
            ? t.bdShiftPausedNotice
            : t.bdOutsideShiftWindow
      );
      return;
    }
    if (currentRole === 'cashier' && !activeCounter) {
      setToast(t.counterRequiredForPos);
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
      {route === 'shop' ? (
        <OnlineShopView
          lang={lang}
          todayKey={todayKey}
          products={products}
          offers={offers}
          isLoggedIn={isAuthenticated}
          onChangeLang={setLang}
          onBackToPos={openLoginRoute}
          onGoToLogin={openLoginRoute}
        />
      ) : !isAuthenticated ? (
        <LoginView
          lang={lang}
          onChangeLang={setLang}
          onLoginSuccess={handleLogin}
          onOpenOnlineShop={openOnlineShop}
        />
      ) : needsCounterOpen ? (
        <CounterOpenView
          lang={lang}
          username={currentUser}
          role={currentRole}
          userProfile={currentProfile}
          canOpenCounter={isShiftOpen}
          blockReason={shiftBlockReason}
          onChangeLang={setLang}
          onOpenCounter={handleOpenCounter}
          onCancelLogout={handleForceLogoutNoCounter}
        />
      ) : (
        <>
          <header className="sticky top-0 z-30 h-[56px] px-3 bg-white/95 backdrop-blur-md border-b border-[#E2E5DF] flex items-center justify-between gap-2 no-print">
            <div className="flex items-center gap-2 min-w-0">
              <BrandLogo className="w-7 h-7 shrink-0" />
              <div className="min-w-0">
                <span className="block text-[15.5px] leading-tight font-bold tracking-tight text-[#111814] whitespace-nowrap truncate">
                  {t.storeName}
                </span>
                <button
                  type="button"
                  onClick={() => setProfileModalOpen(true)}
                  title={t.profileEditBtn}
                  className="flex items-center gap-1.5 mt-0.5 text-left min-w-0 max-w-full hover:opacity-80 transition-opacity"
                >
                  {currentProfile?.photoDataUrl ? (
                    <img
                      src={currentProfile.photoDataUrl}
                      alt={currentProfile.displayName || currentUser}
                      className="w-4 h-4 rounded-full object-cover border border-[#0B6B46]/50 shrink-0"
                    />
                  ) : (
                    <span className="w-4 h-4 rounded-full bg-[#0B6B46] text-white text-[9px] font-bold flex items-center justify-center shrink-0">
                      {(currentProfile?.displayName || currentUser)
                        .slice(0, 1)
                        .toUpperCase()}
                    </span>
                  )}
                  <span className="text-[10.5px] leading-none font-semibold text-[#0B6B46] truncate">
                    {currentProfile?.displayName?.trim() || currentUser} ·{' '}
                    {currentProfile?.designation?.trim() ||
                      getRoleLabel(currentRole, lang)}
                    {activeCounter
                      ? ` · Float ${formatCurrency(activeCounter.openingFloatCash, lang)}`
                      : ''}
                  </span>
                </button>
              </div>
            </div>

            <div className="flex items-center gap-0.5 shrink-0">
              <button
                type="button"
                onClick={openOnlineShop}
                aria-label={t.onlineShopTitle}
                title={t.onlineShopTitle}
                className="w-9 h-9 flex items-center justify-center rounded-xl text-[#0B6B46] hover:bg-[#EFFAF4] transition-colors"
              >
                <Store className="w-[18px] h-[18px]" />
              </button>
              <LanguageToggle lang={lang} onChange={setLang} />
              <button
                type="button"
                onClick={handleLogoutClick}
                aria-label={activeCounter ? t.counterCloseBtn : t.logout}
                title={activeCounter ? t.counterCloseBtn : t.logout}
                className="w-9 h-9 -mr-1 flex items-center justify-center rounded-xl text-[#525D56] hover:text-[#111814] hover:bg-[#F3F4F1] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B6B46]"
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
                userProfile={currentProfile}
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
                onOpenProfile={() => setProfileModalOpen(true)}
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
                role={currentRole}
                todayKey={todayKey}
                sales={sales}
                refunds={refunds}
                products={products}
                shiftEventsMap={shiftEventsMap}
                handoverLogs={handoverLogs}
                counterSessions={counterSessions}
                archivedShifts={archivedShifts}
                closedToday={closedToday}
                isShiftOpen={isShiftOpen}
                shiftBlockReason={shiftBlockReason}
                onSelectSale={(sale) =>
                  setActiveReceipt({ sale, isNew: false })
                }
                onCloseShift={handleCloseShift}
                onOpenShift={handleAdminOpenShift}
                onPauseCloseShift={handleAdminPauseCloseShift}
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
            {activeTab === 'dash' && currentRole === 'super_admin' && (
              <AdminDashboardView
                lang={lang}
                todayKey={todayKey}
                products={products}
                sales={sales}
                refunds={refunds}
                counterSessions={counterSessions}
                offers={offers}
                activeSessions={activeSessions}
                userProfiles={userProfiles}
                isShiftOpen={isShiftOpen}
                shiftBlockReason={shiftBlockReason}
                onOpenShift={handleAdminOpenShift}
                onPauseCloseShift={handleAdminPauseCloseShift}
                onSaveOffer={handleSaveOffer}
                onToggleOffer={handleToggleOffer}
                onDeleteOffer={handleDeleteOffer}
                onOpenOnlineShop={openOnlineShop}
              />
            )}
          </main>

          {activeTab === 'pos' && !isShiftOpen && (
            <div className="fixed bottom-[64px] left-1/2 -translate-x-1/2 w-full max-w-[430px] px-3 z-20 no-print">
              <div className="w-full h-11 px-3 rounded-xl bg-[#FEF3F2] border border-[#FECDCA] text-[#B42318] text-[12px] font-bold flex items-center justify-center text-center">
                {shiftBlockReason === 'final_closed'
                  ? t.shiftClosedLockedSell
                  : shiftBlockReason === 'paused'
                    ? t.shiftStatusPaused
                    : t.bdOutsideShiftWindow.split('।')[0]}
              </div>
            </div>
          )}

          {activeTab === 'pos' && isShiftOpen && cartCount > 0 && !cartOpen && (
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
            role={currentRole}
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

          {logoutModalOpen && activeCounter && (
            <LogoutCashModal
              lang={lang}
              username={currentUser}
              role={currentRole}
              todayKey={todayKey}
              counterSession={activeCounter}
              sales={sales}
              refunds={refunds}
              onCancel={() => setLogoutModalOpen(false)}
              onConfirmLogout={handleCompleteLogout}
            />
          )}

          {profileModalOpen && (
            <ProfileModal
              lang={lang}
              username={currentUser}
              role={currentRole}
              profile={currentProfile}
              onSave={handleSaveProfile}
              onClose={() => setProfileModalOpen(false)}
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
              isRefunded={refundedSaleIds.has(activeReceipt.sale.id)}
              onRefund={handleRefundSale}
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
