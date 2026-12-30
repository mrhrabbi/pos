import { useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { AlertCircle, Camera, Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import {
  CATEGORIES,
  STRINGS,
  UNIT_OPTIONS,
  formatCurrency,
  getCategoryLabel,
  toLocalDigits,
} from '../i18n';
import type { CategoryId, Language, Product } from '../types';
import { compressImageFile } from '../utils/image';
import { ProductThumb } from './ProductThumb';

interface ItemsViewProps {
  lang: Language;
  products: Product[];
  onSaveProduct: (product: Product) => void;
  onDeleteProduct: (productId: string) => void;
}

const EDITABLE_CATEGORIES = CATEGORIES.filter(
  (c): c is { id: Exclude<CategoryId, 'all'>; bn: string; en: string } =>
    c.id !== 'all'
);

export function ItemsView({
  lang,
  products,
  onSaveProduct,
  onDeleteProduct,
}: ItemsViewProps) {
  const t = STRINGS[lang];
  const [query, setQuery] = useState('');
  const [editing, setEditing] = useState<Product | 'new' | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return products;
    return products.filter(
      (p) =>
        p.nameBn.toLowerCase().includes(q) ||
        p.nameEn.toLowerCase().includes(q)
    );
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
          return (
            <div
              key={product.id}
              className="px-3 py-2.5 flex items-center gap-3"
            >
              <div className="w-11 h-11 rounded-lg overflow-hidden bg-[#F3F4F1] shrink-0">
                <ProductThumb
                  src={product.imageUrl}
                  artwork={product.artwork}
                  alt={name}
                />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-[14.5px] font-semibold text-[#111814] truncate">
                  {name}
                </p>
                <p className="text-[12px] text-[#5B655F] flex items-center gap-1.5 truncate">
                  <span>{getCategoryLabel(product.category, lang)}</span>
                  <span aria-hidden="true">·</span>
                  <span>{unit}</span>
                  <span aria-hidden="true">·</span>
                  <span
                    className={
                      product.stock <= 5 ? 'text-[#B42318] font-semibold' : ''
                    }
                  >
                    {t.stock} {toLocalDigits(product.stock, lang)}
                  </span>
                </p>
              </div>
              <span className="text-[14.5px] font-bold text-[#0B6B46] tabular-nums shrink-0">
                {formatCurrency(product.price, lang)}
              </span>
              <button
                type="button"
                onClick={() => setEditing(product)}
                aria-label={`${t.editItem}: ${name}`}
                className="w-10 h-10 rounded-xl flex items-center justify-center text-[#525D56] hover:bg-[#F3F4F1] hover:text-[#111814] shrink-0"
              >
                <Pencil className="w-4 h-4" />
              </button>
            </div>
          );
        })}
      </div>

      {editing && (
        <ProductFormSheet
          lang={lang}
          initial={editing === 'new' ? undefined : editing}
          onClose={() => setEditing(null)}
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
    </div>
  );
}

interface ProductFormSheetProps {
  lang: Language;
  initial?: Product;
  onClose: () => void;
  onSave: (product: Product) => void;
  onDelete: (productId: string) => void;
}

function ProductFormSheet({
  lang,
  initial,
  onClose,
  onSave,
  onDelete,
}: ProductFormSheetProps) {
  const t = STRINGS[lang];
  const fileRef = useRef<HTMLInputElement>(null);

  const [nameBn, setNameBn] = useState(initial?.nameBn ?? '');
  const [nameEn, setNameEn] = useState(initial?.nameEn ?? '');
  const [category, setCategory] = useState<Exclude<CategoryId, 'all'>>(
    initial?.category ?? 'staples'
  );
  const [price, setPrice] = useState(initial ? String(initial.price) : '');
  const [stock, setStock] = useState(initial ? String(initial.stock) : '20');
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

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const numericPrice = Number(price);
    const trimmedBn = nameBn.trim();
    const trimmedEn = nameEn.trim();
    if ((!trimmedBn && !trimmedEn) || !Number.isFinite(numericPrice) || numericPrice <= 0) {
      setError(true);
      return;
    }
    const unit = UNIT_OPTIONS[unitIndex] ?? UNIT_OPTIONS[0];
    onSave({
      id: initial?.id ?? `p-${Date.now()}`,
      nameBn: trimmedBn || trimmedEn,
      nameEn: trimmedEn || trimmedBn,
      category,
      price: Math.round(numericPrice),
      unitBn: unit.bn,
      unitEn: unit.en,
      stock: Math.max(0, Math.round(Number(stock) || 0)),
      imageUrl,
      artwork: initial?.artwork ?? 'generic',
    });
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
        className="relative w-full max-w-[430px] max-h-[90dvh] bg-white rounded-t-3xl flex flex-col animate-sheet-up overflow-hidden"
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

        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3.5">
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
              className="w-full h-11 px-3 rounded-xl bg-[#F6F7F5] border border-[#DCE0D9] text-[15px] text-[#111814] focus:outline-none focus:bg-white focus:border-[#0B6B46]"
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
              className="w-full h-11 px-3 rounded-xl bg-[#F6F7F5] border border-[#DCE0D9] text-[15px] text-[#111814] focus:outline-none focus:bg-white focus:border-[#0B6B46]"
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label
                htmlFor="item-category"
                className="block text-[13px] font-semibold text-[#3F4A43] mb-1"
              >
                {t.category}
              </label>
              <select
                id="item-category"
                value={category}
                onChange={(e) =>
                  setCategory(e.target.value as Exclude<CategoryId, 'all'>)
                }
                className="w-full h-11 px-3 rounded-xl bg-[#F6F7F5] border border-[#DCE0D9] text-[14.5px] text-[#111814] focus:outline-none focus:bg-white focus:border-[#0B6B46]"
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
                className="block text-[13px] font-semibold text-[#3F4A43] mb-1"
              >
                {t.unit}
              </label>
              <select
                id="item-unit"
                value={unitIndex}
                onChange={(e) => setUnitIndex(Number(e.target.value))}
                className="w-full h-11 px-3 rounded-xl bg-[#F6F7F5] border border-[#DCE0D9] text-[14.5px] text-[#111814] focus:outline-none focus:bg-white focus:border-[#0B6B46]"
              >
                {UNIT_OPTIONS.map((u, idx) => (
                  <option key={u.en} value={idx}>
                    {lang === 'bn' ? u.bn : u.en}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label
                htmlFor="item-price"
                className="block text-[13px] font-semibold text-[#3F4A43] mb-1"
              >
                {t.price}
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
                className="w-full h-11 px-3 rounded-xl bg-[#F6F7F5] border border-[#DCE0D9] text-[15px] font-semibold text-[#111814] tabular-nums focus:outline-none focus:bg-white focus:border-[#0B6B46]"
              />
            </div>
            <div>
              <label
                htmlFor="item-stock"
                className="block text-[13px] font-semibold text-[#3F4A43] mb-1"
              >
                {t.stock}
              </label>
              <input
                id="item-stock"
                type="number"
                inputMode="numeric"
                min="0"
                value={stock}
                onChange={(e) => setStock(e.target.value)}
                className="w-full h-11 px-3 rounded-xl bg-[#F6F7F5] border border-[#DCE0D9] text-[15px] font-semibold text-[#111814] tabular-nums focus:outline-none focus:bg-white focus:border-[#0B6B46]"
              />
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
    </div>
  );
}
