import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Lock,
  Printer,
  RotateCcw,
  Users,
} from 'lucide-react';
import { APP_USERS, getRoleLabel, getUserRole } from '../data/users';
import {
  STRINGS,
  formatCurrency,
  formatTime,
  toLocalDigits,
} from '../i18n';
import type {
  CashHandoverLog,
  CashierShiftBreakdown,
  ClosedShiftRecord,
  CounterSession,
  Language,
  Product,
  RefundRecord,
  SaleRecord,
  ShiftEvent,
  StockAuditRow,
  UserRole,
} from '../types';
import { formatBdTime, getBdDateKeyFromIso } from '../utils/bdTime';

interface ShiftCloseViewProps {
  lang: Language;
  currentUser: string;
  role: UserRole;
  todayKey: string;
  shiftEventsMap: Record<string, ShiftEvent[]>;
  handoverLogs: CashHandoverLog[];
  counterSessions: CounterSession[];
  sales: SaleRecord[];
  refunds: RefundRecord[];
  products: Product[];
  closedToday?: ClosedShiftRecord;
  isShiftOpen: boolean;
  shiftBlockReason: 'none' | 'final_closed' | 'paused' | 'outside_hours';
  onCloseShift: (record: ClosedShiftRecord) => void;
  onOpenShift: () => void;
  onPauseCloseShift: () => void;
  onViewReport: (record: ClosedShiftRecord) => void;
}

