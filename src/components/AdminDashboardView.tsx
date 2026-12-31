import { useMemo, useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  CalendarDays,
  Check,
  CheckCircle2,
  Clock,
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
  CounterSession,
  Language,
  Offer,
  OfferDiscountType,
  OfferScope,
  Product,
  RefundRecord,
  SaleRecord,
  UserProfile,
} from '../types';
import { formatBdTime, getBdDateKeyFromIso } from '../utils/bdTime';
import { getActiveOffersForDate } from '../utils/offers';

interface AdminDashboardViewProps {
  lang: Language;
  todayKey: string;
  products: Product[];
  sales: SaleRecord[];
  refunds: RefundRecord[];
  counterSessions: CounterSession[];
  offers: Offer[];
  activeSessions: ActiveSession[];
  userProfiles: Record<string, UserProfile>;
  isShiftOpen: boolean;
  shiftBlockReason: 'none' | 'final_closed' | 'paused' | 'outside_hours';
  onOpenShift: () => void;
  onPauseCloseShift: () => void;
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
  counterSessions,
  offers,
  activeSessions,
  userProfiles,
  isShiftOpen,
  shiftBlockReason,
  onOpenShift,
  onPauseCloseShift,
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
  const [auditDate, setAuditDate] = useState(todayKey);

  // Live auto-computed daily counter audit for every cashier on the selected date
  const auditRows = useMemo(() => {
    return counterSessions
      .filter((c) => c.dateKey === auditDate)
      .map((c) => {
        if (c.status === 'closed') return c;
        const startMs = new Date(c.openedAt).getTime();
        const cSales = sales.filter(
          (s) =>
            (s.cashierName || 'admin').toLowerCase() ===
              c.cashierName.toLowerCase() &&
            new Date(s.createdAt).getTime() >= startMs
        );
        const cRefunds = refunds.filter(
          (r) =>
            (r.cashierName || 'admin').toLowerCase() ===
              c.cashierName.toLowerCase() &&
            new Date(r.createdAt).getTime() >= startMs
        );
        let grossSales = 0;
        let cashSales = 0;
        let digitalSales = 0;
        let dueSales = 0;
        for (const s of cSales) {
          grossSales += s.total;
          if (s.paymentMethod === 'cash') {
            cashSales += Math.min(s.total, s.received);
            if (s.received < s.total) dueSales += s.total - s.received;
          } else if (s.paymentMethod === 'due') {
            dueSales += s.total;
          } else {
            digitalSales += s.total;
          }
        }
        const totalRefunds = cRefunds.reduce((sum, r) => sum + r.amount, 0);
        const cashRefunds = cRefunds.reduce(
          (sum, r) => sum + r.cashRefunded,
          0
        );
        const expectedCash = Math.max(
          0,
          c.openingFloatCash + cashSales - cashRefunds
        );
        return {
          ...c,
          orderCount: cSales.length,
          grossSales,
          refundCount: cRefunds.length,
          totalRefunds,
          cashSales,
          cashRefunds,
          digitalSales,
          dueSales,
          expectedCash,
        };
      })
      .sort((a, b) => b.openedAt.localeCompare(a.openedAt));
  }, [counterSessions, auditDate, sales, refunds]);

  const auditTotals = useMemo(() => {
    return auditRows.reduce(
      (acc, r) => ({
        floatCash: acc.floatCash + r.openingFloatCash,
        grossSales: acc.grossSales + r.grossSales,
        refunds: acc.refunds + r.totalRefunds,
        expectedCash: acc.expectedCash + r.expectedCash,
        countedCash:
          acc.countedCash + (r.status === 'closed' ? r.countedCash ?? 0 : 0),
      }),
      {
        floatCash: 0,
        grossSales: 0,
        refunds: 0,
        expectedCash: 0,
        countedCash: 0,
      }
    );
  }, [auditRows]);

