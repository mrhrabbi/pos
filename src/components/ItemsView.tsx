import { useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  AlertCircle,
  Camera,
  Lock,
  Pencil,
  Plus,
  Printer,
  RefreshCw,
  ScanBarcode,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { BD_BRANDS, getBrandMeta } from '../data/brands';
import {
  CATEGORIES,
  STRINGS,
  UNIT_OPTIONS,
  formatCurrency,
  getCategoryLabel,
  toLocalDigits,
} from '../i18n';
import type { BrandId, CategoryId, Language, Product, SerialUnit } from '../types';
import { generateEan13Barcode } from '../utils/barcode';
import { compressImageFile } from '../utils/image';
import { BarcodePrintModal } from './BarcodePrintModal';
import { BarcodeScannerModal } from './BarcodeScannerModal';
import { BarcodeSvg } from './BarcodeSvg';
import { BrandBadge } from './BrandBadge';
import { ProductThumb } from './ProductThumb';

interface ItemsViewProps {
  lang: Language;
  products: Product[];
  serials: SerialUnit[];
  onSaveProduct: (product: Product) => void;
  onDeleteProduct: (productId: string) => void;
  onPrintSerials: (product: Product, serialCodes: string[]) => void;
}

const EDITABLE_CATEGORIES = CATEGORIES.filter(
  (c): c is { id: Exclude<CategoryId, 'all'>; bn: string; en: string } =>
    c.id !== 'all'
);

export function ItemsView({
  lang,
  products,
  serials,
  onSaveProduct,
  onDeleteProduct,
  onPrintSerials,
}: ItemsViewProps) {
  const t = STRINGS[lang];
  const [query, setQuery] = useState('');
  const [editing, setEditing] = useState<Product | 'new' | null>(null);
  const [printingProduct, setPrintingProduct] = useState<Product | null>(null);

  const availableSerialsByProduct = useMemo(() => {
    const map = new Map<string, string[]>();
    for (const s of serials) {
      if (s.status !== 'available') continue;
      const list = map.get(s.productId);
      if (list) list.push(s.serialCode);
      else map.set(s.productId, [s.serialCode]);
    }
    return map;
  }, [serials]);

  const existingBarcodes = useMemo(
    () => products.map((p) => p.barcode),
    [products]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return products;
    return products.filter((p) => {
      const brand = getBrandMeta(p.brandId);
      return (
        p.nameBn.toLowerCase().includes(q) ||
        p.nameEn.toLowerCase().includes(q) ||
        p.barcode.toLowerCase().includes(q) ||
        brand.bn.toLowerCase().includes(q) ||
        brand.en.toLowerCase().includes(q)
      );
    });
  }, [products, query]);

  return (
    <div className="pb-20 px-3 pt-3 space-y-3">
      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          <Search
            className="w-[17px] h-[17px] text-[#6B756F] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.searchPlaceholder}
            aria-label={t.searchPlaceholder}
            className="w-full h-11 pl-9 pr-3 rounded-xl bg-white border border-[#E2E5DF] text-[14.5px] text-[#111814] placeholder:text-[#8A948D] focus:outline-none focus:border-[#0B6B46] [&::-webkit-search-cancel-button]:hidden"
          />
        </div>
        <button
          type="button"
          onClick={() => setEditing('new')}
          className="h-11 px-3.5 rounded-xl bg-[#0B6B46] hover:bg-[#085437] active:scale-[0.98] text-white text-[13.5px] font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-all"
        >
          <Plus className="w-4 h-4" strokeWidth={2.5} />
          <span>{t.addItem}</span>
        </button>
      </div>

      <div className="text-[12.5px] text-[#5B655F] px-0.5">
        {t.itemsCount(filtered.length)}
      </div>

      <div className="bg-white border border-[#E2E5DF] rounded-2xl overflow-hidden divide-y divide-[#ECEFE9]">
        {filtered.map((product) => {
          const name = lang === 'bn' ? product.nameBn : product.nameEn;
          const unit = lang === 'bn' ? product.unitBn : product.unitEn;
          const brand = getBrandMeta(product.brandId);
          return (
            <div
              key={product.id}
              className="px-3 py-2.5 flex items-center gap-2.5"
            >
              <div className="w-11 h-11 rounded-lg overflow-hidden bg-[#F3F4F1] shrink-0">
                <ProductThumb
                  src={product.imageUrl}
                  artwork={product.artwork}
                  alt={name}
                />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5 min-w-0">
                  <BrandBadge brandId={product.brandId} size="xs" />
                  <p className="text-[14px] font-semibold text-[#111814] truncate">
                    {name}
                  </p>
                </div>
                <p className="text-[11.5px] text-[#5B655F] flex items-center gap-1 flex-wrap mt-0.5">
                  <span className="truncate max-w-[78px]">{brand[lang]}</span>
                  <span aria-hidden="true">·</span>
                  <span>{getCategoryLabel(product.category, lang)}</span>
                  <span aria-hidden="true">·</span>
                  <span
                    className={
                      product.stock <= 5 ? 'text-[#B42318] font-semibold' : ''
                    }
                  >
                    {t.stock} {toLocalDigits(product.stock, lang)}
                  </span>
                </p>
                <p className="text-[11.5px] tabular-nums mt-0.5 flex items-center gap-1.5 text-[#525D56]">
                  <span>
                    {t.buyShort} {formatCurrency(product.costPrice, lang)}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-bold text-[#0B6B46]">
                    {t.sellShort} {formatCurrency(product.price, lang)}/{unit}
                  </span>
                  {(availableSerialsByProduct.get(product.id)?.length ?? 0) > 0 && (
                    <>
                      <span aria-hidden="true">·</span>
                      <button
                        type="button"
                        onClick={() =>
                          onPrintSerials(
                            product,
                            availableSerialsByProduct.get(product.id) ?? []
                          )
                        }
                        className="font-semibold text-[#111814] underline decoration-[#0B6B46]/50"
                      >
                        {t.availableSerials(
                          availableSerialsByProduct.get(product.id)?.length ?? 0
                        )}
                      </button>
                    </>
                  )}
                </p>
              </div>
              <div className="flex items-center shrink-0">
                <button
                  type="button"
                  onClick={() => setPrintingProduct(product)}
                  aria-label={`${t.printBarcode}: ${name}`}
                  title={t.printBarcode}
                  className="w-9 h-9 rounded-xl flex items-center justify-center text-[#525D56] hover:bg-[#F3F4F1] hover:text-[#0B6B46]"
                >
                  <Printer className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setEditing(product)}
                  aria-label={`${t.editItem}: ${name}`}
                  className="w-9 h-9 rounded-xl flex items-center justify-center text-[#525D56] hover:bg-[#F3F4F1] hover:text-[#111814]"
                >
                  <Pencil className="w-4 h-4" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {editing && (
        <ProductFormSheet
          lang={lang}
          existingBarcodes={existingBarcodes}
          initial={editing === 'new' ? undefined : editing}
          onClose={() => setEditing(null)}
          onOpenPrint={(prod) => setPrintingProduct(prod)}
          onSave={(prod) => {
            onSaveProduct(prod);
            setEditing(null);
          }}
          onDelete={(id) => {
            onDeleteProduct(id);
            setEditing(null);
          }}
        />
      )}

      {printingProduct && (
        <BarcodePrintModal
          lang={lang}
          product={printingProduct}
          onClose={() => setPrintingProduct(null)}
        />
      )}
    </div>
  );
}

interface ProductFormSheetProps {
  lang: Language;
  existingBarcodes: string[];
  initial?: Product;
  onClose: () => void;
  onOpenPrint: (product: Product) => void;
  onSave: (product: Product) => void;
  onDelete: (productId: string) => void;
}

function ProductFormSheet({
  lang,
  existingBarcodes,
  initial,
  onClose,
  onOpenPrint,
  onSave,
  onDelete,
}: ProductFormSheetProps) {
  const t = STRINGS[lang];
  const fileRef = useRef<HTMLInputElement>(null);

  const [nameBn, setNameBn] = useState(initial?.nameBn ?? '');
  const [nameEn, setNameEn] = useState(initial?.nameEn ?? '');
  const [brandId, setBrandId] = useState<BrandId>(initial?.brandId ?? 'pran');
  const [category, setCategory] = useState<Exclude<CategoryId, 'all'>>(
    initial?.category ?? 'staples'
  );
  const [costPrice, setCostPrice] = useState(
    initial ? String(initial.costPrice) : ''
  );
  const [price, setPrice] = useState(initial ? String(initial.price) : '');
  const autoStock = initial ? initial.stock : 0;
  const [barcode, setBarcode] = useState(
    () => initial?.barcode || generateEan13Barcode(existingBarcodes)
  );
  const [unitIndex, setUnitIndex] = useState(() => {
    if (!initial) return 0;
    const idx = UNIT_OPTIONS.findIndex(
      (u) => u.bn === initial.unitBn || u.en === initial.unitEn
    );
    return idx >= 0 ? idx : 0;
  });
  const [imageUrl, setImageUrl] = useState<string | undefined>(initial?.imageUrl);
  const [error, setError] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [scanOpen, setScanOpen] = useState(false);

  const numericCost = Math.max(0, Number(costPrice) || 0);
  const numericSell = Math.max(0, Number(price) || 0);
  const profit = numericSell - numericCost;
  const marginPct =
    numericCost > 0 && numericSell > 0
      ? Math.round((profit / numericCost) * 100)
      : 0;

  const currentUnit = UNIT_OPTIONS[unitIndex] ?? UNIT_OPTIONS[0];

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageFile(file);
      setImageUrl(dataUrl);
    } catch {
      // Ignore unreadable image selection
    } finally {
      e.target.value = '';
    }
  };

  const buildDraftProduct = (): Product => ({
    id: initial?.id ?? `p-${Date.now()}`,
    nameBn: nameBn.trim() || nameEn.trim() || t.storeName,
    nameEn: nameEn.trim() || nameBn.trim() || t.storeName,
    brandId,
    category,
    costPrice: Math.max(0, Math.round(Number(costPrice) || 0)),
    price: Math.max(0, Math.round(Number(price) || 0)),
    barcode: barcode.trim() || generateEan13Barcode(existingBarcodes),
    unitBn: currentUnit.bn,
    unitEn: currentUnit.en,
    stock: autoStock,
    imageUrl,
    artwork: initial?.artwork ?? 'generic',
  });

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const sellVal = Number(price);
    const trimmedBn = nameBn.trim();
    const trimmedEn = nameEn.trim();
    if ((!trimmedBn && !trimmedEn) || !Number.isFinite(sellVal) || sellVal <= 0) {
      setError(true);
      return;
    }
    onSave(buildDraftProduct());
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center no-print"
      role="dialog"
      aria-modal="true"
      aria-label={initial ? t.editItem : t.addItem}
    >
      <button
        type="button"
        aria-label={t.close}
        onClick={onClose}
        className="absolute inset-0 bg-black/45 backdrop-blur-[1.5px] animate-fade-in"
      />

      <form
        onSubmit={handleSubmit}
        noValidate
        className="relative w-full max-w-[430px] max-h-[92dvh] bg-white rounded-t-3xl flex flex-col animate-sheet-up overflow-hidden"
      >
        <div className="pt-2.5 pb-1 flex justify-center shrink-0">
          <div className="w-10 h-1 rounded-full bg-[#CFD5CE]" />
        </div>

        <div className="flex items-center justify-between px-4 pb-3 border-b border-[#E6E9E4] shrink-0">
          <h2 className="text-[18px] font-bold text-[#111814]">
            {initial ? t.editItem : t.addItem}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="w-10 h-10 flex items-center justify-center rounded-xl text-[#525D56] hover:bg-[#F3F4F1]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
          <div className="flex items-center gap-3.5">
            <div className="w-16 h-16 rounded-xl overflow-hidden bg-[#F3F4F1] border border-[#E2E5DF] shrink-0">
              <ProductThumb
                src={imageUrl}
                artwork={initial?.artwork ?? 'generic'}
                alt={nameBn || nameEn || t.productImage}
              />
            </div>
            <div className="space-y-1.5">
              <p className="text-[12.5px] font-semibold text-[#3F4A43]">
                {t.productImage}
              </p>
              <div className="flex items-center gap-2">
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="h-9 px-3 rounded-lg bg-[#F3F5F2] border border-[#DCE0D9] text-[12.5px] font-semibold text-[#111814] flex items-center gap-1.5"
                >
                  <Camera className="w-3.5 h-3.5" />
                  <span>{imageUrl ? t.changePhoto : t.uploadPhoto}</span>
                </button>
                {imageUrl && (
                  <button
                    type="button"
                    onClick={() => setImageUrl(undefined)}
                    className="h-9 px-2.5 rounded-lg text-[12.5px] font-semibold text-[#B42318]"
                  >
                    {t.removePhoto}
                  </button>
                )}
              </div>
            </div>
          </div>

          <div>
            <span className="block text-[13px] font-semibold text-[#3F4A43] mb-1.5">
              {t.brand}
            </span>
            <div className="grid grid-cols-4 gap-1.5 max-h-[168px] overflow-y-auto p-0.5">
              {BD_BRANDS.map((brand) => {
                const selected = brandId === brand.id;
                return (
                  <button
                    key={brand.id}
                    type="button"
                    onClick={() => setBrandId(brand.id)}
                    aria-pressed={selected}
                    className={`flex flex-col items-center justify-center gap-1 py-2 px-1 rounded-xl border text-center transition-colors ${
                      selected
                        ? 'border-[#0B6B46] bg-[#EFFAF4] ring-1 ring-[#0B6B46]'
                        : 'border-[#E2E5DF] bg-[#FAFBF9] hover:bg-white'
                    }`}
                  >
                    <BrandBadge brandId={brand.id} size="sm" />
                    <span className="text-[10.5px] leading-tight font-semibold text-[#111814] line-clamp-1 w-full">
                      {brand[lang]}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label
                htmlFor="item-name-bn"
                className="block text-[13px] font-semibold text-[#3F4A43] mb-1"
              >
                {t.nameBn}
              </label>
              <input
                id="item-name-bn"
                type="text"
                value={nameBn}
                onChange={(e) => {
                  setNameBn(e.target.value);
                  if (error) setError(false);
                }}
                className="w-full h-11 px-3 rounded-xl bg-[#F6F7F5] border border-[#DCE0D9] text-[14.5px] text-[#111814] focus:outline-none focus:bg-white focus:border-[#0B6B46]"
              />
            </div>
            <div>
              <label
                htmlFor="item-name-en"
                className="block text-[13px] font-semibold text-[#3F4A43] mb-1"
              >
                {t.nameEn}
              </label>
              <input
                id="item-name-en"
                type="text"
                value={nameEn}
                onChange={(e) => {
                  setNameEn(e.target.value);
                  if (error) setError(false);
                }}
                className="w-full h-11 px-3 rounded-xl bg-[#F6F7F5] border border-[#DCE0D9] text-[14.5px] text-[#111814] focus:outline-none focus:bg-white focus:border-[#0B6B46]"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label
                htmlFor="item-cost"
                className="block text-[13px] font-semibold text-[#3F4A43] mb-1"
              >
                {t.costPrice}
              </label>
              <input
                id="item-cost"
                type="number"
                inputMode="numeric"
                min="0"
                value={costPrice}
                onChange={(e) => setCostPrice(e.target.value)}
                placeholder="0"
                className="w-full h-11 px-3 rounded-xl bg-[#F6F7F5] border border-[#DCE0D9] text-[15px] font-semibold text-[#111814] tabular-nums focus:outline-none focus:bg-white focus:border-[#0B6B46]"
              />
            </div>
            <div>
              <label
                htmlFor="item-price"
                className="block text-[13px] font-semibold text-[#3F4A43] mb-1"
              >
                {t.sellingPrice}
              </label>
              <input
                id="item-price"
                type="number"
                inputMode="numeric"
                min="1"
                value={price}
                onChange={(e) => {
                  setPrice(e.target.value);
                  if (error) setError(false);
                }}
                placeholder="0"
                className="w-full h-11 px-3 rounded-xl bg-[#F6F7F5] border border-[#DCE0D9] text-[15px] font-semibold text-[#0B6B46] tabular-nums focus:outline-none focus:bg-white focus:border-[#0B6B46]"
              />
            </div>
          </div>

          {numericSell > 0 && costPrice.trim() !== '' && (
            <div
              className={`text-[12.5px] font-semibold px-3 py-2 rounded-xl flex items-center justify-between ${
                profit >= 0
                  ? 'bg-[#E8F6EE] text-[#0B6B46]'
                  : 'bg-[#FEF3F2] text-[#B42318]'
              }`}
            >
              <span>{profit >= 0 ? t.profitLabel : t.lossLabel}</span>
              <span className="tabular-nums">
                {profit >= 0 ? '+' : ''}
                {formatCurrency(profit, lang)}
                {numericCost > 0
                  ? ` (${toLocalDigits(marginPct, lang)}%)`
                  : ''}
              </span>
            </div>
          )}

          <div className="grid grid-cols-3 gap-2">
            <div>
              <label
                htmlFor="item-category"
                className="block text-[12.5px] font-semibold text-[#3F4A43] mb-1"
              >
                {t.category}
              </label>
              <select
                id="item-category"
                value={category}
                onChange={(e) =>
                  setCategory(e.target.value as Exclude<CategoryId, 'all'>)
                }
                className="w-full h-10 px-2 rounded-xl bg-[#F6F7F5] border border-[#DCE0D9] text-[13px] text-[#111814] focus:outline-none focus:bg-white focus:border-[#0B6B46]"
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
                htmlFor="item-unit"
                className="block text-[12.5px] font-semibold text-[#3F4A43] mb-1"
              >
                {t.unit}
              </label>
              <select
                id="item-unit"
                value={unitIndex}
                onChange={(e) => setUnitIndex(Number(e.target.value))}
                className="w-full h-10 px-2 rounded-xl bg-[#F6F7F5] border border-[#DCE0D9] text-[13px] text-[#111814] focus:outline-none focus:bg-white focus:border-[#0B6B46]"
              >
                {UNIT_OPTIONS.map((u, idx) => (
                  <option key={u.en} value={idx}>
                    {lang === 'bn' ? u.bn : u.en}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <span className="flex items-center gap-1 text-[12.5px] font-semibold text-[#3F4A43] mb-1">
                <span>{t.stock}</span>
                <span className="px-1 py-0.2 rounded bg-[#EFFAF4] text-[#0B6B46] text-[9.5px] font-bold">
                  {t.stockAutoBadge}
                </span>
              </span>
              <div
                aria-readonly="true"
                className="w-full h-10 px-2.5 rounded-xl bg-[#ECEFE9] border border-[#DCE0D9] text-[14px] font-bold text-[#525D56] tabular-nums flex items-center justify-between"
              >
                <span>{toLocalDigits(autoStock, lang)}</span>
                <Lock className="w-3.5 h-3.5 text-[#8A948D]" />
              </div>
            </div>
          </div>

          <p className="text-[11.5px] text-[#5B655F] flex items-center gap-1.5 -mt-2 px-0.5">
            <Lock className="w-3 h-3 shrink-0 text-[#0B6B46]" />
            <span>{initial ? t.stockAutoEditHint : t.stockNewZeroHint}</span>
          </p>

          <div className="p-3 rounded-2xl bg-[#F8F9F7] border border-[#E2E5DF] space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="item-barcode"
                className="text-[13px] font-semibold text-[#111814]"
              >
                {t.barcode}
              </label>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setBarcode(generateEan13Barcode(existingBarcodes))}
                  className="h-7 px-2 rounded-lg bg-white border border-[#DCE0D9] text-[11.5px] font-semibold text-[#3F4A43] flex items-center gap-1"
                >
                  <RefreshCw className="w-3 h-3" />
                  <span>{t.regenerateBarcode}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setScanOpen(true)}
                  className="h-7 px-2 rounded-lg bg-[#0B6B46] text-white text-[11.5px] font-semibold flex items-center gap-1"
                >
                  <ScanBarcode className="w-3 h-3" />
                  <span>{t.scanBarcode}</span>
                </button>
              </div>
            </div>

            <input
              id="item-barcode"
              type="text"
              value={barcode}
              onChange={(e) => setBarcode(e.target.value)}
              className="w-full h-10 px-3 rounded-xl bg-white border border-[#DCE0D9] text-[14px] font-mono text-[#111814] focus:outline-none focus:border-[#0B6B46]"
            />

            <div className="bg-white border border-[#E6E9E4] rounded-xl py-2.5 px-3 flex flex-col items-center gap-2">
              <BarcodeSvg value={barcode || '000000'} height={40} />
              <button
                type="button"
                onClick={() => onOpenPrint(buildDraftProduct())}
                className="h-9 px-3.5 rounded-lg bg-[#111814] text-white text-[12.5px] font-semibold flex items-center gap-1.5"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>{t.printBarcode}</span>
              </button>
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="flex items-center gap-2 text-[13px] font-medium text-[#B42318] bg-[#FEF3F2] border border-[#FECDCA] rounded-xl px-3 py-2.5"
            >
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{t.requiredField}</span>
            </div>
          )}

          {initial && !confirmDelete && (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="w-full h-10 rounded-xl text-[13.5px] font-semibold text-[#B42318] hover:bg-[#FEF3F2] flex items-center justify-center gap-1.5 transition-colors"
            >
              <Trash2 className="w-4 h-4" />
              <span>{t.delete}</span>
            </button>
          )}

          {initial && confirmDelete && (
            <div className="p-3 rounded-xl bg-[#FEF3F2] border border-[#FECDCA] space-y-2.5">
              <p className="text-[13px] font-semibold text-[#B42318] text-center">
                {t.confirmDelete}
              </p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  className="h-9 rounded-lg bg-white border border-[#DCE0D9] text-[13px] font-semibold text-[#111814]"
                >
                  {t.cancel}
                </button>
                <button
                  type="button"
                  onClick={() => onDelete(initial.id)}
                  className="h-9 rounded-lg bg-[#B42318] text-white text-[13px] font-semibold"
                >
                  {t.delete}
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="p-4 bg-[#F8F9F7] border-t border-[#E6E9E4] shrink-0">
          <button
            type="submit"
            className="w-full h-12 rounded-xl bg-[#0B6B46] hover:bg-[#085437] active:scale-[0.98] text-white text-[15.5px] font-semibold transition-all"
          >
            {t.save}
          </button>
        </div>
      </form>

      {scanOpen && (
        <BarcodeScannerModal
          lang={lang}
          onClose={() => setScanOpen(false)}
          onDetected={(code) => {
            setBarcode(code);
            setScanOpen(false);
          }}
        />
      )}
    </div>
  );
}