export function ShiftCloseView({
  lang,
  currentUser,
  role,
  todayKey,
  shiftEventsMap,
  handoverLogs,
  counterSessions,
  sales,
  refunds,
  products,
  closedToday,
  isShiftOpen,
  shiftBlockReason,
  onCloseShift,
  onOpenShift,
  onPauseCloseShift,
  onViewReport,
}: ShiftCloseViewProps) {
  const t = STRINGS[lang];
  const [countedCashInput, setCountedCashInput] = useState('');
  const [countedStocks, setCountedStocks] = useState<Record<string, string>>({});
  const [confirming, setConfirming] = useState(false);
  const [confirmReopen, setConfirmReopen] = useState(false);

  const todayCounters = useMemo(
    () => counterSessions.filter((c) => c.dateKey === todayKey),
    [counterSessions, todayKey]
  );

  // Auto-computed Float Cash across ALL cashier counters today (no manual editing!)
  const openingCash = useMemo(
    () => todayCounters.reduce((sum, c) => sum + c.openingFloatCash, 0),
    [todayCounters]
  );

  const todaySales = useMemo(
    () => sales.filter((s) => getBdDateKeyFromIso(s.createdAt) === todayKey),
    [sales, todayKey]
  );

  const todayRefunds = useMemo(
    () => refunds.filter((r) => getBdDateKeyFromIso(r.createdAt) === todayKey),
    [refunds, todayKey]
  );

  const todayHandovers = useMemo(
    () => handoverLogs.filter((h) => h.dateKey === todayKey),
    [handoverLogs, todayKey]
  );

  const allTodayEvents = useMemo(() => {
    const list: ShiftEvent[] = [];
    const prefix = `${todayKey}:`;
    for (const [key, evs] of Object.entries(shiftEventsMap)) {
      if (!key.startsWith(prefix)) continue;
      const username = key.slice(prefix.length);
      for (const ev of evs) {
        list.push({ ...ev, username: ev.username || username });
      }
    }
    return list.sort((a, b) => a.at.localeCompare(b.at));
  }, [shiftEventsMap, todayKey]);

  const cashierBreakdowns = useMemo<CashierShiftBreakdown[]>(() => {
    const names = new Set<string>(APP_USERS.map((u) => u.username));
    for (const s of todaySales) {
      if (s.cashierName) names.add(s.cashierName);
    }
    for (const r of todayRefunds) {
      if (r.cashierName) names.add(r.cashierName);
    }
    for (const ev of allTodayEvents) {
      if (ev.username) names.add(ev.username);
    }

    return Array.from(names).map((name) => {
      const cSales = todaySales.filter(
        (s) => (s.cashierName || 'admin').toLowerCase() === name.toLowerCase()
      );
      const cRefunds = todayRefunds.filter(
        (r) => (r.cashierName || 'admin').toLowerCase() === name.toLowerCase()
      );
      const cEvents = allTodayEvents.filter(
        (e) => (e.username || '').toLowerCase() === name.toLowerCase()
      );
      const latestHandover = todayHandovers.find(
        (h) => h.cashierName.toLowerCase() === name.toLowerCase()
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

      let refundAmount = 0;
      let cashRefunds = 0;
      for (const r of cRefunds) {
        refundAmount += r.amount;
        cashRefunds += r.cashRefunded;
      }

      return {
        cashierName: name,
        role: getUserRole(name),
        orderCount: cSales.length,
        grossSales,
        refundCount: cRefunds.length,
        refundAmount,
        netSales: grossSales - refundAmount,
        cashSales,
        cashRefunds,
        digitalSales,
        dueSales,
        loginCount: cEvents.filter((e) => e.event === 'login').length,
        logoutCount: cEvents.filter((e) => e.event === 'logout').length,
        latestHandover,
      };
    });
  }, [todaySales, todayRefunds, allTodayEvents, todayHandovers]);

  const metrics = useMemo(() => {
    const refundedSaleIds = new Set(todayRefunds.map((r) => r.originalSaleId));

    let grossSales = 0;
    let totalCost = 0;
    let totalDiscount = 0;
    let cashSales = 0;
    let digitalSales = 0;
    let dueSales = 0;

    for (const s of todaySales) {
      grossSales += s.total;
      totalDiscount += s.discount;
      if (!refundedSaleIds.has(s.id)) {
        for (const item of s.items) {
          totalCost += (item.costPrice ?? item.price) * item.quantity;
        }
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

    let totalRefunds = 0;
    let cashRefunds = 0;
    let digitalRefunds = 0;
    for (const r of todayRefunds) {
      totalRefunds += r.amount;
      cashRefunds += r.cashRefunded;
      if (r.paymentMethod === 'bkash' || r.paymentMethod === 'nagad') {
        digitalRefunds += r.amount;
      }
    }

    const netSales = grossSales - totalRefunds;
    const netProfit = netSales - totalCost;
    const loginCount = allTodayEvents.filter((e) => e.event === 'login').length;
    const logoutCount = allTodayEvents.filter((e) => e.event === 'logout').length;

    return {
      grossSales,
      totalRefunds,
      cashRefunds,
      digitalRefunds,
      refundCount: todayRefunds.length,
      netSales,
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
  }, [todaySales, todayRefunds, allTodayEvents]);

  const expectedCash = Math.max(
    0,
    openingCash + metrics.cashSales - metrics.cashRefunds
  );
  const hasCountedCash = countedCashInput.trim() !== '';
  const countedCash = hasCountedCash
    ? Math.max(0, Math.round(Number(countedCashInput) || 0))
    : 0;
  const cashDiff = hasCountedCash ? countedCash - expectedCash : 0;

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
    if (closedToday || !hasCountedCash || role !== 'super_admin') return;
    const now = new Date().toISOString();
    const record: ClosedShiftRecord = {
      id: `sh-${todayKey}-${Date.now()}`,
      dateKey: todayKey,
      monthKey: todayKey.slice(0, 7),
      cashierName: currentUser,
      closedAt: now,
      loginCount: Math.max(1, metrics.loginCount),
      logoutCount: metrics.logoutCount,
      events: allTodayEvents,
      orderCount: metrics.orderCount,
      grossSales: metrics.grossSales,
      refundCount: metrics.refundCount,
      totalRefunds: metrics.totalRefunds,
      cashRefunds: metrics.cashRefunds,
      totalSales: metrics.netSales,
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
      cashierBreakdowns,
      stockAudits,
      stockMismatchCount,
    };
    setConfirming(false);
    onCloseShift(record);
  };

  if (shiftBlockReason === 'final_closed' && closedToday) {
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
                {stockOk
                  ? t.matchedShort
                  : t.stockMismatchSummary(closedToday.stockMismatchCount)}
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

          {role === 'super_admin' &&
            (!confirmReopen ? (
              <button
                type="button"
                onClick={() => setConfirmReopen(true)}
                className="w-full h-10 rounded-xl bg-white border border-[#0B6B46]/40 text-[#0B6B46] text-[13.5px] font-bold"
              >
                {t.shiftReopenBtn}
              </button>
            ) : (
              <div className="p-3 rounded-xl bg-[#FFF6ED] border border-[#FEDF89] space-y-2">
                <p className="text-[12.5px] font-semibold text-[#B54708] text-center leading-snug">
                  {t.shiftReopenConfirm}
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setConfirmReopen(false)}
                    className="h-9 rounded-lg bg-white border border-[#DCE0D9] text-[13px] font-semibold text-[#111814]"
                  >
                    {t.cancel}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setConfirmReopen(false);
                      onOpenShift();
                    }}
                    className="h-9 rounded-lg bg-[#0B6B46] text-white text-[13px] font-bold"
                  >
                    {t.shiftOpenBtn}
                  </button>
                </div>
              </div>
            ))}
        </div>

        <div className="bg-white border border-[#E2E5DF] rounded-2xl p-3.5 space-y-2">
          <div className="flex items-center justify-between text-[13px]">
            <span className="font-bold text-[#111814]">{t.shiftLogTitle}</span>
            <span className="text-[#5B655F] tabular-nums">
              {t.loginCountLabel}{' '}
              {toLocalDigits(
                closedToday.events.filter((e) => e.event === 'login').length,
                lang
              )}{' '}
              · {t.logoutCountLabel}{' '}
              {toLocalDigits(
                closedToday.events.filter((e) => e.event === 'logout').length,
                lang
              )}
            </span>
          </div>
          <div className="divide-y divide-[#F1F3EF] max-h-[160px] overflow-y-auto">
            {closedToday.events.map((ev, i) => (
              <div
                key={`${ev.at}-${i}`}
                className="py-1.5 flex items-center justify-between text-[12.5px]"
              >
                <span className="font-semibold text-[#3F4A43]">
                  {ev.username ? `${ev.username} · ` : ''}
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
      {/* Bangladesh Shift Window & Super Admin Shift Open/Close Controls */}
      <div
        className={`rounded-2xl border p-3.5 space-y-2.5 text-[12px] ${
          isShiftOpen
            ? 'bg-[#EFFAF4] border-[#B7E2C9] text-[#0B6B46]'
            : 'bg-[#FFF6ED] border-[#FEDF89] text-[#B54708]'
        }`}
      >
        <div className="flex items-start gap-2">
          <Clock className="w-4 h-4 shrink-0 mt-0.5" />
          <div className="min-w-0 leading-snug flex-1">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <p className="font-bold">{t.bdShiftWindowLabel}</p>
              <span
                className={`px-2 py-0.5 rounded-md text-[10.5px] font-bold ${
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
                      : t.bdOutsideShiftWindow.split('।')[0]}
              </span>
            </div>
            <p className="text-[#3F4A43] mt-0.5">
              {t.bdCurrentTimePrefix}: {formatBdTime(new Date(), lang)}
            </p>
            <p className="text-[#3F4A43] mt-0.5">{t.bdShiftWindowNote}</p>
          </div>
        </div>

        {role === 'super_admin' && (
          <div className="grid grid-cols-2 gap-2 pt-1">
            <button
              type="button"
              disabled={isShiftOpen}
              onClick={onOpenShift}
              className="h-9 rounded-xl bg-[#0B6B46] text-white text-[12.5px] font-bold disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {t.shiftOpenBtn}
            </button>
            <button
              type="button"
              disabled={!isShiftOpen}
              onClick={onPauseCloseShift}
              className="h-9 rounded-xl bg-white border border-[#B42318]/40 text-[#B42318] text-[12.5px] font-bold disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {t.shiftPauseCloseBtn}
            </button>
          </div>
        )}
      </div>

      {/* All Cashiers Consolidated Summary */}
      <div className="bg-white border border-[#E2E5DF] rounded-2xl p-3.5 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-[14px] font-bold text-[#111814] flex items-center gap-1.5">
            <Users className="w-4 h-4 text-[#0B6B46]" />
            <span>{t.allCashiersTitle}</span>
          </h3>
          <span className="text-[11.5px] font-semibold text-[#5B655F] tabular-nums">
            {toLocalDigits(todayKey, lang)}
          </span>
        </div>

        <div className="divide-y divide-[#ECEFE9] border border-[#ECEFE9] rounded-xl overflow-hidden">
          {cashierBreakdowns.map((c) => {
            const ho = c.latestHandover;
            return (
              <div key={c.cashierName} className="p-2.5 space-y-1 text-[12px]">
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <span className="font-bold text-[#111814] text-[13.5px]">
                      {c.cashierName}
                    </span>
                    <span className="ml-1.5 text-[11px] font-semibold text-[#5B655F]">
                      {getRoleLabel(c.role, lang)}
                    </span>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-md text-[10.5px] font-bold whitespace-nowrap ${
                      !ho
                        ? 'bg-[#F3F4F1] text-[#5B655F]'
                        : ho.diff === 0
                          ? 'bg-[#E8F6EE] text-[#0B6B46]'
                          : 'bg-[#FEF3F2] text-[#B42318]'
                    }`}
                  >
                    {!ho
                      ? t.cashierNoHandover
                      : ho.diff === 0
                        ? t.cashierHandoverOk
                        : t.cashierHandoverMismatch}
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-1.5 text-[11.5px] pt-0.5">
                  <div>
                    <span className="text-[#6B756F]">{t.grossSalesLabel}: </span>
                    <strong className="tabular-nums text-[#111814]">
                      {formatCurrency(c.grossSales, lang)}
                    </strong>
                  </div>
                  <div>
                    <span className="text-[#6B756F]">{t.refundBadge}: </span>
                    <strong className="tabular-nums text-[#B42318]">
                      −{formatCurrency(c.refundAmount, lang)}
                    </strong>
                  </div>
                  <div className="text-right">
                    <span className="text-[#6B756F]">{t.totalOrders}: </span>
                    <strong className="tabular-nums text-[#111814]">
                      {toLocalDigits(c.orderCount, lang)}
                    </strong>
                  </div>
                </div>

                <p className="text-[11px] text-[#5B655F] tabular-nums">
                  {t.cashSalesLabel}: {formatCurrency(c.cashSales, lang)} ·{' '}
                  {t.loginCountLabel}: {toLocalDigits(c.loginCount, lang)} ·{' '}
                  {t.logoutCountLabel}: {toLocalDigits(c.logoutCount, lang)}
                </p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Auto Sales & Profit/Loss Analysis (Refunds Separate) */}
      <div className="bg-white border border-[#E2E5DF] rounded-2xl p-3.5 space-y-2 text-[13px]">
        <h3 className="text-[14px] font-bold text-[#111814]">
          {t.profitLossTitle}
        </h3>
        <div className="flex justify-between">
          <span className="text-[#5B655F]">
            {t.grossSalesLabel} ({t.ordersCount(metrics.orderCount)})
          </span>
          <span className="font-bold tabular-nums">
            {formatCurrency(metrics.grossSales, lang)}
          </span>
        </div>
        <div className="flex justify-between text-[#B42318]">
          <span className="inline-flex items-center gap-1 font-medium">
            <RotateCcw className="w-3.5 h-3.5" />
            <span>
              {t.totalRefundsLabel} ({t.ordersCount(metrics.refundCount)})
            </span>
          </span>
          <span className="font-bold tabular-nums">
            −{formatCurrency(metrics.totalRefunds, lang)}
          </span>
        </div>
        <div className="flex justify-between pt-1 border-t border-[#ECEFE9]">
          <span className="font-semibold text-[#111814]">{t.netSalesLabel}</span>
          <span className="font-bold text-[#0B6B46] tabular-nums">
            {formatCurrency(metrics.netSales, lang)}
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

      {/* Separate Refund Log */}
      {todayRefunds.length > 0 && (
        <div className="bg-[#FEF3F2] border border-[#FECDCA] rounded-2xl p-3.5 space-y-2">
          <div className="flex items-center justify-between text-[13px] font-bold text-[#B42318]">
            <span className="inline-flex items-center gap-1">
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{t.refundSectionTitle}</span>
            </span>
            <span className="tabular-nums">
              −{formatCurrency(metrics.totalRefunds, lang)}
            </span>
          </div>
          <div className="divide-y divide-[#FECDCA]/70 max-h-[120px] overflow-y-auto">
            {todayRefunds.map((r) => (
              <div
                key={r.id}
                className="py-1.5 flex items-center justify-between gap-2 text-[12px] text-[#7A271A]"
              >
                <div className="min-w-0">
                  <span className="font-bold tabular-nums">
                    {toLocalDigits(r.invoiceNo, lang)}
                  </span>
                  <span className="opacity-80">
                    {' '}
                    · {r.cashierName} · {formatTime(r.createdAt, lang)}
                  </span>
                </div>
                <span className="font-bold tabular-nums shrink-0">
                  −{formatCurrency(r.amount, lang)}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Cash Reconciliation (Auto Expected + Required Counted Input) */}
      <div className="bg-white border border-[#E2E5DF] rounded-2xl p-3.5 space-y-2.5">
        <h3 className="text-[14px] font-bold text-[#111814]">
          {t.cashCheckTitle}
        </h3>

        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <span className="flex items-center gap-1 text-[12px] font-semibold text-[#3F4A43] mb-1">
              <Lock className="w-3 h-3 text-[#0B6B46]" />
              <span className="truncate">{t.dailyTotalFloat}</span>
            </span>
            <div
              aria-readonly="true"
              className="w-full h-10 px-3 rounded-xl bg-[#ECEFE9] border border-[#DCE0D9] text-[14.5px] font-bold text-[#525D56] tabular-nums flex items-center justify-between"
            >
              <span>{formatCurrency(openingCash, lang)}</span>
              <span className="text-[9.5px] font-bold text-[#0B6B46] bg-[#E8F6EE] px-1 rounded">
                {t.stockAutoBadge}
              </span>
            </div>
          </div>
          <div>
            <label
              htmlFor="shift-counted-cash"
              className="block text-[12px] font-bold text-[#111814] mb-1"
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
              placeholder={t.logoutCountedPlaceholder}
              className="w-full h-10 px-3 rounded-xl bg-white border-2 border-[#DCE0D9] text-[15px] font-bold tabular-nums focus:outline-none focus:border-[#0B6B46]"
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
          <div className="flex justify-between text-[#B42318]">
            <span>{t.cashRefundsLabel}</span>
            <span className="tabular-nums">
              −{formatCurrency(metrics.cashRefunds, lang)}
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
          <div className="flex justify-between font-bold text-[#111814] text-[14px] pt-1.5 border-t border-[#ECEFE9]">
            <span>{t.expectedCashLabel}</span>
            <span className="tabular-nums text-[#0B6B46]">
              {formatCurrency(expectedCash, lang)}
            </span>
          </div>
        </div>

        {!hasCountedCash ? (
          <div className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-[12.5px] font-semibold bg-[#F6F7F5] border border-[#E2E5DF] text-[#525D56]">
            <Lock className="w-4 h-4 shrink-0" />
            <span>{t.countedCashRequired}</span>
          </div>
        ) : (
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
        )}
      </div>

      {/* Combined Login/Logout History */}
      {allTodayEvents.length > 0 && (
        <div className="bg-white border border-[#E2E5DF] rounded-2xl p-3.5 space-y-2">
          <div className="flex items-center justify-between text-[13px]">
            <span className="font-bold text-[#111814]">{t.shiftLogTitle}</span>
            <span className="text-[#5B655F] tabular-nums text-[12px]">
              {t.loginCountLabel}: {toLocalDigits(metrics.loginCount, lang)} ·{' '}
              {t.logoutCountLabel}: {toLocalDigits(metrics.logoutCount, lang)}
            </span>
          </div>
          <div className="max-h-[120px] overflow-y-auto divide-y divide-[#F1F3EF]">
            {allTodayEvents
              .slice()
              .reverse()
              .map((ev, i) => (
                <div
                  key={`${ev.at}-${i}`}
                  className="py-1 flex items-center justify-between text-[12px]"
                >
                  <span className="inline-flex items-center gap-1 text-[#3F4A43] font-medium">
                    <Clock className="w-3 h-3 text-[#8A948D]" />
                    <span>
                      {ev.username ? `${ev.username} · ` : ''}
                      {ev.event === 'login' ? t.eventLogin : t.eventLogout}
                    </span>
                  </span>
                  <span className="text-[#5B655F] tabular-nums">
                    {formatTime(ev.at, lang)}
                  </span>
                </div>
              ))}
          </div>
        </div>
      )}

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

      {role !== 'super_admin' ? (
        <div className="p-3 rounded-2xl bg-[#F6F7F5] border border-[#E2E5DF] text-[12.5px] font-semibold text-[#525D56] text-center">
          {t.onlyAdminCloseShift}
        </div>
      ) : !confirming ? (
        <button
          type="button"
          disabled={!hasCountedCash}
          onClick={() => setConfirming(true)}
          className="w-full h-12 rounded-xl bg-[#111814] hover:bg-[#1F2B24] active:scale-[0.98] disabled:opacity-45 disabled:cursor-not-allowed text-white text-[15px] font-semibold flex items-center justify-center gap-2 transition-all"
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