  const todayStats = useMemo(() => {
    const todaySales = sales.filter(
      (s) => getBdDateKeyFromIso(s.createdAt) === todayKey
    );
    const todayRefunds = refunds.filter(
      (r) => getBdDateKeyFromIso(r.createdAt) === todayKey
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

      {/* Super Admin Shift Open / Close Control */}
      <section
        className={`rounded-2xl border p-3.5 space-y-2.5 ${
          isShiftOpen
            ? 'bg-[#EFFAF4] border-[#B7E2C9]'
            : 'bg-[#FFF6ED] border-[#FEDF89]'
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <h3 className="text-[14px] font-bold text-[#111814] flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-[#0B6B46]" />
              <span>{t.shiftControlTitle}</span>
            </h3>
            <p className="text-[11.5px] text-[#525D56] mt-0.5">
              {t.bdCurrentTimePrefix}: {formatBdTime(new Date(), lang)}
            </p>
          </div>
          <span
            className={`px-2 py-0.5 rounded-md text-[11px] font-bold whitespace-nowrap ${
              isShiftOpen
                ? 'bg-white text-[#0B6B46]'
                : 'bg-white text-[#B42318]'
            }`}
          >
            {isShiftOpen
              ? t.shiftStatusOpen
              : shiftBlockReason === 'paused'
                ? t.shiftStatusPaused
                : shiftBlockReason === 'final_closed'
                  ? t.shiftStatusClosed
                  : t.shiftStatusPaused}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            disabled={isShiftOpen}
            onClick={onOpenShift}
            className="h-10 rounded-xl bg-[#0B6B46] text-white text-[13px] font-bold disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {t.shiftOpenBtn}
          </button>
          <button
            type="button"
            disabled={!isShiftOpen}
            onClick={onPauseCloseShift}
            className="h-10 rounded-xl bg-white border border-[#B42318]/40 text-[#B42318] text-[13px] font-bold disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {t.shiftPauseCloseBtn}
          </button>
        </div>
      </section>

      {/* Super Admin Daily Cashier & Counter Audit (100% Auto-Computed) */}
      <section className="bg-white border border-[#E2E5DF] rounded-2xl p-3.5 space-y-2.5">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <h3 className="text-[14px] font-bold text-[#111814] flex items-center gap-1.5">
            <CalendarDays className="w-4 h-4 text-[#0B6B46]" />
            <span>{t.dailyAuditTitle}</span>
          </h3>
          <input
            type="date"
            value={auditDate}
            onChange={(e) => setAuditDate(e.target.value)}
            aria-label={t.dailyAuditDateLabel}
            className="h-8 px-2 rounded-lg bg-[#F6F7F5] border border-[#DCE0D9] text-[12px] font-semibold text-[#111814] focus:outline-none focus:border-[#0B6B46]"
          />
        </div>

        {auditRows.length === 0 ? (
          <p className="py-5 text-center text-[12.5px] text-[#6B756F]">
            {t.dailyAuditEmpty}
          </p>
        ) : (
          <>
            <div className="grid grid-cols-3 gap-1.5 p-2.5 rounded-xl bg-[#EFFAF4] border border-[#B7E2C9] text-[11px]">
              <div>
                <p className="text-[#3F4A43] font-medium">{t.dailyTotalFloat}</p>
                <p className="font-bold text-[#111814] text-[13px] tabular-nums">
                  {formatCurrency(auditTotals.floatCash, lang)}
                </p>
              </div>
              <div>
                <p className="text-[#3F4A43] font-medium">{t.dailyTotalExpected}</p>
                <p className="font-bold text-[#0B6B46] text-[13px] tabular-nums">
                  {formatCurrency(auditTotals.expectedCash, lang)}
                </p>
              </div>
              <div className="text-right">
                <p className="text-[#3F4A43] font-medium">{t.dailyTotalCounted}</p>
                <p className="font-bold text-[#111814] text-[13px] tabular-nums">
                  {formatCurrency(auditTotals.countedCash, lang)}
                </p>
              </div>
            </div>

            <div className="divide-y divide-[#ECEFE9] border border-[#ECEFE9] rounded-xl overflow-hidden">
              {auditRows.map((c) => {
                const isClosed = c.status === 'closed';
                const diffOk = isClosed && (c.diff ?? 0) === 0;
                const prof = userProfiles[c.cashierName.toLowerCase()];
                const cName = prof?.displayName?.trim() || c.cashierName;
                const cDesig = prof?.designation?.trim() || getRoleLabel(c.role, lang);
                return (
                  <div key={c.id} className="p-3 space-y-1.5 text-[12px]">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        {prof?.photoDataUrl ? (
                          <img
                            src={prof.photoDataUrl}
                            alt={cName}
                            className="w-8 h-8 rounded-full object-cover border border-[#0B6B46]/30 shrink-0"
                          />
                        ) : (
                          <div className="w-8 h-8 rounded-full bg-[#EFFAF4] text-[#0B6B46] text-[12px] font-bold flex items-center justify-center shrink-0">
                            {cName.slice(0, 1).toUpperCase()}
                          </div>
                        )}
                        <div className="min-w-0">
                          <span className="font-bold text-[#111814] text-[13.5px]">
                            {cName}
                          </span>
                          <span className="ml-1.5 text-[11px] text-[#5B655F]">
                            {cDesig}
                          </span>
                          <p className="text-[11px] text-[#6B756F] flex items-center gap-1 tabular-nums">
                            <Clock className="w-3 h-3" />
                            <span>
                              {formatTime(c.openedAt, lang)}
                              {c.closedAt ? ` → ${formatTime(c.closedAt, lang)}` : ''}
                            </span>
                          </p>
                        </div>
                      </div>
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10.5px] font-bold whitespace-nowrap ${
                          !isClosed
                            ? 'bg-[#FFF6ED] text-[#B54708]'
                            : diffOk
                              ? 'bg-[#E8F6EE] text-[#0B6B46]'
                              : 'bg-[#FEF3F2] text-[#B42318]'
                        }`}
                      >
                        {!isClosed ? (
                          t.counterOpenBadge
                        ) : diffOk ? (
                          <>
                            <CheckCircle2 className="w-3 h-3" />
                            <span>{t.counterClosedBadge}</span>
                          </>
                        ) : (
                          <>
                            <AlertTriangle className="w-3 h-3" />
                            <span>{t.mismatchShort}</span>
                          </>
                        )}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-x-3 gap-y-0.5 text-[11.5px] pt-1 border-t border-[#F1F3EF] tabular-nums">
                      <div className="flex justify-between">
                        <span className="text-[#6B756F]">Float:</span>
                        <strong className="text-[#111814]">
                          {formatCurrency(c.openingFloatCash, lang)}
                        </strong>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#6B756F]">{t.todaySales}:</span>
                        <strong className="text-[#0B6B46]">
                          {formatCurrency(c.grossSales, lang)}
                        </strong>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#6B756F]">{t.refundBadge}:</span>
                        <strong className="text-[#B42318]">
                          −{formatCurrency(c.totalRefunds, lang)}
                        </strong>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#6B756F]">{t.expectedCashLabel.split(' ')[0]}:</span>
                        <strong className="text-[#111814]">
                          {formatCurrency(c.expectedCash, lang)}
                        </strong>
                      </div>
                      {isClosed && (
                        <div className="col-span-2 flex justify-between pt-0.5 text-[#0B6B46] font-bold">
                          <span>{t.countedCashLabel}:</span>
                          <span>{formatCurrency(c.countedCash ?? 0, lang)}</span>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </section>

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
            const prof = userProfiles[u.username.toLowerCase()];
            const uName =
              prof?.displayName?.trim() ||
              (lang === 'bn' ? u.displayNameBn : u.displayNameEn);
            const uDesig =
              prof?.designation?.trim() || getRoleLabel(u.role, lang);
            return (
              <div
                key={u.username}
                className="px-3 py-2.5 flex items-center justify-between gap-2 text-[12.5px]"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  {prof?.photoDataUrl ? (
                    <img
                      src={prof.photoDataUrl}
                      alt={uName}
                      className="w-9 h-9 rounded-full object-cover border border-[#0B6B46]/30 shrink-0"
                    />
                  ) : (
                    <div className="w-9 h-9 rounded-full bg-[#EFFAF4] text-[#0B6B46] text-[13px] font-bold flex items-center justify-center shrink-0">
                      {uName.slice(0, 1).toUpperCase()}
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="font-bold text-[#111814] truncate">{uName}</p>
                    <p className="text-[11.5px] text-[#5B655F] truncate">
                      {uDesig}
                      {prof?.phone ? ` · ${prof.phone}` : ''}
                      {isOnline && userSessions[0]
                        ? ` · ${formatTime(userSessions[0].loginAt, lang)}`
                        : ''}
                    </p>
                  </div>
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
            const url = `${window.location.origin}/login`;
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
