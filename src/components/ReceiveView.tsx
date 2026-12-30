import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  Barcode,
  CheckCircle2,
  Minus,
  Plus,
  Printer,
  ScanBarcode,
  Usb,
  X,
} from 'lucide-react';
import { BD_BRANDS, getBrandMeta } from '../data/brands';
import {
  CATEGORIES,
  STRINGS,
  UNIT_OPTIONS,
  formatCurrency,
  formatTime,
  toLocalDigits,
} from '../i18n';
import type {
  BrandId,
  CategoryId,
  Language,
  Product,
  ReceiveRecord,
} from '../types';
import { playScanBeep } from '../utils/audio';
import { BarcodeScannerModal } from './BarcodeScannerModal';
import { BarcodeSvg } from './BarcodeSvg';
import { BrandBadge } from './BrandBadge';
import { ProductThumb } from './ProductThumb';

interface ReceiveViewProps {
  lang: Language;
  currentUser: string;
  products: Product[];
  receives: ReceiveRecord[];
  scannerConnected: boolean;
  onReceiveExisting: (payload: {
    productId: string;
    quantity: number;
    costPrice: number;
    price: number;
    generateSerials: boolean;
  }) => void;
  onReceiveNew: (
    product: Product,
    quantity: number,
    generateSerials: boolean
  ) => void;
  onPrintSerials: (product: Product, serialCodes: string[]) => void;
}

const EDITABLE_CATEGORIES = CATEGORIES.filter(
  (c): c is { id: Exclude<CategoryId, 'all'>; bn: string; en: string } =>
    c.id !== 'all'
);

const QTY_PRESETS = [1, 6, 12, 24];

