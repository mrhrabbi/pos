import { useMemo, useState, type FormEvent } from 'react';
import {
  Barcode,
  Minus,
  Plus,
  ScanBarcode,
  Search,
  ShieldCheck,
  Trash2,
  Usb,
  UserRound,
  X,
} from 'lucide-react';
import { getBrandMeta } from '../data/brands';
import { CATEGORIES, STRINGS, formatCurrency, toLocalDigits } from '../i18n';
import type { CartItem, CategoryId, Language, Product } from '../types';
import { BrandBadge } from './BrandBadge';
import { ProductThumb } from './ProductThumb';

interface PosGridViewProps {
  lang: Language;
  currentUser: string;
  products: Product[];
  cartItems: CartItem[];
  cartQuantities: Record<string, number>;
  cartSubtotal: number;
  scannerConnected: boolean;
  scannerDeviceName: string | null;
  webHidSupported: boolean;
  storeOnlyMode: boolean;
  onToggleStoreOnly: () => void;
  onConnectScanner: () => void;
  onBarcodeSubmit: (code: string) => void;
  onOpenCameraScanner: () => void;
  onIncrement: (product: Product) => void;
  onDecrement: (productId: string) => void;
  onRemoveItem: (productId: string) => void;
  onClearCart: () => void;
}

