import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Lock,
  Printer,
} from 'lucide-react';
import {
  STRINGS,
  formatCurrency,
  formatTime,
  toLocalDigits,
} from '../i18n';
import type {
  ClosedShiftRecord,
  Language,
  Product,
  SaleRecord,
  ShiftEvent,
  StockAuditRow,
} from '../types';

interface ShiftCloseViewProps {
  lang: Language;
  currentUser: string;
  todayKey: string;
  events: ShiftEvent[];
  sales: SaleRecord[];
  products: Product[];
  closedToday?: ClosedShiftRecord;
  onCloseShift: (record: ClosedShiftRecord) => void;
  onViewReport: (record: ClosedShiftRecord) => void;
}

export function ShiftCloseView({
  lang,
  currentUser,
  todayKey,
  events,
  sales,
  products,
  closedToday,
  onCloseShift,
  onViewReport,
}: ShiftCloseViewProps) {
  const t = STRINGS[lang];
  const [openingCashInput, setOpeningCashInput] = useState('0');
  const [countedCashInput, setCountedCashInput] = useState('');
  const [countedStocks, setCountedStocks] = useState<Record<string, string>>({});
  const [confirming, setConfirming] = useState(false);

  const todaySales = useMemo(
    () => sales.filter((s) => s.createdAt.slice(0, 10) === todayKey),
    [sales, todayKey]
  );

  const metrics = useMemo(() => {
    let totalSales = 0;
    let totalCost = 0;
    let totalDiscount = 0;
    let cashSales = 0;
    let digitalSales = 0;
    let dueSales = 0;

    for (const s of todaySales) {
      totalSales += s.total;
      totalDiscount += s.discount;
      for (const item of s.items) {
        totalCost += (item.costPrice ?? item.price) * item.quantity;
      }
      if (s.paymentMethod === 'cash') {
        cashSales += Math.min(s.total, s.received);
        if (s.received < s.total) dueSales += s.total - s.received;
      } else if (s.paymentMethod === 'due') {
        dueSales += s.total;
      } else {
        digitalSales += s.total;
      }
    }

    const netProfit = totalSales - totalCost;
    const loginCount = events.filter((e) => e.event === 'login').length;
    const logoutCount = events.filter((e) => e.event === 'logout').length;

    return {
      totalSales,
      totalCost,
      totalDiscount,
      netProfit,
      cashSales,
      digitalSales,
      dueSales,
      orderCount: todaySales.length,
      loginCount,
      logoutCount,
    };
  }, [todaySales, events]);

  const openingCash = Math.max(0, Math.round(Number(openingCashInput) || 0));
  const expectedCash = openingCash + metrics.cashSales;
  const countedCash =
    countedCashInput.trim() === ''
      ? expectedCash
      : Math.max(0, Math.round(Number(countedCashInput) || 0));
  const cashDiff = countedCash - expectedCash;

  const stockAudits = useMemo<StockAuditRow[]>(() => {
    return products.map((p) => {
      const raw = countedStocks[p.id];
      const counted =
        raw === undefined || raw.trim() === ''
          ? p.stock
          : Math.max(0, Math.round(Number(raw) || 0));
      return {
        productId: p.id,
        nameBn: p.nameBn,
        nameEn: p.nameEn,
        unitBn: p.unitBn,
        unitEn: p.unitEn,
        systemStock: p.stock,
        countedStock: counted,
        diff: counted - p.stock,
      };
    });
  }, [products, countedStocks]);

  const stockMismatchCount = stockAudits.filter((r) => r.diff !== 0).length;

  const handleConfirmClose = () => {
    if (closedToday) return;
    const now = new Date().toISOString();
    const record: ClosedShiftRecord = {
      id: `sh-${todayKey}-${Date.now()}`,
      dateKey: todayKey,
      monthKey: todayKey.slice(0, 7),
      cashierName: currentUser,
      closedAt: now,
      loginCount: Math.max(1, metrics.loginCount),
      logoutCount: metrics.logoutCount,
      events,
      orderCount: metrics.orderCount,
      totalSales: metrics.totalSales,
      totalCost: metrics.totalCost,
      totalDiscount: metrics.totalDiscount,
      netProfit: metrics.netProfit,
      cashSales: metrics.cashSales,
      digitalSales: metrics.digitalSales,
      dueSales: metrics.dueSales,
      openingCash,
      expectedCash,
      countedCash,
      cashDiff,
      stockAudits,
      stockMismatchCount,
    };
    setConfirming(false);
    onCloseShift(record);
  };

  if (closedToday) {
    const cashOk = closedToday.cashDiff === 0;
    const stockOk = closedToday.stockMismatchCount === 0;
    return (
      <div className="space-y-3">
        <div className="bg-[#EFFAF4] border border-[#B7E2C9] rounded-2xl p-4 space-y-2.5">
          <div className="flex items-center gap-2 text-[#0B6B46] font-bold text-[15px]">
            <Lock className="w-4 h-4 shrink-0" />
            <span>{t.shiftStatusClosed}</span>
          </div>
          <p className="text-[13px] text-[#3F4A43] leading-relaxed">
            {t.shiftAlreadyClosedNotice}
          </p>
          <div className="grid grid-cols-2 gap-2 pt-1 text-[12.5px]">
            <div
              className={`px-3 py-2 rounded-xl font-bold flex items-center gap-1.5 ${
                cashOk
                  ? 'bg-white text-[#0B6B46]'
                  : 'bg-[#FEF3F2] text-[#B42318]'
              }`}
            >
              {cashOk ? (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              ) : (
                <AlertTriangle className="w-4 h-4 shrink-0" />
              )}
              <span className="truncate">
                {cashOk ? t.cashMatched : t.mismatchShort}
              </span>
            </div>
            <div
              className={`px-3 py-2 rounded-xl font-bold flex items-center gap-1.5 ${
                stockOk
                  ? 'bg-white text-[#0B6B46]'
                  : 'bg-[#FEF3F2] text-[#B42318]'
              }`}
            >
              {stockOk ? (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              ) : (
                <AlertTriangle className="w-4 h-4 shrink-0" />
              )}
              <span className="truncate">
                {stockOk ? t.matchedShort : t.stockMismatchSummary(closedToday.stockMismatchCount)}
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onViewReport(closedToday)}
            className="w-full h-11 rounded-xl bg-[#0B6B46] text-white text-[14px] font-semibold flex items-center justify-center gap-1.5"
          >
            <Printer className="w-4 h-4" />
            <span>{t.archiveViewReport}</span>
          </button>
        </div>

        <div className="bg-white border border-[#E2E5DF] rounded-2xl p-3.5 space-y-2">
          <div className="flex items-center justify-between text-[13px]">
            <span className="font-bold text-[#111814]">{t.shiftLogTitle}</span>
            <span className="text-[#5B655F] tabular-nums">
              {t.loginCountLabel} {toLocalDigits(events.filter((e) => e.event === 'login').length, lang)} · {t.logoutCountLabel}{' '}
              {toLocalDigits(events.filter((e) => e.event === 'logout').length, lang)}
            </span>
          </div>
          <div className="divide-y divide-[#F1F3EF] max-h-[150px] overflow-y-auto">
            {events.map((ev, i) => (
              <div
                key={`${ev.at}-${i}`}
                className="py-1.5 flex items-center justify-between text-[12.5px]"
              >
                <span className="font-semibold text-[#3F4A43]">
                  {ev.event === 'login' ? t.eventLogin : t.eventLogout}
                </span>
                <span className="text-[#5B655F] tabular-nums">
                  {formatTime(ev.at, lang)}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* Shift Header + Login/Logout Log */}
      <div className="bg-white border border-[#E2E5DF] rounded-2xl p-3.5 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="text-[14.5px] font-bold text-[#111814]">
              {currentUser} · {toLocalDigits(todayKey, lang)}
            </p>
            <p className="text-[12px] text-[#0B6B46] font-semibold">
              {t.shiftStatusOpen}
            </p>
          </div>
          <div className="text-right text-[11.5px] text-[#5B655F] tabular-nums">
            <p>
              {t.loginCountLabel}:{' '}
              <strong className="text-[#111814]">
                {toLocalDigits(metrics.loginCount, lang)}
              </strong>
            </p>
            <p>
              {t.logoutCountLabel}:{' '}
              <strong className="text-[#111814]">
                {toLocalDigits(metrics.logoutCount, lang)}
              </strong>
            </p>
          </div>
        </div>

        {events.length > 0 && (
          <div className="border-t border-[#ECEFE9] pt-2 max-h-[110px] overflow-y-auto space-y-1">
            {events
              .slice()
              .reverse()
              .map((ev, i) => (
                <div
                  key={`${ev.at}-${i}`}
                  className="flex items-center justify-between text-[12px]"
                >
                  <span className="inline-flex items-center gap-1 text-[#3F4A43] font-medium">
                    <Clock className="w-3 h-3 text-[#8A948D]" />
                    <span>
                      {ev.event === 'login' ? t.eventLogin : t.eventLogout}
                    </span>
                  </span>
                  <span className="text-[#5B655F] tabular-nums">
                    {formatTime(ev.at, lang)}
                  </span>
                </div>
              ))}
          </div>
        )}
      </div>

      {/* Profit & Loss Summary */}
      <div className="bg-white border border-[#E2E5DF] rounded-2xl p-3.5 space-y-2 text-[13px]">
        <h3 className="text-[14px] font-bold text-[#111814]">
          {t.profitLossTitle}
        </h3>
        <div className="flex justify-between">
          <span className="text-[#5B655F]">
            {t.todaySales} ({t.ordersCount(metrics.orderCount)})
          </span>
          <span className="font-bold tabular-nums">
            {formatCurrency(metrics.totalSales, lang)}
          </span>
        </div>
        <div className="flex justify-between">
          <span className="text-[#5B655F]">{t.totalCostLabel}</span>
          <span className="tabular-nums">
            {formatCurrency(metrics.totalCost, lang)}
          </span>
        </div>
        <div className="flex justify-between">
          <span className="text-[#5B655F]">{t.discount}</span>
          <span className="tabular-nums text-[#B42318]">
            −{formatCurrency(metrics.totalDiscount, lang)}
          </span>
        </div>
        <div
          className={`pt-2 border-t border-[#ECEFE9] flex justify-between font-bold text-[15px] ${
            metrics.netProfit >= 0 ? 'text-[#0B6B46]' : 'text-[#B42318]'
          }`}
        >
          <span>
            {metrics.netProfit >= 0 ? t.netProfitLabel : t.netLossLabel}
          </span>
          <span className="tabular-nums">
            {metrics.netProfit >= 0 ? '+' : '−'}
            {formatCurrency(Math.abs(metrics.netProfit), lang)}
          </span>
        </div>
      </div>

      {/* Cash Reconciliation */}
      <div className="bg-white border border-[#E2E5DF] rounded-2xl p-3.5 space-y-2.5">
        <h3 className="text-[14px] font-bold text-[#111814]">
          {t.cashCheckTitle}
        </h3>

        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label
              htmlFor="shift-opening-cash"
              className="block text-[12px] font-semibold text-[#3F4A43] mb-1"
            >
              {t.openingCashLabel}
            </label>
            <input
              id="shift-opening-cash"
              type="number"
              inputMode="numeric"
              min="0"
              value={openingCashInput}
              onChange={(e) => setOpeningCashInput(e.target.value)}
              className="w-full h-10 px-3 rounded-xl bg-[#F6F7F5] border border-[#DCE0D9] text-[14.5px] font-semibold tabular-nums focus:outline-none focus:bg-white focus:border-[#0B6B46]"
            />
          </div>
          <div>
            <label
              htmlFor="shift-counted-cash"
              className="block text-[12px] font-semibold text-[#3F4A43] mb-1"
            >
              {t.countedCashLabel}
            </label>
            <input
              id="shift-counted-cash"
              type="number"
              inputMode="numeric"
              min="0"
              value={countedCashInput}
              onChange={(e) => setCountedCashInput(e.target.value)}
              placeholder={String(expectedCash)}
              className="w-full h-10 px-3 rounded-xl bg-[#F6F7F5] border border-[#DCE0D9] text-[14.5px] font-semibold tabular-nums focus:outline-none focus:bg-white focus:border-[#0B6B46]"
            />
          </div>
        </div>

        <div className="text-[12.5px] space-y-1 text-[#525D56]">
          <div className="flex justify-between">
            <span>{t.cashSalesLabel}</span>
            <span className="tabular-nums">
              {formatCurrency(metrics.cashSales, lang)}
            </span>
          </div>
          <div className="flex justify-between">
            <span>{t.digitalSalesLabel}</span>
            <span className="tabular-nums">
              {formatCurrency(metrics.digitalSales, lang)}
            </span>
          </div>
          <div className="flex justify-between">
            <span>{t.dueSalesLabel}</span>
            <span className="tabular-nums">
              {formatCurrency(metrics.dueSales, lang)}
            </span>
          </div>
          <div className="flex justify-between font-bold text-[#111814] pt-1 border-t border-[#ECEFE9]">
            <span>{t.expectedCashLabel}</span>
            <span className="tabular-nums">
              {formatCurrency(expectedCash, lang)}
            </span>
          </div>
        </div>

        <div
          className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-[12.5px] font-bold ${
            cashDiff === 0
              ? 'bg-[#E8F6EE] text-[#0B6B46]'
              : 'bg-[#FEF3F2] text-[#B42318]'
          }`}
        >
          {cashDiff === 0 ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertTriangle className="w-4 h-4 shrink-0" />
          )}
          <span>
            {cashDiff === 0
              ? t.cashMatched
              : cashDiff < 0
                ? t.cashShort(formatCurrency(Math.abs(cashDiff), lang))
                : t.cashOver(formatCurrency(cashDiff, lang))}
          </span>
        </div>
      </div>

      {/* Stock Reconciliation */}
      <div className="bg-white border border-[#E2E5DF] rounded-2xl p-3.5 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-[14px] font-bold text-[#111814]">
            {t.stockCheckTitle}
          </h3>
          <span
            className={`text-[11.5px] font-bold ${
              stockMismatchCount === 0 ? 'text-[#0B6B46]' : 'text-[#B42318]'
            }`}
          >
            {stockMismatchCount === 0
              ? t.matchedShort
              : t.stockMismatchSummary(stockMismatchCount)}
          </span>
        </div>

        <div className="border border-[#ECEFE9] rounded-xl overflow-hidden divide-y divide-[#ECEFE9] max-h-[260px] overflow-y-auto">
          <div className="px-2.5 py-1.5 bg-[#F8F9F7] grid grid-cols-[1fr_50px_62px_54px] gap-1.5 text-[11px] font-semibold text-[#5B655F]">
            <span>{t.item}</span>
            <span className="text-center">{t.systemStockShort}</span>
            <span className="text-center">{t.countedStockShort}</span>
            <span className="text-right">{t.matchedShort}</span>
          </div>
          {stockAudits.map((row) => (
            <div
              key={row.productId}
              className="px-2.5 py-1.5 grid grid-cols-[1fr_50px_62px_54px] gap-1.5 items-center text-[12px]"
            >
              <span className="truncate font-medium text-[#111814]">
                {lang === 'bn' ? row.nameBn : row.nameEn}
              </span>
              <span className="text-center tabular-nums text-[#525D56] font-semibold">
                {toLocalDigits(row.systemStock, lang)}
              </span>
              <input
                type="number"
                inputMode="numeric"
                min="0"
                value={countedStocks[row.productId] ?? ''}
                onChange={(e) =>
                  setCountedStocks((prev) => ({
                    ...prev,
                    [row.productId]: e.target.value,
                  }))
                }
                placeholder={String(row.systemStock)}
                aria-label={`${t.countedStockShort} ${lang === 'bn' ? row.nameBn : row.nameEn}`}
                className="w-full h-8 px-1.5 rounded-lg bg-[#F6F7F5] border border-[#DCE0D9] text-center text-[12.5px] font-bold tabular-nums focus:outline-none focus:bg-white focus:border-[#0B6B46]"
              />
              <span
                className={`text-right font-bold tabular-nums text-[11.5px] ${
                  row.diff === 0 ? 'text-[#0B6B46]' : 'text-[#B42318]'
                }`}
              >
                {row.diff === 0
                  ? t.matchedShort
                  : `${row.diff > 0 ? '+' : ''}${toLocalDigits(row.diff, lang)}`}
              </span>
            </div>
          ))}
        </div>

        <p
          className={`text-[12px] font-bold flex items-center gap-1.5 ${
            stockMismatchCount === 0 ? 'text-[#0B6B46]' : 'text-[#B42318]'
          }`}
        >
          {stockMismatchCount === 0 ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertTriangle className="w-4 h-4 shrink-0" />
          )}
          <span>
            {stockMismatchCount === 0
              ? t.stockAllMatched
              : t.stockMismatchSummary(stockMismatchCount)}
          </span>
        </p>
      </div>

      {!confirming ? (
        <button
          type="button"
          onClick={() => setConfirming(true)}
          className="w-full h-12 rounded-xl bg-[#111814] hover:bg-[#1F2B24] active:scale-[0.98] text-white text-[15px] font-semibold flex items-center justify-center gap-2 transition-all"
        >
          <Lock className="w-4 h-4" />
          <span>{t.closeShiftBtn}</span>
        </button>
      ) : (
        <div className="p-3.5 rounded-2xl bg-[#FEF3F2] border border-[#FECDCA] space-y-2.5">
          <p className="text-[13px] font-semibold text-[#B42318] leading-snug text-center">
            {t.closeShiftConfirmMsg}
          </p>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setConfirming(false)}
              className="h-10 rounded-xl bg-white border border-[#DCE0D9] text-[13.5px] font-semibold text-[#111814]"
            >
              {t.cancel}
            </button>
            <button
              type="button"
              onClick={handleConfirmClose}
              className="h-10 rounded-xl bg-[#B42318] text-white text-[13.5px] font-semibold"
            >
              {t.closeShiftConfirmBtn}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
