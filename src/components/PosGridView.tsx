import { useMemo, useState } from 'react';
import { Minus, Search, X } from 'lucide-react';
import { CATEGORIES, STRINGS, formatCurrency, toLocalDigits } from '../i18n';
import type { CategoryId, Language, Product } from '../types';
import { ProductThumb } from './ProductThumb';

interface PosGridViewProps {
  lang: Language;
  products: Product[];
  cartQuantities: Record<string, number>;
  onIncrement: (product: Product) => void;
  onDecrement: (productId: string) => void;
  hasCartItems: boolean;
}

export function PosGridView({
  lang,
  products,
  cartQuantities,
  onIncrement,
  onDecrement,
  hasCartItems,
}: PosGridViewProps) {
  const t = STRINGS[lang];
  const [query, setQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<CategoryId>('all');

  const filteredProducts = useMemo(() => {
    const q = query.trim().toLowerCase();
    return products.filter((p) => {
      if (activeCategory !== 'all' && p.category !== activeCategory) {
        return false;
      }
      if (!q) return true;
      return (
        p.nameBn.toLowerCase().includes(q) ||
        p.nameEn.toLowerCase().includes(q)
      );
    });
  }, [products, query, activeCategory]);

  return (
    <div className={hasCartItems ? 'pb-36' : 'pb-20'}>
      <div className="px-3 pt-3 pb-2 space-y-2.5">
        <div className="relative">
          <Search
            className="w-[17px] h-[17px] text-[#6B756F] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.searchPlaceholder}
            aria-label={t.searchPlaceholder}
            className="w-full h-11 pl-10 pr-10 rounded-xl bg-white border border-[#E2E5DF] text-[15px] text-[#111814] placeholder:text-[#8A948D] focus:outline-none focus:border-[#0B6B46] focus:ring-2 focus:ring-[#0B6B46]/15 transition-colors [&::-webkit-search-cancel-button]:hidden"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label={t.clearSearch}
              className="absolute right-0.5 top-0.5 w-10 h-10 flex items-center justify-center rounded-xl text-[#5B655F] hover:text-[#111814]"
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
                className={`h-9 px-3.5 rounded-lg text-[13px] font-semibold whitespace-nowrap shrink-0 transition-colors ${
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

        <div className="flex items-center gap-1.5 text-[12.5px] text-[#5B655F] px-0.5">
          <span>{t.itemsCount(filteredProducts.length)}</span>
          <span aria-hidden="true">·</span>
          <span>{t.tapToAdd}</span>
        </div>
      </div>

      {filteredProducts.length === 0 ? (
        <div className="px-6 py-16 text-center">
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
        <div className="grid grid-cols-4 gap-1.5 px-2.5">
          {filteredProducts.map((product) => {
            const qty = cartQuantities[product.id] ?? 0;
            const name = lang === 'bn' ? product.nameBn : product.nameEn;
            const unit = lang === 'bn' ? product.unitBn : product.unitEn;
            const outOfStock = product.stock <= 0;

            return (
              <div
                key={product.id}
                className={`relative rounded-xl border transition-colors duration-150 ${
                  qty > 0
                    ? 'border-[#0B6B46] bg-[#F1FAF5] ring-1 ring-[#0B6B46]'
                    : 'border-[#E3E6E0] bg-white'
                } ${outOfStock ? 'opacity-60' : ''}`}
              >
                <button
                  type="button"
                  disabled={outOfStock}
                  onClick={() => onIncrement(product)}
                  aria-label={`${name} ${formatCurrency(product.price, lang)}`}
                  className="w-full h-full flex flex-col p-1 text-left rounded-xl active:scale-[0.96] transition-transform duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B6B46] disabled:cursor-not-allowed"
                >
                  <div className="relative w-full aspect-square rounded-lg overflow-hidden bg-[#F3F4F1]">
                    <ProductThumb
                      src={product.imageUrl}
                      artwork={product.artwork}
                      alt={name}
                    />
                    {outOfStock && (
                      <div className="absolute inset-0 bg-white/75 flex items-center justify-center">
                        <span className="text-[10px] font-bold text-[#B42318]">
                          {t.outOfStock}
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="pt-1.5 px-0.5 pb-0.5 flex flex-col flex-1 w-full min-w-0">
                    <span className="text-[11px] leading-[1.22] font-semibold text-[#111814] line-clamp-2 break-words">
                      {name}
                    </span>
                    <div className="mt-auto pt-1 flex items-baseline justify-between gap-0.5 w-full min-w-0">
                      <span className="text-[12px] leading-none font-bold text-[#0B6B46] tabular-nums shrink-0">
                        {formatCurrency(product.price, lang)}
                      </span>
                      <span className="text-[9.5px] leading-none text-[#6B756F] truncate">
                        {unit}
                      </span>
                    </div>
                  </div>
                </button>

                {qty > 0 && (
                  <>
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute top-1.5 right-1.5 min-w-[20px] h-[20px] px-1 rounded-md bg-[#0B6B46] text-white text-[11px] font-bold flex items-center justify-center tabular-nums leading-none shadow-xs"
                    >
                      {toLocalDigits(qty, lang)}
                    </span>
                    <button
                      type="button"
                      onClick={() => onDecrement(product.id)}
                      aria-label={`Remove one ${name}`}
                      className="absolute top-1.5 left-1.5 w-[22px] h-[22px] rounded-md bg-white/95 border border-[#CBD3CE] text-[#111814] flex items-center justify-center shadow-xs active:scale-90 transition-transform"
                    >
                      <Minus className="w-3 h-3" strokeWidth={2.6} />
                    </button>
                  </>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
