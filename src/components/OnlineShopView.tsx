import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Search,
  Share2,
  Tag,
  X,
} from 'lucide-react';
import { getBrandMeta } from '../data/brands';
import {
  CATEGORIES,
  STRINGS,
  formatCurrency,
  toLocalDigits,
} from '../i18n';
import type { CategoryId, Language, Offer, Product } from '../types';
import {
  findBestOfferForProduct,
  getActiveOffersForDate,
} from '../utils/offers';
import { BrandBadge } from './BrandBadge';
import { BrandLogo } from './BrandLogo';
import { LanguageToggle } from './LanguageToggle';
import { ProductThumb } from './ProductThumb';

interface OnlineShopViewProps {
  lang: Language;
  todayKey: string;
  products: Product[];
  offers: Offer[];
  isLoggedIn: boolean;
  onChangeLang: (lang: Language) => void;
  onBack: () => void;
}

export function OnlineShopView({
  lang,
  todayKey,
  products,
  offers,
  isLoggedIn,
  onChangeLang,
  onBack,
}: OnlineShopViewProps) {
  const t = STRINGS[lang];
  const [query, setQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<CategoryId>('all');
  const [offersOnly, setOffersOnly] = useState(false);
  const [inStockOnly, setInStockOnly] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const activeOffers = useMemo(
    () => getActiveOffersForDate(offers, todayKey),
    [offers, todayKey]
  );

  const enrichedProducts = useMemo(() => {
    const q = query.trim().toLowerCase();
    return products
      .map((product) => ({
        product,
        offerMatch: findBestOfferForProduct(product, activeOffers),
      }))
      .filter(({ product, offerMatch }) => {
        if (activeCategory !== 'all' && product.category !== activeCategory) {
          return false;
        }
        if (offersOnly && !offerMatch) return false;
        if (inStockOnly && product.stock <= 0) return false;
        if (!q) return true;
        const brand = getBrandMeta(product.brandId);
        return (
          product.nameBn.toLowerCase().includes(q) ||
          product.nameEn.toLowerCase().includes(q) ||
          brand.bn.toLowerCase().includes(q) ||
          brand.en.toLowerCase().includes(q)
        );
      });
  }, [products, activeOffers, query, activeCategory, offersOnly, inStockOnly]);

  const handleCopyShopLink = async () => {
    const url = `${window.location.origin}${window.location.pathname}#shop`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <div className="min-h-dvh flex flex-col bg-[#F5F6F4] pb-8">
      <header className="sticky top-0 z-30 h-[56px] px-3 bg-white/95 backdrop-blur-md border-b border-[#E2E5DF] flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={onBack}
            aria-label={isLoggedIn ? t.close : t.onlineShopBackLogin}
            className="w-9 h-9 -ml-1 rounded-xl flex items-center justify-center text-[#111814] hover:bg-[#F3F4F1] shrink-0"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <BrandLogo className="w-7 h-7 shrink-0" />
          <div className="min-w-0">
            <h1 className="text-[15.5px] font-bold text-[#111814] leading-tight truncate">
              {t.onlineShopTitle}
            </h1>
            <p className="text-[10.5px] text-[#5B655F] leading-tight truncate">
              {t.storeAddress}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => void handleCopyShopLink()}
            aria-label={t.onlineShopShare}
            title={t.onlineShopShare}
            className="w-9 h-9 rounded-xl flex items-center justify-center text-[#0B6B46] hover:bg-[#EFFAF4]"
          >
            {copiedLink ? (
              <Check className="w-4 h-4" />
            ) : (
              <Share2 className="w-4 h-4" />
            )}
          </button>
          <LanguageToggle lang={lang} onChange={onChangeLang} />
        </div>
      </header>

      <div className="px-3 pt-3 space-y-3">
        {copiedLink && (
          <div className="px-3 py-2 rounded-xl bg-[#111814] text-white text-[12px] font-semibold text-center">
            {t.onlineShopLinkCopied}
          </div>
        )}

        {/* Active Offers Section */}
        {activeOffers.length > 0 && (
          <section aria-label={t.onlineShopActiveOffers} className="space-y-2">
            <div className="flex items-center justify-between px-0.5">
              <h2 className="text-[13.5px] font-bold text-[#111814] flex items-center gap-1.5">
                <Tag className="w-4 h-4 text-[#0B6B46]" />
                <span>{t.onlineShopActiveOffers}</span>
              </h2>
              <span className="text-[11.5px] font-semibold text-[#0B6B46] tabular-nums">
                {t.ordersCount(activeOffers.length)}
              </span>
            </div>

            <div className="flex gap-2.5 overflow-x-auto no-scrollbar pb-0.5 -mx-3 px-3">
              {activeOffers.map((offer) => {
                const title = lang === 'bn' ? offer.titleBn : offer.titleEn;
                const desc =
                  lang === 'bn' ? offer.descriptionBn : offer.descriptionEn;
                const badge =
                  offer.discountType === 'percent'
                    ? `-${toLocalDigits(offer.discountValue, lang)}%`
                    : `-${formatCurrency(offer.discountValue, lang)}`;
                return (
                  <div
                    key={offer.id}
                    className="min-w-[235px] max-w-[265px] shrink-0 rounded-2xl bg-[#0B6B46] text-white p-3.5 shadow-sm flex flex-col justify-between gap-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-[15px] font-bold leading-snug">
                        {title}
                      </p>
                      <span className="px-2 py-0.5 rounded-lg bg-white text-[#0B6B46] text-[12px] font-bold tabular-nums shrink-0">
                        {badge}
                      </span>
                    </div>
                    {desc && (
                      <p className="text-[12px] text-white/85 leading-snug line-clamp-2">
                        {desc}
                      </p>
                    )}
                    {offer.validUntil && (
                      <p className="text-[11px] text-white/75 tabular-nums">
                        {t.onlineShopValidUntil(
                          toLocalDigits(offer.validUntil, lang)
                        )}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Search & Filters */}
        <div className="space-y-2">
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
              className="w-full h-10 pl-9 pr-9 rounded-xl bg-white border border-[#E2E5DF] text-[14px] text-[#111814] placeholder:text-[#8A948D] focus:outline-none focus:border-[#0B6B46] focus:ring-2 focus:ring-[#0B6B46]/15 [&::-webkit-search-cancel-button]:hidden"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label={t.clearSearch}
                className="absolute right-0.5 top-0 w-10 h-10 flex items-center justify-center rounded-xl text-[#5B655F]"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5 -mx-3 px-3">
            {CATEGORIES.map((cat) => {
              const active = activeCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setActiveCategory(cat.id)}
                  className={`h-8 px-3 rounded-lg text-[12.5px] font-semibold whitespace-nowrap shrink-0 transition-colors ${
                    active
                      ? 'bg-[#0B6B46] text-white'
                      : 'bg-white border border-[#E2E5DF] text-[#3F4A43]'
                  }`}
                >
                  {cat[lang]}
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setOffersOnly((v) => !v)}
                className={`h-7 px-2.5 rounded-lg text-[11.5px] font-semibold border transition-colors ${
                  offersOnly
                    ? 'bg-[#0B6B46] border-[#0B6B46] text-white'
                    : 'bg-white border-[#E2E5DF] text-[#3F4A43]'
                }`}
              >
                {t.onlineShopOffersOnly}
              </button>
              <button
                type="button"
                onClick={() => setInStockOnly((v) => !v)}
                className={`h-7 px-2.5 rounded-lg text-[11.5px] font-semibold border transition-colors ${
                  inStockOnly
                    ? 'bg-[#0B6B46] border-[#0B6B46] text-white'
                    : 'bg-white border-[#E2E5DF] text-[#3F4A43]'
                }`}
              >
                {t.onlineShopInStockOnly}
              </button>
            </div>
            <span className="text-[11.5px] text-[#5B655F] font-medium tabular-nums">
              {t.itemsCount(enrichedProducts.length)}
            </span>
          </div>
        </div>

        {/* Storefront Product Cards (2-col clean grid for public online shop) */}
        {enrichedProducts.length === 0 ? (
          <div className="bg-white border border-[#E2E5DF] rounded-2xl px-6 py-12 text-center">
            <p className="text-[14.5px] font-semibold text-[#1D2620]">
              {t.noProductsFound}
            </p>
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setActiveCategory('all');
                setOffersOnly(false);
                setInStockOnly(false);
              }}
              className="mt-3 h-9 px-4 rounded-xl bg-white border border-[#DCE0D9] text-[13px] font-semibold text-[#0B6B46]"
            >
              {t.resetFilter}
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2.5">
            {enrichedProducts.map(({ product, offerMatch }) => {
              const name = lang === 'bn' ? product.nameBn : product.nameEn;
              const unit = lang === 'bn' ? product.unitBn : product.unitEn;
              const brand = getBrandMeta(product.brandId);
              const outOfStock = product.stock <= 0;

              return (
                <article
                  key={product.id}
                  className="bg-white border border-[#E2E5DF] rounded-2xl overflow-hidden flex flex-col"
                >
                  <div className="relative aspect-[4/3] bg-[#F3F4F1] overflow-hidden">
                    <ProductThumb
                      src={product.imageUrl}
                      artwork={product.artwork}
                      alt={name}
                    />
                    {offerMatch && (
                      <span className="absolute top-2 left-2 px-1.5 py-0.5 rounded-md bg-[#B42318] text-white text-[10px] font-bold tracking-wide">
                        {offerMatch.offer.discountType === 'percent'
                          ? `-${toLocalDigits(offerMatch.offer.discountValue, lang)}%`
                          : `-${formatCurrency(offerMatch.offer.discountValue, lang)}`}
                      </span>
                    )}
                    {outOfStock && (
                      <span className="absolute inset-0 bg-black/45 flex items-center justify-center text-white text-[12px] font-bold">
                        {t.outOfStock}
                      </span>
                    )}
                  </div>

                  <div className="p-2.5 flex-1 flex flex-col justify-between gap-1.5">
                    <div>
                      {brand.id !== 'local' && (
                        <div className="mb-1">
                          <BrandBadge brandId={product.brandId} size="xs" />
                        </div>
                      )}
                      <h3 className="text-[13.5px] font-bold text-[#111814] leading-snug line-clamp-2">
                        {name}
                      </h3>
                    </div>

                    <div className="space-y-1">
                      <div className="flex items-baseline gap-1.5 flex-wrap">
                        <span className="text-[15.5px] font-bold text-[#0B6B46] tabular-nums">
                          {formatCurrency(
                            offerMatch
                              ? offerMatch.discountedPrice
                              : product.price,
                            lang
                          )}
                        </span>
                        {offerMatch && (
                          <span className="text-[11.5px] text-[#8A948D] line-through tabular-nums">
                            {formatCurrency(product.price, lang)}
                          </span>
                        )}
                        <span className="text-[11px] text-[#5B655F]">
                          / {unit}
                        </span>
                      </div>

                      <p
                        className={`text-[11.5px] font-semibold tabular-nums ${
                          outOfStock
                            ? 'text-[#B42318]'
                            : product.stock <= 5
                              ? 'text-[#B54708]'
                              : 'text-[#525D56]'
                        }`}
                      >
                        {outOfStock
                          ? t.outOfStock
                          : `${t.stock}: ${toLocalDigits(product.stock, lang)} ${unit}`}
                      </p>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        <footer className="pt-2 text-center text-[11.5px] text-[#6B756F]">
          <p>{t.storePhone}</p>
        </footer>
      </div>
    </div>
  );
}
