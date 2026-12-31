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
import { STRINGS, formatCurrency, toLocalDigits } from '../i18n';
import type { CartItem, Language, Product, UserProfile } from '../types';
import { BrandBadge } from './BrandBadge';
import { ProductThumb } from './ProductThumb';

interface PosGridViewProps {
  lang: Language;
  currentUser: string;
  userProfile?: UserProfile;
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
  onOpenProfile?: () => void;
}

export function PosGridView({
  lang,
  currentUser,
  userProfile,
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
  onOpenProfile,
}: PosGridViewProps) {
  const t = STRINGS[lang];
  const [nameQuery, setNameQuery] = useState('');
  const [barcodeInput, setBarcodeInput] = useState('');
  const [scannerSheetOpen, setScannerSheetOpen] = useState(false);

  const trimmedQuery = nameQuery.trim().toLowerCase();

  // Only compute matching products when the user actively searches by name
  const searchMatches = useMemo(() => {
    if (!trimmedQuery) return [];
    return products
      .filter((p) => {
        const brand = getBrandMeta(p.brandId);
        return (
          p.nameBn.toLowerCase().includes(trimmedQuery) ||
          p.nameEn.toLowerCase().includes(trimmedQuery) ||
          p.barcode.toLowerCase().includes(trimmedQuery) ||
          brand.bn.toLowerCase().includes(trimmedQuery) ||
          brand.en.toLowerCase().includes(trimmedQuery)
        );
      })
      .slice(0, 12);
  }, [products, trimmedQuery]);

  const handleManualBarcode = (e: FormEvent) => {
    e.preventDefault();
    const cleaned = barcodeInput.trim();
    if (!cleaned) return;
    onBarcodeSubmit(cleaned);
    setBarcodeInput('');
  };

  const handleAddFromSearch = (product: Product) => {
    if (product.stock <= 0) return;
    onIncrement(product);
    setNameQuery('');
  };

  const totalCount = cartItems.reduce((sum, i) => sum + i.quantity, 0);
  const displayName = userProfile?.displayName?.trim() || currentUser;

  return (
    <div className={totalCount > 0 ? 'pb-36' : 'pb-20'}>
      <div className="px-3 pt-2.5 pb-2 space-y-2.5">
        {/* Cashier info & USB scanner status */}
        <div className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl bg-white border border-[#E2E5DF]">
          <button
            type="button"
            onClick={onOpenProfile}
            className="flex items-center gap-2 text-[13px] font-semibold text-[#111814] min-w-0 hover:opacity-80 transition-opacity"
          >
            {userProfile?.photoDataUrl ? (
              <img
                src={userProfile.photoDataUrl}
                alt={displayName}
                className="w-6 h-6 rounded-full object-cover border border-[#0B6B46]/30 shrink-0"
              />
            ) : (
              <UserRound className="w-4 h-4 text-[#0B6B46] shrink-0" />
            )}
            <span className="text-[#5B655F] font-normal shrink-0">
              {t.cashier}:
            </span>
            <span className="truncate">{displayName}</span>
          </button>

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

        {/* Store-only sticker toggle */}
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
                storeOnlyMode
                  ? 'bg-[#0B6B46] justify-end'
                  : 'bg-[#CBD2CC] justify-start'
              }`}
              aria-hidden="true"
            >
              <span className="w-4 h-4 rounded-full bg-white shadow-xs" />
            </span>
          </span>
        </button>

        {/* Barcode scan box & manual barcode input */}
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
              className="w-full h-11 pl-9 pr-3 rounded-xl bg-white border border-[#E2E5DF] text-[13.5px] font-mono text-[#111814] placeholder:font-sans placeholder:text-[#8A948D] focus:outline-none focus:border-[#0B6B46] focus:ring-2 focus:ring-[#0B6B46]/15 transition-colors"
            />
          </div>
          <button
            type="submit"
            className="h-11 px-3.5 rounded-xl bg-[#111814] text-white text-[13px] font-semibold whitespace-nowrap shrink-0 active:scale-[0.97] transition-transform"
          >
            {t.addByBarcode}
          </button>
          <button
            type="button"
            onClick={onOpenCameraScanner}
            aria-label={t.scanBarcode}
            className="h-11 px-3.5 rounded-xl bg-[#0B6B46] hover:bg-[#085437] text-white text-[13px] font-semibold flex items-center gap-1 whitespace-nowrap shrink-0 active:scale-[0.97] transition-all"
          >
            <ScanBarcode className="w-4 h-4" />
            <span>{t.scanBarcode}</span>
          </button>
        </form>

        {/* Product Name Search ONLY (no default product catalog displayed) */}
        <div className="relative">
          <div className="relative">
            <Search
              className="w-[16px] h-[16px] text-[#0B6B46] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={nameQuery}
              onChange={(e) => setNameQuery(e.target.value)}
              placeholder={t.posNameSearchPlaceholder}
              aria-label={t.posNameSearchPlaceholder}
              autoComplete="off"
              className="w-full h-11 pl-9 pr-9 rounded-xl bg-white border border-[#DCE0D9] text-[14px] text-[#111814] placeholder:text-[#8A948D] focus:outline-none focus:border-[#0B6B46] focus:ring-2 focus:ring-[#0B6B46]/15 transition-colors [&::-webkit-search-cancel-button]:hidden"
            />
            {nameQuery && (
              <button
                type="button"
                onClick={() => setNameQuery('')}
                aria-label={t.clearSearch}
                className="absolute right-0.5 top-0 w-10 h-11 flex items-center justify-center rounded-xl text-[#5B655F] hover:text-[#111814]"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {!trimmedQuery && (
            <p className="mt-1 px-1 text-[11.5px] text-[#6B756F]">
              {t.posSearchHint}
            </p>
          )}

          {trimmedQuery && (
            <div className="mt-1.5 bg-white border border-[#DCE0D9] rounded-2xl shadow-lg overflow-hidden">
              <div className="px-3 py-1.5 bg-[#F8F9F7] border-b border-[#ECEFE9] flex items-center justify-between text-[11.5px] font-semibold text-[#5B655F]">
                <span>{t.posSearchResultsLabel}</span>
                <span>{t.itemsCount(searchMatches.length)}</span>
              </div>
              {searchMatches.length === 0 ? (
                <p className="px-3 py-5 text-center text-[13px] text-[#6B756F]">
                  {t.posSearchNoMatch}
                </p>
              ) : (
                <div className="divide-y divide-[#ECEFE9] max-h-[260px] overflow-y-auto">
                  {searchMatches.map((product) => {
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
                        onClick={() => handleAddFromSearch(product)}
                        className="w-full px-3 py-2.5 flex items-center gap-2.5 text-left hover:bg-[#F4FBF7] active:bg-[#E8F6EE] disabled:opacity-55 disabled:cursor-not-allowed transition-colors"
                      >
                        <div className="w-9 h-9 rounded-lg overflow-hidden bg-[#F3F4F1] shrink-0">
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
                            <p className="text-[13.5px] font-semibold text-[#111814] truncate">
                              {name}
                            </p>
                          </div>
                          <p className="text-[11px] text-[#5B655F] tabular-nums truncate mt-0.5">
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
                            <span aria-hidden="true"> · </span>
                            <span>{unit}</span>
                          </p>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="text-[13.5px] font-bold text-[#0B6B46] tabular-nums">
                            {formatCurrency(product.price, lang)}
                          </p>
                        </div>
                        <span
                          className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 tabular-nums text-[12px] font-bold ${
                            qty > 0
                              ? 'bg-[#0B6B46] text-white'
                              : 'bg-[#EFFAF4] text-[#0B6B46] border border-[#B7E2C9]'
                          }`}
                        >
                          {qty > 0 ? (
                            toLocalDigits(qty, lang)
                          ) : (
                            <Plus className="w-4 h-4" />
                          )}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Selected / Scanned Cart & Bill List */}
        <section
          aria-label={t.selectedItemsTitle}
          className="bg-white border border-[#DCE0D9] rounded-2xl overflow-hidden"
        >
          <div className="px-3.5 py-2.5 bg-[#F8F9F7] border-b border-[#E6E9E4] flex items-center justify-between gap-2">
            <div className="flex items-baseline gap-1.5 min-w-0">
              <h2 className="text-[14px] font-bold text-[#111814] whitespace-nowrap">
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
            <div className="px-4 py-12 text-center space-y-2">
              <div className="w-12 h-12 mx-auto rounded-2xl bg-[#EFFAF4] text-[#0B6B46] flex items-center justify-center">
                <ScanBarcode className="w-6 h-6" />
              </div>
              <p className="text-[13.5px] font-semibold text-[#3F4A43]">
                {t.emptyCart}
              </p>
              <p className="text-[12.5px] text-[#6B756F] max-w-[260px] mx-auto leading-snug">
                {t.noSelectedItems}
              </p>
            </div>
          ) : (
            <>
              <div className="divide-y divide-[#ECEFE9]">
                {cartItems.map(({ product, quantity, serialCodes }) => {
                  const name = lang === 'bn' ? product.nameBn : product.nameEn;
                  const unit = lang === 'bn' ? product.unitBn : product.unitEn;
                  const lineTotal = product.price * quantity;
                  return (
                    <div
                      key={product.id}
                      className="px-3 py-2.5 flex items-center gap-2"
                    >
                      <div className="flex-1 min-w-0">
                        <p className="text-[14px] font-semibold text-[#111814] truncate">
                          {name}
                        </p>
                        <p className="text-[12px] text-[#5B655F] tabular-nums">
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
                          className="w-8 h-8 rounded-lg bg-[#F2F4F0] border border-[#E1E5DE] flex items-center justify-center text-[#111814] active:scale-90 transition-transform"
                        >
                          <Minus className="w-3.5 h-3.5" strokeWidth={2.4} />
                        </button>
                        <span className="w-6 text-center text-[14px] font-bold text-[#111814] tabular-nums">
                          {toLocalDigits(quantity, lang)}
                        </span>
                        <button
                          type="button"
                          onClick={() => onIncrement(product)}
                          aria-label={`Increase ${name}`}
                          className="w-8 h-8 rounded-lg bg-[#0B6B46] text-white flex items-center justify-center active:scale-90 transition-transform"
                        >
                          <Plus className="w-3.5 h-3.5" strokeWidth={2.4} />
                        </button>
                      </div>

                      <span className="w-[62px] text-right text-[14px] font-bold text-[#0B6B46] tabular-nums shrink-0">
                        {formatCurrency(lineTotal, lang)}
                      </span>

                      <button
                        type="button"
                        onClick={() => onRemoveItem(product.id)}
                        aria-label={`${t.removeItem} ${name}`}
                        className="w-8 h-8 rounded-lg flex items-center justify-center text-[#8A948D] hover:text-[#B42318] hover:bg-[#FEF3F2] shrink-0"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  );
                })}
              </div>

              <div className="px-3.5 py-2.5 bg-[#EFFAF4] border-t border-[#CBEAD8] flex items-center justify-between text-[14.5px] font-bold">
                <span className="text-[#1D2620]">{t.subtotal}</span>
                <span className="text-[#0B6B46] tabular-nums text-[16.5px]">
                  {formatCurrency(cartSubtotal, lang)}
                </span>
              </div>
            </>
          )}
        </section>
      </div>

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
