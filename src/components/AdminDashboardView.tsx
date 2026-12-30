import { useMemo, useState, type FormEvent } from 'react';
import {
  Check,
  ExternalLink,
  Plus,
  Store,
  Tag,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { APP_USERS, getRoleLabel } from '../data/users';
import {
  CATEGORIES,
  STRINGS,
  formatCurrency,
  formatTime,
  toLocalDigits,
} from '../i18n';
import type {
  ActiveSession,
  CategoryId,
  Language,
  Offer,
  OfferDiscountType,
  OfferScope,
  Product,
  RefundRecord,
  SaleRecord,
} from '../types';
import { getActiveOffersForDate } from '../utils/offers';

interface AdminDashboardViewProps {
  lang: Language;
  todayKey: string;
  products: Product[];
  sales: SaleRecord[];
  refunds: RefundRecord[];
  offers: Offer[];
  activeSessions: ActiveSession[];
  onSaveOffer: (offer: Offer) => void;
  onToggleOffer: (offerId: string) => void;
  onDeleteOffer: (offerId: string) => void;
  onOpenOnlineShop: () => void;
}

export function AdminDashboardView({
  lang,
  todayKey,
  products,
  sales,
  refunds,
  offers,
  activeSessions,
  onSaveOffer,
  onToggleOffer,
  onDeleteOffer,
  onOpenOnlineShop,
}: AdminDashboardViewProps) {
  const t = STRINGS[lang];
  const [formOpen, setFormOpen] = useState(false);
  const [titleBn, setTitleBn] = useState('');
  const [titleEn, setTitleEn] = useState('');
  const [descBn, setDescBn] = useState('');
  const [discountType, setDiscountType] =
    useState<OfferDiscountType>('percent');
  const [discountValue, setDiscountValue] = useState('10');
  const [scope, setScope] = useState<OfferScope>('all');
  const [categoryId, setCategoryId] =
    useState<Exclude<CategoryId, 'all'>>('staples');
  const [productId, setProductId] = useState<string>(products[0]?.id ?? '');
  const [validUntil, setValidUntil] = useState('');
  const [copiedUrl, setCopiedUrl] = useState(false);

  const todayStats = useMemo(() => {
    const todaySales = sales.filter(
      (s) => s.createdAt.slice(0, 10) === todayKey
    );
    const todayRefunds = refunds.filter(
      (r) => r.createdAt.slice(0, 10) === todayKey
    );
    const gross = todaySales.reduce((sum, s) => sum + s.total, 0);
    const refunded = todayRefunds.reduce((sum, r) => sum + r.amount, 0);
    return {
      gross,
      refunded,
      net: gross - refunded,
      activeOffers: getActiveOffersForDate(offers, todayKey).length,
    };
  }, [sales, refunds, offers, todayKey]);

  const handleSubmitOffer = (e: FormEvent) => {
    e.preventDefault();
    const val = Math.max(0, Math.round(Number(discountValue) || 0));
    const cleanBn = titleBn.trim() || titleEn.trim();
    const cleanEn = titleEn.trim() || cleanBn;
    if (!cleanBn || val <= 0) return;

    const offer: Offer = {
      id: `off-${Date.now()}`,
      titleBn: cleanBn,
      titleEn: cleanEn,
      descriptionBn: descBn.trim() || undefined,
      descriptionEn: descBn.trim() || undefined,
      discountType,
      discountValue: discountType === 'percent' ? Math.min(90, val) : val,
      scope,
      categoryId: scope === 'category' ? categoryId : undefined,
      productId: scope === 'product' ? productId : undefined,
      validUntil: validUntil || undefined,
      active: true,
      createdAt: new Date().toISOString(),
    };

    onSaveOffer(offer);
    setTitleBn('');
    setTitleEn('');
    setDescBn('');
    setDiscountValue('10');
    setScope('all');
    setValidUntil('');
    setFormOpen(false);
  };

  const getScopeLabel = (offer: Offer): string => {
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
  };

  return (
    <div className="pb-20 px-3 pt-3 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-[17px] font-bold text-[#111814] truncate">
          {t.dashTitle}
        </h2>
        <button
          type="button"
          onClick={onOpenOnlineShop}
          className="h-9 px-3 rounded-xl bg-[#0B6B46] text-white text-[12.5px] font-semibold flex items-center gap-1.5 shrink-0 active:scale-[0.98] transition-all"
        >
          <Store className="w-4 h-4" />
          <span>{t.dashOnlineShopPreview}</span>
        </button>
      </div>

      {/* Live Overview KPIs */}
      <div className="grid grid-cols-3 gap-2">
        <div className="bg-white border border-[#E2E5DF] rounded-2xl p-3">
          <p className="text-[11px] text-[#5B655F] font-medium truncate">
            {t.netSalesLabel}
          </p>
          <p className="mt-1 text-[17px] font-bold text-[#0B6B46] tabular-nums truncate">
            {formatCurrency(todayStats.net, lang)}
          </p>
        </div>
        <div className="bg-white border border-[#E2E5DF] rounded-2xl p-3">
          <p className="text-[11px] text-[#5B655F] font-medium truncate">
            {t.totalRefundsLabel}
          </p>
          <p className="mt-1 text-[17px] font-bold text-[#B42318] tabular-nums truncate">
            {formatCurrency(todayStats.refunded, lang)}
          </p>
        </div>
        <div className="bg-white border border-[#E2E5DF] rounded-2xl p-3">
          <p className="text-[11px] text-[#5B655F] font-medium truncate">
            {t.onlineShopOfferTag}
          </p>
          <p className="mt-1 text-[17px] font-bold text-[#111814] tabular-nums truncate">
            {toLocalDigits(todayStats.activeOffers, lang)}
          </p>
        </div>
      </div>

      {/* Simultaneous Active Users & Staff Accounts */}
      <section className="bg-white border border-[#E2E5DF] rounded-2xl p-3.5 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-[14px] font-bold text-[#111814] flex items-center gap-1.5">
            <Users className="w-4 h-4 text-[#0B6B46]" />
            <span>{t.dashActiveSessionsTitle}</span>
          </h3>
          <span className="text-[11.5px] font-bold text-[#0B6B46] tabular-nums">
            {toLocalDigits(activeSessions.length, lang)} {t.dashOnlineNow}
          </span>
        </div>

        <p className="text-[12px] text-[#5B655F] leading-snug">
          {t.dashSessionsHint}
        </p>

        <div className="divide-y divide-[#ECEFE9] border border-[#ECEFE9] rounded-xl overflow-hidden">
          {APP_USERS.map((u) => {
            const userSessions = activeSessions.filter(
              (s) => s.username.toLowerCase() === u.username.toLowerCase()
            );
            const isOnline = userSessions.length > 0;
            return (
              <div
                key={u.username}
                className="px-3 py-2.5 flex items-center justify-between gap-2 text-[12.5px]"
              >
                <div className="min-w-0">
                  <p className="font-bold text-[#111814]">
                    {lang === 'bn' ? u.displayNameBn : u.displayNameEn}
                  </p>
                  <p className="text-[11.5px] text-[#5B655F]">
                    {getRoleLabel(u.role, lang)}
                    {isOnline && userSessions[0]
                      ? ` · ${formatTime(userSessions[0].loginAt, lang)}`
                      : ''}
                  </p>
                </div>

                <span
                  className={`px-2 py-0.5 rounded-md text-[11px] font-bold whitespace-nowrap ${
                    isOnline
                      ? 'bg-[#E8F6EE] text-[#0B6B46]'
                      : 'bg-[#F3F4F1] text-[#6B756F]'
                  }`}
                >
                  {isOnline
                    ? `${t.dashOnlineNow} (${toLocalDigits(userSessions.length, lang)})`
                    : t.dashOffline}
                </span>
              </div>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => {
            const url = `${window.location.origin}${window.location.pathname}`;
            try {
              void navigator.clipboard.writeText(url);
              setCopiedUrl(true);
              window.setTimeout(() => setCopiedUrl(false), 1800);
            } catch {
              // Ignore
            }
          }}
          className="w-full h-9 rounded-xl bg-[#F6F7F5] border border-[#E2E5DF] text-[12.5px] font-semibold text-[#111814] flex items-center justify-center gap-1.5 hover:bg-[#ECEFE9]"
        >
          {copiedUrl ? (
            <Check className="w-3.5 h-3.5 text-[#0B6B46]" />
          ) : (
            <ExternalLink className="w-3.5 h-3.5" />
          )}
          <span>
            {copiedUrl
              ? lang === 'bn'
                ? 'লিংক কপি হয়েছে'
                : 'Link copied'
              : t.dashOpenNewWindow}
          </span>
        </button>
      </section>

      {/* Offers Management for Online Shop */}
      <section className="bg-white border border-[#E2E5DF] rounded-2xl p-3.5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-[14px] font-bold text-[#111814] flex items-center gap-1.5">
            <Tag className="w-4 h-4 text-[#0B6B46]" />
            <span>{t.dashOffersTitle}</span>
          </h3>
          {!formOpen && (
            <button
              type="button"
              onClick={() => setFormOpen(true)}
              className="h-8 px-2.5 rounded-lg bg-[#0B6B46] text-white text-[12px] font-semibold flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{t.dashAddOffer}</span>
            </button>
          )}
        </div>

        {formOpen && (
          <form
            onSubmit={handleSubmitOffer}
            className="p-3 rounded-xl bg-[#F8F9F7] border border-[#DCE0D9] space-y-2.5"
          >
            <div className="flex items-center justify-between">
              <span className="text-[13px] font-bold text-[#111814]">
                {t.dashAddOffer}
              </span>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                aria-label={t.cancel}
                className="w-7 h-7 rounded-lg flex items-center justify-center text-[#525D56] hover:bg-[#ECEFE9]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <input
              type="text"
              required
              value={titleBn}
              onChange={(e) => setTitleBn(e.target.value)}
              placeholder={t.dashOfferTitleBn}
              className="w-full h-10 px-3 rounded-xl bg-white border border-[#DCE0D9] text-[13.5px] focus:outline-none focus:border-[#0B6B46]"
            />
            <input
              type="text"
              value={titleEn}
              onChange={(e) => setTitleEn(e.target.value)}
              placeholder={t.dashOfferTitleEn}
              className="w-full h-10 px-3 rounded-xl bg-white border border-[#DCE0D9] text-[13.5px] focus:outline-none focus:border-[#0B6B46]"
            />
            <input
              type="text"
              value={descBn}
              onChange={(e) => setDescBn(e.target.value)}
              placeholder={t.dashOfferDescBn}
              className="w-full h-10 px-3 rounded-xl bg-white border border-[#DCE0D9] text-[13.5px] focus:outline-none focus:border-[#0B6B46]"
            />

            <div className="grid grid-cols-2 gap-2">
              <select
                value={discountType}
                onChange={(e) =>
                  setDiscountType(e.target.value as OfferDiscountType)
                }
                aria-label={t.dashOfferType}
                className="h-10 px-2.5 rounded-xl bg-white border border-[#DCE0D9] text-[13px] font-semibold focus:outline-none focus:border-[#0B6B46]"
              >
                <option value="percent">{t.dashOfferPercent}</option>
                <option value="fixed">{t.dashOfferFixed}</option>
              </select>
              <input
                type="number"
                inputMode="numeric"
                min="1"
                required
                value={discountValue}
                onChange={(e) => setDiscountValue(e.target.value)}
                placeholder={t.dashOfferValue}
                className="h-10 px-3 rounded-xl bg-white border border-[#DCE0D9] text-[14px] font-bold tabular-nums focus:outline-none focus:border-[#0B6B46]"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <select
                value={scope}
                onChange={(e) => setScope(e.target.value as OfferScope)}
                aria-label={t.dashOfferScope}
                className="h-10 px-2.5 rounded-xl bg-white border border-[#DCE0D9] text-[13px] font-semibold focus:outline-none focus:border-[#0B6B46]"
              >
                <option value="all">{t.dashScopeAll}</option>
                <option value="category">{t.dashScopeCategory}</option>
                <option value="product">{t.dashScopeProduct}</option>
              </select>
              <input
                type="date"
                value={validUntil}
                onChange={(e) => setValidUntil(e.target.value)}
                aria-label={t.dashOfferValidUntil}
                className="h-10 px-2.5 rounded-xl bg-white border border-[#DCE0D9] text-[12.5px] focus:outline-none focus:border-[#0B6B46]"
              />
            </div>

            {scope === 'category' && (
              <select
                value={categoryId}
                onChange={(e) =>
                  setCategoryId(
                    e.target.value as Exclude<CategoryId, 'all'>
                  )
                }
                className="w-full h-10 px-2.5 rounded-xl bg-white border border-[#DCE0D9] text-[13px] font-semibold focus:outline-none focus:border-[#0B6B46]"
              >
                {CATEGORIES.filter((c) => c.id !== 'all').map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat[lang]}
                  </option>
                ))}
              </select>
            )}

            {scope === 'product' && (
              <select
                value={productId}
                onChange={(e) => setProductId(e.target.value)}
                className="w-full h-10 px-2.5 rounded-xl bg-white border border-[#DCE0D9] text-[13px] font-semibold focus:outline-none focus:border-[#0B6B46]"
              >
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {lang === 'bn' ? p.nameBn : p.nameEn}
                  </option>
                ))}
              </select>
            )}

            <button
              type="submit"
              className="w-full h-10 rounded-xl bg-[#0B6B46] text-white text-[13.5px] font-semibold"
            >
              {t.save}
            </button>
          </form>
        )}

        {offers.length === 0 ? (
          <p className="py-6 text-center text-[13px] text-[#6B756F]">
            {t.dashNoOffers}
          </p>
        ) : (
          <div className="divide-y divide-[#ECEFE9] border border-[#ECEFE9] rounded-xl overflow-hidden">
            {offers.map((offer) => {
              const title = lang === 'bn' ? offer.titleBn : offer.titleEn;
              const badge =
                offer.discountType === 'percent'
                  ? `-${toLocalDigits(offer.discountValue, lang)}%`
                  : `-${formatCurrency(offer.discountValue, lang)}`;
              return (
                <div
                  key={offer.id}
                  className="p-3 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-[13.5px] font-bold text-[#111814] truncate">
                        {title}
                      </span>
                      <span className="px-1.5 py-0.5 rounded bg-[#EFFAF4] text-[#0B6B46] text-[10.5px] font-bold tabular-nums">
                        {badge}
                      </span>
                    </div>
                    <p className="text-[11.5px] text-[#5B655F] mt-0.5 truncate">
                      {getScopeLabel(offer)}
                      {offer.validUntil
                        ? ` · ${toLocalDigits(offer.validUntil, lang)}`
                        : ''}
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => onToggleOffer(offer.id)}
                      className={`h-7 px-2 rounded-lg text-[11px] font-bold ${
                        offer.active
                          ? 'bg-[#E8F6EE] text-[#0B6B46]'
                          : 'bg-[#F3F4F1] text-[#6B756F]'
                      }`}
                    >
                      {offer.active ? t.dashOfferActive : t.dashOfferPaused}
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteOffer(offer.id)}
                      aria-label={t.delete}
                      className="w-7 h-7 rounded-lg flex items-center justify-center text-[#8A948D] hover:text-[#B42318] hover:bg-[#FEF3F2]"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