export function ReceiveView({
  lang,
  currentUser,
  products,
  receives,
  scannerConnected,
  onReceiveExisting,
  onReceiveNew,
  onPrintSerials,
}: ReceiveViewProps) {
  const t = STRINGS[lang];
  const [barcodeInput, setBarcodeInput] = useState('');
  const [scanOpen, setScanOpen] = useState(false);
  const [generateSerials, setGenerateSerials] = useState(true);

  // Selected receive target after scan/lookup
  const [activeBarcode, setActiveBarcode] = useState<string | null>(null);
  const [matchedProduct, setMatchedProduct] = useState<Product | null>(null);

  // Restock existing form
  const [restockQty, setRestockQty] = useState('1');
  const [restockCost, setRestockCost] = useState('');
  const [restockSell, setRestockSell] = useState('');

  // Quick-register new product with supplier barcode
  const [nameBn, setNameBn] = useState('');
  const [nameEn, setNameEn] = useState('');
  const [brandId, setBrandId] = useState<BrandId>('pran');
  const [category, setCategory] = useState<Exclude<CategoryId, 'all'>>('daily');
  const [unitIndex, setUnitIndex] = useState(4); // pcs
  const [newCost, setNewCost] = useState('');
  const [newSell, setNewSell] = useState('');
  const [newQty, setNewQty] = useState('12');
  const [formError, setFormError] = useState(false);

  const openBarcodeTarget = (rawCode: string) => {
    const code = rawCode.trim();
    if (!code) return;
    const found = products.find(
      (p) => p.barcode.trim().toLowerCase() === code.toLowerCase()
    );
    setActiveBarcode(code);
    setFormError(false);

    if (found) {
      playScanBeep(true);
      setMatchedProduct(found);
      setRestockQty('1');
      setRestockCost(String(found.costPrice));
      setRestockSell(String(found.price));
    } else {
      playScanBeep(true);
      setMatchedProduct(null);
      setNameBn('');
      setNameEn('');
      setBrandId('pran');
      setCategory('daily');
      setUnitIndex(4);
      setNewCost('');
      setNewSell('');
      setNewQty('12');
    }
    setBarcodeInput('');
  };

  // Expose a clean lookup trigger via manual form submit
  const handleManualLookup = (e: FormEvent) => {
    e.preventDefault();
    openBarcodeTarget(barcodeInput);
  };

  // Note: App.tsx routes global USB HID barcode scans here via a custom DOM event
  // or direct state; let's listen to 'mir-receive-scan' event so App stays thin.
  useListenReceiveScan(openBarcodeTarget);

  const resetForm = () => {
    setActiveBarcode(null);
    setMatchedProduct(null);
    setFormError(false);
  };

  const handleConfirmExisting = (e: FormEvent) => {
    e.preventDefault();
    if (!matchedProduct) return;
    const qty = Math.max(1, Math.round(Number(restockQty) || 0));
    const cost = Math.max(0, Math.round(Number(restockCost) || 0));
    const sell = Math.max(1, Math.round(Number(restockSell) || matchedProduct.price));
    onReceiveExisting({
      productId: matchedProduct.id,
      quantity: qty,
      costPrice: cost,
      price: sell,
      generateSerials,
    });
    resetForm();
  };

  const handleConfirmNew = (e: FormEvent) => {
    e.preventDefault();
    if (!activeBarcode) return;
    const sellVal = Number(newSell);
    const qtyVal = Math.max(1, Math.round(Number(newQty) || 0));
    const trimmedBn = nameBn.trim();
    const trimmedEn = nameEn.trim();
    if ((!trimmedBn && !trimmedEn) || !Number.isFinite(sellVal) || sellVal <= 0) {
      setFormError(true);
      return;
    }
    const unit = UNIT_OPTIONS[unitIndex] ?? UNIT_OPTIONS[0];
    const prod: Product = {
      id: `p-${Date.now()}`,
      nameBn: trimmedBn || trimmedEn,
      nameEn: trimmedEn || trimmedBn,
      brandId,
      category,
      costPrice: Math.max(0, Math.round(Number(newCost) || 0)),
      price: Math.round(sellVal),
      barcode: activeBarcode,
      unitBn: unit.bn,
      unitEn: unit.en,
      stock: qtyVal,
      artwork: 'generic',
    };
    onReceiveNew(prod, qtyVal, generateSerials);
    resetForm();
  };

  const parsedRestockQty = Math.max(1, Math.round(Number(restockQty) || 1));

  return (
    <div className="pb-20 px-3 pt-2.5 space-y-3">
      <div className="bg-white border border-[#E2E5DF] rounded-2xl p-3.5 space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h1 className="text-[16.5px] font-bold text-[#111814]">
              {t.receiveTitle}
            </h1>
            <p className="text-[12.5px] text-[#5B655F] mt-0.5 leading-snug">
              {t.receiveSubtitle}
            </p>
          </div>
          <span
            className={`inline-flex items-center gap-1 px-2 h-6 rounded-md text-[11px] font-semibold whitespace-nowrap shrink-0 ${
              scannerConnected
                ? 'bg-[#E8F6EE] text-[#0B6B46]'
                : 'bg-[#F3F4F1] text-[#5B655F]'
            }`}
          >
            <Usb className="w-3 h-3" />
            <span>
              {scannerConnected ? t.scannerConnected : t.scannerNotConnected}
            </span>
          </span>
        </div>

        <form onSubmit={handleManualLookup} className="flex items-center gap-1.5">
          <div className="relative flex-1">
            <Barcode
              className="w-[17px] h-[17px] text-[#5B655F] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="text"
              value={barcodeInput}
              onChange={(e) => setBarcodeInput(e.target.value)}
              placeholder={t.receiveBarcodePlaceholder}
              aria-label={t.receiveBarcodePlaceholder}
              autoComplete="off"
              className="w-full h-11 pl-9 pr-3 rounded-xl bg-[#F6F7F5] border border-[#DCE0D9] text-[13.5px] font-mono text-[#111814] placeholder:font-sans placeholder:text-[#8A948D] focus:outline-none focus:bg-white focus:border-[#0B6B46] focus:ring-2 focus:ring-[#0B6B46]/15"
            />
          </div>
          <button
            type="submit"
            className="h-11 px-3 rounded-xl bg-[#111814] text-white text-[13px] font-semibold whitespace-nowrap shrink-0"
          >
            {t.receiveCheckBtn}
          </button>
          <button
            type="button"
            onClick={() => setScanOpen(true)}
            className="h-11 px-3 rounded-xl bg-[#0B6B46] hover:bg-[#085437] text-white text-[13px] font-semibold flex items-center gap-1 whitespace-nowrap shrink-0"
          >
            <ScanBarcode className="w-4 h-4" />
            <span>{t.scanBarcode}</span>
          </button>
        </form>
      </div>

      {activeBarcode && matchedProduct && (
        <form
          onSubmit={handleConfirmExisting}
          className="bg-white border-2 border-[#0B6B46] rounded-2xl p-3.5 space-y-3"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-11 h-11 rounded-lg overflow-hidden bg-[#F3F4F1] shrink-0">
                <ProductThumb
                  src={matchedProduct.imageUrl}
                  artwork={matchedProduct.artwork}
                  alt={lang === 'bn' ? matchedProduct.nameBn : matchedProduct.nameEn}
                />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <BrandBadge brandId={matchedProduct.brandId} size="xs" />
                  <p className="text-[15px] font-bold text-[#111814] truncate">
                    {lang === 'bn' ? matchedProduct.nameBn : matchedProduct.nameEn}
                  </p>
                </div>
                <p className="text-[12px] text-[#5B655F] font-mono">
                  {matchedProduct.barcode} ·{' '}
                  <span className="font-sans text-[#0B6B46] font-semibold">
                    {t.receiveExistingBadge}
                  </span>
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={resetForm}
              aria-label={t.close}
              className="w-8 h-8 rounded-lg flex items-center justify-center text-[#525D56] hover:bg-[#F3F4F1]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex items-center justify-between text-[12.5px] bg-[#F5F7F4] rounded-xl px-3 py-2">
            <span className="text-[#525D56]">
              {t.currentStock}:{' '}
              <strong className="text-[#111814] tabular-nums">
                {toLocalDigits(matchedProduct.stock, lang)}
              </strong>
            </span>
            <span className="text-[#0B6B46] font-bold tabular-nums">
              {t.afterReceiveStock}:{' '}
              {toLocalDigits(matchedProduct.stock + parsedRestockQty, lang)}
            </span>
          </div>

          <div>
            <span className="block text-[12.5px] font-semibold text-[#3F4A43] mb-1.5">
              {t.receiveQty}
            </span>
            <div className="flex items-center gap-1.5">
              <div className="flex items-center border border-[#DCE0D9] rounded-xl overflow-hidden bg-[#F6F7F5]">
                <button
                  type="button"
                  onClick={() =>
                    setRestockQty(String(Math.max(1, parsedRestockQty - 1)))
                  }
                  aria-label="Decrease quantity"
                  className="w-9 h-10 flex items-center justify-center text-[#111814]"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <input
                  type="number"
                  inputMode="numeric"
                  min="1"
                  value={restockQty}
                  onChange={(e) => setRestockQty(e.target.value)}
                  className="w-12 h-10 text-center bg-white text-[15px] font-bold text-[#111814] tabular-nums focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setRestockQty(String(parsedRestockQty + 1))}
                  aria-label="Increase quantity"
                  className="w-9 h-10 flex items-center justify-center text-[#111814]"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="flex-1 grid grid-cols-4 gap-1">
                {QTY_PRESETS.map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setRestockQty(String(n))}
                    className={`h-10 rounded-lg text-[12px] font-semibold tabular-nums transition-colors ${
                      parsedRestockQty === n
                        ? 'bg-[#0B6B46] text-white'
                        : 'bg-[#F3F5F2] text-[#3F4A43]'
                    }`}
                  >
                    +{toLocalDigits(n, lang)}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label
                htmlFor="restock-cost"
                className="block text-[12.5px] font-semibold text-[#3F4A43] mb-1"
              >
                {t.costPrice}
              </label>
              <input
                id="restock-cost"
                type="number"
                inputMode="numeric"
                min="0"
                value={restockCost}
                onChange={(e) => setRestockCost(e.target.value)}
                className="w-full h-10 px-3 rounded-xl bg-[#F6F7F5] border border-[#DCE0D9] text-[14.5px] font-semibold tabular-nums focus:outline-none focus:bg-white focus:border-[#0B6B46]"
              />
            </div>
            <div>
              <label
                htmlFor="restock-sell"
                className="block text-[12.5px] font-semibold text-[#3F4A43] mb-1"
              >
                {t.sellingPrice}
              </label>
              <input
                id="restock-sell"
                type="number"
                inputMode="numeric"
                min="1"
                value={restockSell}
                onChange={(e) => setRestockSell(e.target.value)}
                className="w-full h-10 px-3 rounded-xl bg-[#F6F7F5] border border-[#DCE0D9] text-[14.5px] font-semibold text-[#0B6B46] tabular-nums focus:outline-none focus:bg-white focus:border-[#0B6B46]"
              />
            </div>
          </div>

          <label className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl bg-[#EFFAF4] border border-[#CBEAD8] cursor-pointer">
            <input
              type="checkbox"
              checked={generateSerials}
              onChange={(e) => setGenerateSerials(e.target.checked)}
              className="w-4 h-4 accent-[#0B6B46] shrink-0"
            />
            <span className="text-[12.5px] font-semibold text-[#0B6B46] leading-snug">
              {t.generateSerialsLabel}
            </span>
          </label>

          <button
            type="submit"
            className="w-full h-11 rounded-xl bg-[#0B6B46] hover:bg-[#085437] text-white text-[15px] font-semibold flex items-center justify-center gap-1.5"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>
              {t.receiveConfirm} (+{toLocalDigits(parsedRestockQty, lang)})
            </span>
          </button>
        </form>
      )}

      {activeBarcode && !matchedProduct && (
        <form
          onSubmit={handleConfirmNew}
          noValidate
          className="bg-white border-2 border-[#0B6B46] rounded-2xl p-3.5 space-y-3"
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-[15px] font-bold text-[#111814]">
                {t.receiveNewBadge}
              </p>
              <p className="text-[12px] font-mono text-[#0B6B46] font-semibold">
                {activeBarcode}
              </p>
            </div>
            <button
              type="button"
              onClick={resetForm}
              aria-label={t.close}
              className="w-8 h-8 rounded-lg flex items-center justify-center text-[#525D56] hover:bg-[#F3F4F1]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="bg-[#F8F9F7] border border-[#E6E9E4] rounded-xl py-2 flex justify-center">
            <BarcodeSvg value={activeBarcode} height={34} />
          </div>

          <div>
            <span className="block text-[12.5px] font-semibold text-[#3F4A43] mb-1.5">
              {t.brand}
            </span>
            <div className="grid grid-cols-4 gap-1.5 max-h-[136px] overflow-y-auto p-0.5">
              {BD_BRANDS.map((brand) => {
                const selected = brandId === brand.id;
                return (
                  <button
                    key={brand.id}
                    type="button"
                    onClick={() => setBrandId(brand.id)}
                    aria-pressed={selected}
                    className={`flex flex-col items-center justify-center gap-1 py-1.5 px-1 rounded-xl border text-center transition-colors ${
                      selected
                        ? 'border-[#0B6B46] bg-[#EFFAF4] ring-1 ring-[#0B6B46]'
                        : 'border-[#E2E5DF] bg-[#FAFBF9]'
                    }`}
                  >
                    <BrandBadge brandId={brand.id} size="xs" />
                    <span className="text-[10px] leading-tight font-semibold text-[#111814] line-clamp-1 w-full">
                      {brand[lang]}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label
                htmlFor="rcv-name-bn"
                className="block text-[12px] font-semibold text-[#3F4A43] mb-1"
              >
                {t.nameBn}
              </label>
              <input
                id="rcv-name-bn"
                type="text"
                value={nameBn}
                onChange={(e) => {
                  setNameBn(e.target.value);
                  if (formError) setFormError(false);
                }}
                className="w-full h-10 px-3 rounded-xl bg-[#F6F7F5] border border-[#DCE0D9] text-[14px] focus:outline-none focus:bg-white focus:border-[#0B6B46]"
              />
            </div>
            <div>
              <label
                htmlFor="rcv-name-en"
                className="block text-[12px] font-semibold text-[#3F4A43] mb-1"
              >
                {t.nameEn}
              </label>
              <input
                id="rcv-name-en"
                type="text"
                value={nameEn}
                onChange={(e) => {
                  setNameEn(e.target.value);
                  if (formError) setFormError(false);
                }}
                className="w-full h-10 px-3 rounded-xl bg-[#F6F7F5] border border-[#DCE0D9] text-[14px] focus:outline-none focus:bg-white focus:border-[#0B6B46]"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div>
              <label
                htmlFor="rcv-cost"
                className="block text-[12px] font-semibold text-[#3F4A43] mb-1"
              >
                {t.costPrice}
              </label>
              <input
                id="rcv-cost"
                type="number"
                inputMode="numeric"
                min="0"
                value={newCost}
                onChange={(e) => setNewCost(e.target.value)}
                placeholder="0"
                className="w-full h-10 px-2.5 rounded-xl bg-[#F6F7F5] border border-[#DCE0D9] text-[14px] font-semibold tabular-nums focus:outline-none focus:bg-white focus:border-[#0B6B46]"
              />
            </div>
            <div>
              <label
                htmlFor="rcv-sell"
                className="block text-[12px] font-semibold text-[#3F4A43] mb-1"
              >
                {t.sellingPrice}
              </label>
              <input
                id="rcv-sell"
                type="number"
                inputMode="numeric"
                min="1"
                value={newSell}
                onChange={(e) => {
                  setNewSell(e.target.value);
                  if (formError) setFormError(false);
                }}
                placeholder="0"
                className="w-full h-10 px-2.5 rounded-xl bg-[#F6F7F5] border border-[#DCE0D9] text-[14px] font-semibold text-[#0B6B46] tabular-nums focus:outline-none focus:bg-white focus:border-[#0B6B46]"
              />
            </div>
            <div>
              <label
                htmlFor="rcv-qty"
                className="block text-[12px] font-semibold text-[#3F4A43] mb-1"
              >
                {t.receiveQty}
              </label>
              <input
                id="rcv-qty"
                type="number"
                inputMode="numeric"
                min="1"
                value={newQty}
                onChange={(e) => setNewQty(e.target.value)}
                className="w-full h-10 px-2.5 rounded-xl bg-[#F6F7F5] border border-[#DCE0D9] text-[14px] font-semibold tabular-nums focus:outline-none focus:bg-white focus:border-[#0B6B46]"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label
                htmlFor="rcv-category"
                className="block text-[12px] font-semibold text-[#3F4A43] mb-1"
              >
                {t.category}
              </label>
              <select
                id="rcv-category"
                value={category}
                onChange={(e) =>
                  setCategory(e.target.value as Exclude<CategoryId, 'all'>)
                }
                className="w-full h-10 px-2.5 rounded-xl bg-[#F6F7F5] border border-[#DCE0D9] text-[13.5px] focus:outline-none focus:bg-white focus:border-[#0B6B46]"
              >
                {EDITABLE_CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c[lang]}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label
                htmlFor="rcv-unit"
                className="block text-[12px] font-semibold text-[#3F4A43] mb-1"
              >
                {t.unit}
              </label>
              <select
                id="rcv-unit"
                value={unitIndex}
                onChange={(e) => setUnitIndex(Number(e.target.value))}
                className="w-full h-10 px-2.5 rounded-xl bg-[#F6F7F5] border border-[#DCE0D9] text-[13.5px] focus:outline-none focus:bg-white focus:border-[#0B6B46]"
              >
                {UNIT_OPTIONS.map((u, idx) => (
                  <option key={u.en} value={idx}>
                    {lang === 'bn' ? u.bn : u.en}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {formError && (
            <div
              role="alert"
              className="flex items-center gap-2 text-[12.5px] font-medium text-[#B42318] bg-[#FEF3F2] border border-[#FECDCA] rounded-xl px-3 py-2"
            >
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{t.requiredField}</span>
            </div>
          )}

          <label className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl bg-[#EFFAF4] border border-[#CBEAD8] cursor-pointer">
            <input
              type="checkbox"
              checked={generateSerials}
              onChange={(e) => setGenerateSerials(e.target.checked)}
              className="w-4 h-4 accent-[#0B6B46] shrink-0"
            />
            <span className="text-[12.5px] font-semibold text-[#0B6B46] leading-snug">
              {t.generateSerialsLabel}
            </span>
          </label>

          <button
            type="submit"
            className="w-full h-11 rounded-xl bg-[#0B6B46] hover:bg-[#085437] text-white text-[15px] font-semibold"
          >
            {t.receiveNewAndSave}
          </button>
        </form>
      )}

      <div className="space-y-2">
        <div className="flex items-center justify-between px-0.5 text-[12.5px] text-[#5B655F]">
          <span className="font-semibold text-[#1D2620]">
            {t.recentReceives}
          </span>
          <span>{currentUser}</span>
        </div>

        {receives.length === 0 ? (
          <div className="bg-white border border-[#E2E5DF] rounded-2xl px-5 py-10 text-center">
            <p className="text-[14.5px] font-semibold text-[#1D2620]">
              {t.noReceivesYet}
            </p>
            <p className="mt-1 text-[12.5px] text-[#5B655F]">
              {t.noReceivesHint}
            </p>
          </div>
        ) : (
          <div className="bg-white border border-[#E2E5DF] rounded-2xl overflow-hidden divide-y divide-[#ECEFE9]">
            {receives.map((rec) => {
              const name = lang === 'bn' ? rec.nameBn : rec.nameEn;
              const unit = lang === 'bn' ? rec.unitBn : rec.unitEn;
              const prod = products.find((p) => p.id === rec.productId);
              const brand = prod ? getBrandMeta(prod.brandId) : null;
              return (
                <div
                  key={rec.id}
                  className="px-3 py-2.5 flex items-center justify-between gap-2.5"
                >
                  <div className="min-w-0">
                    <p className="text-[14px] font-semibold text-[#111814] truncate">
                      {name}
                      {brand && brand.id !== 'local' && (
                        <span className="text-[12px] font-normal text-[#5B655F]">
                          {' '}
                          · {brand[lang]}
                        </span>
                      )}
                    </p>
                    <p className="text-[11.5px] text-[#5B655F] font-mono truncate">
                      {rec.barcode}
                    </p>
                    <p className="text-[11.5px] text-[#5B655F] mt-0.5 flex items-center gap-1.5">
                      <span>{formatTime(rec.createdAt, lang)}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-semibold text-[#0B6B46]">
                        {rec.isNewProduct ? t.newProductTag : t.restockedTag}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{rec.receivedBy}</span>
                    </p>
                  </div>
                  <div className="text-right shrink-0 tabular-nums flex flex-col items-end gap-1">
                    <p className="text-[14.5px] font-bold text-[#0B6B46] leading-tight">
                      +{toLocalDigits(rec.quantity, lang)} {unit}
                    </p>
                    <p className="text-[11.5px] text-[#525D56] leading-tight">
                      {t.buyShort} {formatCurrency(rec.costPrice, lang)}
                    </p>
                    {rec.serialCodes && rec.serialCodes.length > 0 && prod && (
                      <button
                        type="button"
                        onClick={() => onPrintSerials(prod, rec.serialCodes!)}
                        className="mt-0.5 inline-flex items-center gap-1 px-2 h-6 rounded-md bg-[#111814] text-white text-[10.5px] font-semibold"
                      >
                        <Printer className="w-3 h-3" />
                        <span>{t.printSerials}</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {scanOpen && (
        <BarcodeScannerModal
          lang={lang}
          onClose={() => setScanOpen(false)}
          onDetected={(code) => {
            setScanOpen(false);
            openBarcodeTarget(code);
          }}
        />
      )}
    </div>
  );
}

function useListenReceiveScan(onCode: (code: string) => void) {
  const ref = useRef(onCode);
  ref.current = onCode;

  useEffect(() => {
    const handler = (e: Event) => {
      const code = (e as CustomEvent<string>).detail;
      if (typeof code === 'string' && code.trim()) {
        ref.current(code);
      }
    };
    window.addEventListener('mir-receive-scan', handler);
    return () => window.removeEventListener('mir-receive-scan', handler);
  }, []);
}
