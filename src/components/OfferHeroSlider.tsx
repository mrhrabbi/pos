import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type TouchEvent,
} from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  Tag,
} from 'lucide-react';
import {
  CATEGORIES,
  STRINGS,
  formatCurrency,
  toLocalDigits,
} from '../i18n';
import type { Language, Offer, Product } from '../types';
import { ProductThumb } from './ProductThumb';

interface OfferHeroSliderProps {
  lang: Language;
  offers: Offer[];
  products: Product[];
  onExploreOffers: () => void;
}

const SLIDE_INTERVAL_MS = 4500;

const DECK_PALETTES = [
  'bg-gradient-to-br from-[#0B6B46] via-[#09593A] to-[#053522]',
  'bg-gradient-to-br from-[#16324F] via-[#10263D] to-[#091827]',
  'bg-gradient-to-br from-[#7C2D12] via-[#66230D] to-[#3B1306]',
  'bg-gradient-to-br from-[#0F5257] via-[#0B3F43] to-[#062629]',
];

export function OfferHeroSlider({
  lang,
  offers,
  products,
  onExploreOffers,
}: OfferHeroSliderProps) {
  const t = STRINGS[lang];
  const [activeIndex, setActiveIndex] = useState(0);
  const [direction, setDirection] = useState<'next' | 'prev'>('next');
  const [isPaused, setIsPaused] = useState(false);
  const [isTouching, setIsTouching] = useState(false);
  const touchStartX = useRef<number | null>(null);

  const count = offers.length;
  const safeIndex = count > 0 ? activeIndex % count : 0;

  const goTo = useCallback(
    (index: number, dir: 'next' | 'prev') => {
      if (count <= 1) return;
      setDirection(dir);
      setActiveIndex((index + count) % count);
    },
    [count]
  );

  const goNext = useCallback(() => {
    goTo(safeIndex + 1, 'next');
  }, [goTo, safeIndex]);

  const goPrev = useCallback(() => {
    goTo(safeIndex - 1, 'prev');
  }, [goTo, safeIndex]);

  useEffect(() => {
    if (count <= 1 || isPaused || isTouching) return;
    const timer = window.setTimeout(goNext, SLIDE_INTERVAL_MS);
    return () => window.clearTimeout(timer);
  }, [count, isPaused, isTouching, safeIndex, goNext]);

  // Empty offers fallback — crisp store hero without fake discounts
  if (count === 0) {
    return (
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#0B6B46] via-[#09593A] to-[#053522] text-white px-5 py-6 shadow-[0_14px_30px_-14px_rgba(11,107,70,0.45)]">
        <div
          aria-hidden="true"
          className="absolute -right-10 -top-10 w-36 h-36 rounded-full bg-white/10"
        />
        <div
          aria-hidden="true"
          className="absolute -left-8 -bottom-12 w-28 h-28 rounded-full bg-white/[0.06]"
        />
        <div className="relative space-y-2 animate-slide-next">
          <span
            className="animate-deck-item inline-block px-2.5 py-0.5 rounded-full bg-white/15 text-[11px] font-bold tracking-wide"
            style={{ animationDelay: '30ms' }}
          >
            {t.storeName}
          </span>
          <h2
            className="animate-deck-item text-[23px] leading-[1.2] font-bold tracking-tight"
            style={{ animationDelay: '80ms' }}
          >
            {t.onlineShopTitle}
          </h2>
          <p
            className="animate-deck-item text-[13.5px] text-white/85 leading-snug max-w-[260px]"
            style={{ animationDelay: '130ms' }}
          >
            {t.onlineShopSubtitle}
          </p>
        </div>
      </section>
    );
  }

  const offer = offers[safeIndex];
  const palette = DECK_PALETTES[safeIndex % DECK_PALETTES.length];
  const title = lang === 'bn' ? offer.titleBn : offer.titleEn;
  const desc = lang === 'bn' ? offer.descriptionBn : offer.descriptionEn;
  const discountBadge =
    offer.discountType === 'percent'
      ? `${toLocalDigits(offer.discountValue, lang)}%`
      : formatCurrency(offer.discountValue, lang);

  const scopeLabel = (() => {
    if (offer.scope === 'all') return t.dashScopeAll;
    if (offer.scope === 'category') {
      const cat = CATEGORIES.find((c) => c.id === offer.categoryId);
      return cat ? cat[lang] : t.dashScopeCategory;
    }
    const prod = products.find((p) => p.id === offer.productId);
    return prod
      ? lang === 'bn'
        ? prod.nameBn
        : prod.nameEn
      : t.dashScopeProduct;
  })();

  const linkedProduct =
    offer.scope === 'product'
      ? products.find((p) => p.id === offer.productId)
      : undefined;

  const handleTouchStart = (e: TouchEvent) => {
    touchStartX.current = e.touches[0]?.clientX ?? null;
    setIsTouching(true);
  };

  const handleTouchEnd = (e: TouchEvent) => {
    const start = touchStartX.current;
    const end = e.changedTouches[0]?.clientX ?? null;
    touchStartX.current = null;
    setIsTouching(false);
    if (start === null || end === null || count <= 1) return;
    const delta = end - start;
    if (delta < -40) goNext();
    else if (delta > 40) goPrev();
  };

  return (
    <section
      aria-label={t.onlineShopActiveOffers}
      aria-roledescription="carousel"
      onMouseEnter={() => setIsTouching(true)}
      onMouseLeave={() => setIsTouching(false)}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      className={`relative overflow-hidden rounded-3xl text-white shadow-[0_16px_34px_-14px_rgba(17,24,20,0.45)] transition-colors duration-500 ${palette}`}
    >
      {/* Subtle geometric deck background accents */}
      <div
        aria-hidden="true"
        className="absolute -right-12 -top-12 w-44 h-44 rounded-full bg-white/[0.09] pointer-events-none"
      />
      <div
        aria-hidden="true"
        className="absolute -left-10 -bottom-14 w-36 h-36 rounded-full bg-white/[0.06] pointer-events-none"
      />
      <div
        aria-hidden="true"
        className="absolute right-8 bottom-6 w-20 h-20 rounded-2xl border border-white/10 rotate-12 pointer-events-none"
      />

      {/* Top deck bar */}
      <div className="relative z-10 px-4 pt-3.5 flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white/15 backdrop-blur-xs text-[11px] font-bold tracking-wide">
          <Tag className="w-3 h-3" />
          <span>{t.onlineShopOfferTag}</span>
          <span aria-hidden="true" className="opacity-60">
            ·
          </span>
          <span className="opacity-95 truncate max-w-[140px]">
            {scopeLabel}
          </span>
        </span>

        {count > 1 && (
          <div className="flex items-center gap-1 shrink-0">
            <span className="text-[11px] font-bold tabular-nums opacity-85 mr-0.5">
              {toLocalDigits(safeIndex + 1, lang)}/{toLocalDigits(count, lang)}
            </span>
            <button
              type="button"
              onClick={() => setIsPaused((p) => !p)}
              aria-label={isPaused ? 'Play slideshow' : 'Pause slideshow'}
              className="w-7 h-7 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center transition-colors"
            >
              {isPaused ? (
                <Play className="w-3 h-3 ml-0.5" />
              ) : (
                <Pause className="w-3 h-3" />
              )}
            </button>
          </div>
        )}
      </div>

      {/* Animated Presentation Slide Stage */}
      <div className="relative z-10 px-4 pt-3 pb-4 min-h-[158px] flex flex-col justify-between">
        <div
          key={`${offer.id}-${safeIndex}`}
          className={`flex items-center justify-between gap-3 ${
            direction === 'next' ? 'animate-slide-next' : 'animate-slide-prev'
          }`}
        >
          <div className="min-w-0 flex-1 space-y-1.5">
            <h2
              className="animate-deck-item text-[22px] leading-[1.2] font-bold tracking-tight line-clamp-2"
              style={{ animationDelay: '50ms' }}
            >
              {title}
            </h2>

            {desc && (
              <p
                className="animate-deck-item text-[13px] text-white/85 leading-snug line-clamp-2"
                style={{ animationDelay: '110ms' }}
              >
                {desc}
              </p>
            )}

            <div
              className="animate-deck-item pt-1 flex items-center gap-2.5 flex-wrap"
              style={{ animationDelay: '165ms' }}
            >
              <button
                type="button"
                onClick={onExploreOffers}
                className="h-8 px-3 rounded-xl bg-white text-[#111814] text-[12px] font-bold hover:bg-white/95 active:scale-[0.97] transition-all"
              >
                {lang === 'bn' ? 'অফার দেখুন →' : 'View Offers →'}
              </button>

              {offer.validUntil && (
                <span className="text-[11px] text-white/80 tabular-nums">
                  {t.onlineShopValidUntil(
                    toLocalDigits(offer.validUntil, lang)
                  )}
                </span>
              )}
            </div>
          </div>

          {/* Right side focal visual: Discount Callout + optional product photo */}
          <div
            className="animate-deck-pop shrink-0 flex flex-col items-center gap-1.5"
            style={{ animationDelay: '95ms' }}
          >
            {linkedProduct ? (
              <div className="relative w-[84px] h-[84px] rounded-2xl overflow-hidden bg-white p-0.5 shadow-lg">
                <div className="w-full h-full rounded-[14px] overflow-hidden">
                  <ProductThumb
                    src={linkedProduct.imageUrl}
                    artwork={linkedProduct.artwork}
                    alt={lang === 'bn' ? linkedProduct.nameBn : linkedProduct.nameEn}
                  />
                </div>
                <span className="absolute -bottom-1 -right-1 px-1.5 py-0.5 rounded-lg bg-[#B42318] text-white text-[11px] font-bold tabular-nums shadow">
                  -{discountBadge}
                </span>
              </div>
            ) : (
              <div className="w-[82px] h-[82px] rounded-2xl bg-white/15 backdrop-blur-xs border border-white/25 flex flex-col items-center justify-center shadow-inner">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-white/80">
                  {lang === 'bn' ? 'ছাড়' : 'OFF'}
                </span>
                <span className="text-[22px] leading-none font-bold tabular-nums mt-0.5">
                  -{discountBadge}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Bottom Deck Controls: Progress Bar Segments + Prev/Next */}
        {count > 1 && (
          <div className="pt-3.5 flex items-center gap-2.5">
            <div className="flex-1 flex items-center gap-1.5">
              {offers.map((o, idx) => {
                const isActive = idx === safeIndex;
                const isPast = idx < safeIndex;
                return (
                  <button
                    key={o.id}
                    type="button"
                    aria-label={`Slide ${idx + 1}`}
                    onClick={() =>
                      goTo(idx, idx > safeIndex ? 'next' : 'prev')
                    }
                    className="h-1.5 flex-1 rounded-full bg-white/25 overflow-hidden"
                  >
                    {isPast && <span className="block h-full w-full bg-white" />}
                    {isActive && (
                      <span
                        key={`${safeIndex}-${isPaused || isTouching ? 'p' : 'r'}`}
                        style={
                          {
                            '--slide-duration': `${SLIDE_INTERVAL_MS}ms`,
                            animationPlayState:
                              isPaused || isTouching ? 'paused' : 'running',
                          } as CSSProperties
                        }
                        className="block h-full w-full bg-white animate-deck-progress"
                      />
                    )}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={goPrev}
                aria-label="Previous offer"
                className="w-7 h-7 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center transition-colors"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={goNext}
                aria-label="Next offer"
                className="w-7 h-7 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center transition-colors"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