export function PosGridView({
  lang,
  currentUser,
  products,
  cartItems,
  cartQuantities,
  cartSubtotal,
  scannerConnected,
  scannerDeviceName,
  webHidSupported,
  storeOnlyMode,
  onToggleStoreOnly,
  onConnectScanner,
  onBarcodeSubmit,
  onOpenCameraScanner,
  onIncrement,
  onDecrement,
  onRemoveItem,
  onClearCart,
}: PosGridViewProps) {
  const t = STRINGS[lang];
  const [query, setQuery] = useState('');
  const [barcodeInput, setBarcodeInput] = useState('');
  const [activeCategory, setActiveCategory] = useState<CategoryId>('all');
  const [scannerSheetOpen, setScannerSheetOpen] = useState(false);

  const filteredProducts = useMemo(() => {
    const q = query.trim().toLowerCase();
    return products.filter((p) => {
      if (activeCategory !== 'all' && p.category !== activeCategory) {
        return false;
      }
      if (!q) return true;
      const brand = getBrandMeta(p.brandId);
      return (
        p.nameBn.toLowerCase().includes(q) ||
        p.nameEn.toLowerCase().includes(q) ||
        p.barcode.toLowerCase().includes(q) ||
        brand.bn.toLowerCase().includes(q) ||
        brand.en.toLowerCase().includes(q)
      );
    });
  }, [products, query, activeCategory]);

  const handleManualBarcode = (e: FormEvent) => {
    e.preventDefault();
    const cleaned = barcodeInput.trim();
    if (!cleaned) return;
    onBarcodeSubmit(cleaned);
    setBarcodeInput('');
  };

  const totalCount = cartItems.reduce((sum, i) => sum + i.quantity, 0);

  return (
    <div className={totalCount > 0 ? 'pb-36' : 'pb-20'}>
      <div className="px-3 pt-2.5 pb-2 space-y-2">
        <div className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl bg-white border border-[#E2E5DF]">
          <div className="flex items-center gap-1.5 text-[13px] font-semibold text-[#111814] min-w-0">
            <UserRound className="w-4 h-4 text-[#0B6B46] shrink-0" />
            <span className="text-[#5B655F] font-normal shrink-0">
              {t.cashier}:
            </span>
            <span className="truncate">{currentUser}</span>
          </div>

          <button
            type="button"
            onClick={() => setScannerSheetOpen(true)}
            className={`flex items-center gap-1.5 px-2.5 h-7 rounded-lg text-[12px] font-semibold whitespace-nowrap shrink-0 transition-colors ${
              scannerConnected
                ? 'bg-[#E8F6EE] text-[#0B6B46]'
                : 'bg-[#F3F4F1] text-[#5B655F] hover:text-[#111814]'
            }`}
          >
            <Usb className="w-3.5 h-3.5" />
            <span>
              {scannerConnected ? t.scannerConnected : t.scannerNotConnected}
            </span>
          </button>
        </div>

        <button
          type="button"
          onClick={onToggleStoreOnly}
          aria-pressed={storeOnlyMode}
          className={`w-full px-2.5 py-2 rounded-xl border flex items-center justify-between gap-2 text-left transition-colors ${
            storeOnlyMode
              ? 'bg-[#EFFAF4] border-[#0B6B46]/40 text-[#0B6B46]'
              : 'bg-white border-[#E2E5DF] text-[#525D56]'
          }`}
        >
          <span className="flex items-center gap-1.5 text-[12.5px] font-semibold min-w-0">
            <ShieldCheck className="w-4 h-4 shrink-0" />
            <span className="truncate">{t.storeOnlyMode}</span>
          </span>
          <span className="flex items-center gap-2 shrink-0">
            {storeOnlyMode && (
              <span className="text-[11px] font-medium opacity-85 hidden sm:inline">
                {t.storeOnlyOnHint}
              </span>
            )}
            <span
              className={`w-9 h-5 rounded-full p-0.5 transition-colors flex items-center ${
                storeOnlyMode ? 'bg-[#0B6B46] justify-end' : 'bg-[#CBD2CC] justify-start'
              }`}
              aria-hidden="true"
            >
              <span className="w-4 h-4 rounded-full bg-white shadow-xs" />
            </span>
          </span>
        </button>

        <form onSubmit={handleManualBarcode} className="flex items-center gap-1.5">
          <div className="relative flex-1">
            <Barcode
              className="w-[17px] h-[17px] text-[#5B655F] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="text"
              value={barcodeInput}
              onChange={(e) => setBarcodeInput(e.target.value)}
              placeholder={t.barcodeInputPlaceholder}
              aria-label={t.barcodeInputPlaceholder}
              autoComplete="off"
              className="w-full h-10 pl-9 pr-3 rounded-xl bg-white border border-[#E2E5DF] text-[13.5px] font-mono text-[#111814] placeholder:font-sans placeholder:text-[#8A948D] focus:outline-none focus:border-[#0B6B46] focus:ring-2 focus:ring-[#0B6B46]/15 transition-colors"
            />
          </div>
          <button
            type="submit"
            className="h-10 px-3 rounded-xl bg-[#111814] text-white text-[13px] font-semibold whitespace-nowrap shrink-0 active:scale-[0.97] transition-transform"
          >
            {t.addByBarcode}
          </button>
          <button
            type="button"
            onClick={onOpenCameraScanner}
            aria-label={t.scanBarcode}
            className="h-10 px-3 rounded-xl bg-[#0B6B46] hover:bg-[#085437] text-white text-[13px] font-semibold flex items-center gap-1 whitespace-nowrap shrink-0 active:scale-[0.97] transition-all"
          >
            <ScanBarcode className="w-4 h-4" />
            <span>{t.scanBarcode}</span>
          </button>
        </form>

        {/* Selected / Scanned Bill List ALWAYS at the top above the product list */}
        <section
          aria-label={t.selectedItemsTitle}
          className="bg-white border border-[#DCE0D9] rounded-2xl overflow-hidden"
        >
          <div className="px-3 py-2 bg-[#F8F9F7] border-b border-[#E6E9E4] flex items-center justify-between gap-2">
            <div className="flex items-baseline gap-1.5 min-w-0">
              <h2 className="text-[13.5px] font-bold text-[#111814] whitespace-nowrap">
                {t.selectedItemsTitle}
              </h2>
              {totalCount > 0 && (
                <span className="text-[12px] text-[#5B655F] whitespace-nowrap">
                  · {t.itemsCount(totalCount)}
                </span>
              )}
            </div>
            {totalCount > 0 && (
              <button
                type="button"
                onClick={onClearCart}
                className="text-[12px] font-semibold text-[#B42318] px-2 py-0.5 rounded-md hover:bg-[#FEF3F2]"
              >
                {t.clearCart}
              </button>
            )}
          </div>

          {cartItems.length === 0 ? (
            <p className="px-3 py-4 text-center text-[12.5px] text-[#6B756F]">
              {t.noSelectedItems}
            </p>
          ) : (
            <>
              <div className="divide-y divide-[#ECEFE9] max-h-[260px] overflow-y-auto">
                {cartItems.map(({ product, quantity, serialCodes }) => {
                  const name = lang === 'bn' ? product.nameBn : product.nameEn;
                  const unit = lang === 'bn' ? product.unitBn : product.unitEn;
                  const lineTotal = product.price * quantity;
                  return (
                    <div
                      key={product.id}
                      className="px-3 py-2 flex items-center gap-2"
                    >
                      <div className="flex-1 min-w-0">
                        <p className="text-[13.5px] font-semibold text-[#111814] truncate">
                          {name}
                        </p>
                        <p className="text-[11.5px] text-[#5B655F] tabular-nums">
                          {formatCurrency(product.price, lang)} / {unit}
                        </p>
                        {serialCodes && serialCodes.length > 0 && (
                          <p className="text-[10px] font-mono text-[#0B6B46] truncate mt-0.5">
                            {t.serialLabelShort}: {serialCodes.join(', ')}
                          </p>
                        )}
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => onDecrement(product.id)}
                          aria-label={`Decrease ${name}`}
                          className="w-7 h-7 rounded-lg bg-[#F2F4F0] border border-[#E1E5DE] flex items-center justify-center text-[#111814] active:scale-90 transition-transform"
                        >
                          <Minus className="w-3.5 h-3.5" strokeWidth={2.4} />
                        </button>
                        <span className="w-6 text-center text-[13.5px] font-bold text-[#111814] tabular-nums">
                          {toLocalDigits(quantity, lang)}
                        </span>
                        <button
                          type="button"
                          onClick={() => onIncrement(product)}
                          aria-label={`Increase ${name}`}
                          className="w-7 h-7 rounded-lg bg-[#0B6B46] text-white flex items-center justify-center active:scale-90 transition-transform"
                        >
                          <Plus className="w-3.5 h-3.5" strokeWidth={2.4} />
                        </button>
                      </div>

                      <span className="w-[58px] text-right text-[13.5px] font-bold text-[#0B6B46] tabular-nums shrink-0">
                        {formatCurrency(lineTotal, lang)}
                      </span>

                      <button
                        type="button"
                        onClick={() => onRemoveItem(product.id)}
                        aria-label={`${t.removeItem} ${name}`}
                        className="w-7 h-7 rounded-lg flex items-center justify-center text-[#8A948D] hover:text-[#B42318] hover:bg-[#FEF3F2] shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>

              <div className="px-3 py-2 bg-[#EFFAF4] border-t border-[#CBEAD8] flex items-center justify-between text-[14px] font-bold">
                <span className="text-[#1D2620]">{t.subtotal}</span>
                <span className="text-[#0B6B46] tabular-nums text-[15.5px]">
                  {formatCurrency(cartSubtotal, lang)}
                </span>
              </div>
            </>
          )}
        </section>

        {/* Search & Category filters for the vertical product list below */}
        <div className="pt-1 space-y-2">
          <div className="relative">
            <Search
              className="w-[16px] h-[16px] text-[#6B756F] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t.searchPlaceholder}
              aria-label={t.searchPlaceholder}
              className="w-full h-10 pl-9 pr-9 rounded-xl bg-white border border-[#E2E5DF] text-[14px] text-[#111814] placeholder:text-[#8A948D] focus:outline-none focus:border-[#0B6B46] focus:ring-2 focus:ring-[#0B6B46]/15 transition-colors [&::-webkit-search-cancel-button]:hidden"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label={t.clearSearch}
                className="absolute right-0.5 top-0 w-10 h-10 flex items-center justify-center rounded-xl text-[#5B655F] hover:text-[#111814]"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div
            className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5 -mx-3 px-3"
            role="tablist"
            aria-label={t.category}
          >
            {CATEGORIES.map((cat) => {
              const active = activeCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveCategory(cat.id)}
                  className={`h-8.5 px-3 rounded-lg text-[12.5px] font-semibold whitespace-nowrap shrink-0 transition-colors ${
                    active
                      ? 'bg-[#0B6B46] text-white'
                      : 'bg-white border border-[#E2E5DF] text-[#3F4A43] hover:text-[#111814]'
                  }`}
                >
                  {cat[lang]}
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-between text-[12px] text-[#5B655F] px-0.5">
            <span className="font-semibold text-[#1D2620]">
              {t.productListTitle}
            </span>
            <span>
              {t.itemsCount(filteredProducts.length)} · {t.tapToAdd}
            </span>
          </div>
        </div>
      </div>

      {/* Single-column product list (NO product grid) */}
      {filteredProducts.length === 0 ? (
        <div className="px-6 py-12 text-center">
          <p className="text-[15px] font-semibold text-[#1D2620]">
            {t.noProductsFound}
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setActiveCategory('all');
            }}
            className="mt-3 h-10 px-4 rounded-xl bg-white border border-[#DCE0D9] text-[13.5px] font-semibold text-[#0B6B46] hover:bg-[#F2FBF6] transition-colors"
          >
            {t.resetFilter}
          </button>
        </div>
      ) : (
        <div className="mx-3 bg-white border border-[#E2E5DF] rounded-2xl overflow-hidden divide-y divide-[#ECEFE9]">
          {filteredProducts.map((product) => {
            const qty = cartQuantities[product.id] ?? 0;
            const name = lang === 'bn' ? product.nameBn : product.nameEn;
            const unit = lang === 'bn' ? product.unitBn : product.unitEn;
            const brand = getBrandMeta(product.brandId);
            const outOfStock = product.stock <= 0;

            return (
              <button
                key={product.id}
                type="button"
                disabled={outOfStock}
                onClick={() => onIncrement(product)}
                className={`w-full px-3 py-2.5 flex items-center gap-2.5 text-left transition-colors active:bg-[#EFFAF4] disabled:opacity-55 disabled:cursor-not-allowed ${
                  qty > 0 ? 'bg-[#F4FBF7]' : 'bg-white hover:bg-[#F8F9F7]'
                }`}
              >
                <div className="w-10 h-10 rounded-lg overflow-hidden bg-[#F3F4F1] shrink-0">
                  <ProductThumb
                    src={product.imageUrl}
                    artwork={product.artwork}
                    alt={name}
                  />
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5 min-w-0">
                    {brand.id !== 'local' && (
                      <BrandBadge brandId={product.brandId} size="xs" />
                    )}
                    <p className="text-[14px] font-semibold text-[#111814] truncate">
                      {name}
                    </p>
                  </div>
                  <p className="text-[11.5px] text-[#5B655F] flex items-center gap-1.5 truncate mt-0.5">
                    <span className="font-mono">{product.barcode}</span>
                    <span aria-hidden="true">·</span>
                    <span
                      className={
                        outOfStock || product.stock <= 5
                          ? 'text-[#B42318] font-semibold'
                          : ''
                      }
                    >
                      {outOfStock
                        ? t.outOfStock
                        : `${t.stock} ${toLocalDigits(product.stock, lang)}`}
                    </span>
                  </p>
                </div>

                <div className="text-right shrink-0">
                  <p className="text-[14px] font-bold text-[#0B6B46] tabular-nums leading-tight">
                    {formatCurrency(product.price, lang)}
                  </p>
                  <p className="text-[11px] text-[#6B756F] leading-tight">
                    {unit}
                  </p>
                </div>

                <span
                  className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 tabular-nums text-[12.5px] font-bold ${
                    qty > 0
                      ? 'bg-[#0B6B46] text-white'
                      : 'bg-[#F2F4F0] text-[#111814] border border-[#E1E5DE]'
                  }`}
                >
                  {qty > 0 ? toLocalDigits(qty, lang) : <Plus className="w-4 h-4" />}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {scannerSheetOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center no-print"
          role="dialog"
          aria-modal="true"
          aria-label={t.scannerSheetTitle}
        >
          <button
            type="button"
            aria-label={t.close}
            onClick={() => setScannerSheetOpen(false)}
            className="absolute inset-0 bg-black/45 backdrop-blur-[1.5px] animate-fade-in"
          />
          <div className="relative w-full max-w-[430px] bg-white rounded-t-3xl p-4 space-y-3.5 animate-sheet-up">
            <div className="flex items-center justify-between pb-2 border-b border-[#E6E9E4]">
              <h2 className="text-[17px] font-bold text-[#111814]">
                {t.scannerSheetTitle}
              </h2>
              <button
                type="button"
                onClick={() => setScannerSheetOpen(false)}
                aria-label={t.close}
                className="w-9 h-9 flex items-center justify-center rounded-xl text-[#525D56] hover:bg-[#F3F4F1]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div
              className={`rounded-xl p-3 border text-[13.5px] ${
                scannerConnected
                  ? 'bg-[#E8F6EE] border-[#B7E2C9] text-[#0B6B46]'
                  : 'bg-[#F6F7F5] border-[#E2E5DF] text-[#3F4A43]'
              }`}
            >
              <p className="font-bold flex items-center gap-1.5">
                <Usb className="w-4 h-4" />
                <span>
                  {scannerConnected
                    ? t.scannerConnected
                    : t.scannerNotConnected}
                </span>
              </p>
              {scannerDeviceName && (
                <p className="mt-1 text-[12.5px] opacity-90">
                  {scannerDeviceName}
                </p>
              )}
              <p className="mt-1.5 text-[12.5px] leading-relaxed text-[#525D56]">
                {t.scannerHidHint}{' '}
                {webHidSupported ? t.scannerWebHidOk : t.scannerWebHidNo}
              </p>
            </div>

            <div className="grid grid-cols-1 gap-2">
              {webHidSupported && (
                <button
                  type="button"
                  onClick={() => {
                    onConnectScanner();
                    setScannerSheetOpen(false);
                  }}
                  className="w-full h-11 rounded-xl bg-[#111814] text-white text-[14px] font-semibold flex items-center justify-center gap-2"
                >
                  <Usb className="w-4 h-4" />
                  <span>{t.connectScanner}</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setScannerSheetOpen(false);
                  onOpenCameraScanner();
                }}
                className="w-full h-11 rounded-xl bg-[#0B6B46] text-white text-[14px] font-semibold flex items-center justify-center gap-2"
              >
                <ScanBarcode className="w-4 h-4" />
                <span>{t.openCameraScan}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
