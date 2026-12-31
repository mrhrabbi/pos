import { useMemo, useState } from 'react';
import { ChevronRight, RotateCcw } from 'lucide-react';
import {
  STRINGS,
  formatCurrency,
  formatTime,
  getPaymentLabel,
  toLocalDigits,
} from '../i18n';
import type {
  CashHandoverLog,
  ClosedShiftRecord,
  CounterSession,
  Language,
  Product,
  RefundRecord,
  SaleRecord,
  ShiftEvent,
  UserRole,
} from '../types';
import { MonthlyArchiveView } from './MonthlyArchiveView';
import { ShiftCloseView } from './ShiftCloseView';
import { ShiftReportModal } from './ShiftReportModal';

type SalesFilter = 'all' | 'cash' | 'digital' | 'due';
type SalesSubTab = 'list' | 'shift' | 'archive';

interface SalesViewProps {
  lang: Language;
  currentUser: string;
  role: UserRole;
  todayKey: string;
  sales: SaleRecord[];
  refunds: RefundRecord[];
  products: Product[];
  shiftEventsMap: Record<string, ShiftEvent[]>;
  handoverLogs: CashHandoverLog[];
  counterSessions: CounterSession[];
  archivedShifts: ClosedShiftRecord[];
  closedToday?: ClosedShiftRecord;
  isShiftOpen: boolean;
  shiftBlockReason: 'none' | 'final_closed' | 'paused' | 'outside_hours';
  onSelectSale: (sale: SaleRecord) => void;
  onCloseShift: (record: ClosedShiftRecord) => void;
  onOpenShift: () => void;
  onPauseCloseShift: () => void;
}

export function SalesView({
  lang,
  currentUser,
  role,
  todayKey,
  sales,
  refunds,
  products,
  shiftEventsMap,
  handoverLogs,
  counterSessions,
  archivedShifts,
  closedToday,
  isShiftOpen,
  shiftBlockReason,
  onSelectSale,
  onCloseShift,
  onOpenShift,
  onPauseCloseShift,
}: SalesViewProps) {
  const t = STRINGS[lang];
  const [subTab, setSubTab] = useState<SalesSubTab>('list');
  const [filter, setFilter] = useState<SalesFilter>('all');
  const [viewingReport, setViewingReport] = useState<ClosedShiftRecord | null>(
    null
  );

  const refundedSaleIds = useMemo(
    () => new Set(refunds.map((r) => r.originalSaleId)),
    [refunds]
  );

  const summary = useMemo(() => {
    let grossAmount = 0;
    let totalDue = 0;
    let totalProfit = 0;
    let totalRefunds = 0;

    for (const r of refunds) {
      totalRefunds += r.amount;
    }

    for (const s of sales) {
      grossAmount += s.total;
      if (!refundedSaleIds.has(s.id)) {
        let cost = 0;
        for (const item of s.items) {
          cost += (item.costPrice ?? item.price) * item.quantity;
        }
        totalProfit += s.total - cost;
      }

      if (!refundedSaleIds.has(s.id)) {
        if (s.paymentMethod === 'due') {
          totalDue += s.total;
        } else if (s.paymentMethod === 'cash' && s.received < s.total) {
          totalDue += s.total - s.received;
        }
      }
    }
    return {
      grossAmount,
      totalRefunds,
      netAmount: grossAmount - totalRefunds,
      totalDue,
      totalProfit,
      count: sales.length,
    };
  }, [sales, refunds, refundedSaleIds]);

  const filtered = useMemo(() => {
    return sales.filter((s) => {
      if (filter === 'all') return true;
      if (filter === 'cash') return s.paymentMethod === 'cash';
      if (filter === 'digital') {
        return s.paymentMethod === 'bkash' || s.paymentMethod === 'nagad';
      }
      return s.paymentMethod === 'due';
    });
  }, [sales, filter]);

  const filters: { id: SalesFilter; label: string }[] = [
    { id: 'all', label: t.filterAll },
    { id: 'cash', label: t.filterCash },
    { id: 'digital', label: t.filterDigital },
    { id: 'due', label: t.filterDue },
  ];

  const subTabs: { id: SalesSubTab; label: string }[] = [
    { id: 'list', label: t.salesSubTabList },
    { id: 'shift', label: t.salesSubTabShift },
    { id: 'archive', label: t.salesSubTabArchive },
  ];

  return (
    <div className="pb-20 px-3 pt-3 space-y-3">
      <div
        className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#ECEFE9] border border-[#DFE3DC]"
        role="tablist"
      >
        {subTabs.map((tab) => {
          const active = subTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setSubTab(tab.id)}
              className={`h-9 px-2 rounded-lg text-[12.5px] font-semibold whitespace-nowrap truncate transition-colors ${
                active
                  ? 'bg-white text-[#0B6B46] shadow-xs'
                  : 'text-[#525D56] hover:text-[#111814]'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {subTab === 'shift' && (
        <ShiftCloseView
          lang={lang}
          currentUser={currentUser}
          role={role}
          todayKey={todayKey}
          shiftEventsMap={shiftEventsMap}
          handoverLogs={handoverLogs}
          counterSessions={counterSessions}
          sales={sales}
          refunds={refunds}
          products={products}
          closedToday={closedToday}
          isShiftOpen={isShiftOpen}
          shiftBlockReason={shiftBlockReason}
          onCloseShift={(rec) => {
            onCloseShift(rec);
            setViewingReport(rec);
          }}
          onOpenShift={onOpenShift}
          onPauseCloseShift={onPauseCloseShift}
          onViewReport={(rec) => setViewingReport(rec)}
        />
      )}

      {subTab === 'archive' && (
        <MonthlyArchiveView
          lang={lang}
          archivedShifts={archivedShifts}
          onSelectReport={(rec) => setViewingReport(rec)}
        />
      )}

      {subTab === 'list' && (
        <>
          <div className="grid grid-cols-3 gap-2">
            <div className="bg-white border border-[#E2E5DF] rounded-2xl p-3">
              <p className="text-[11.5px] text-[#5B655F] font-medium truncate">
                {t.netSalesLabel}
              </p>
              <p className="mt-1 text-[18px] leading-tight font-bold text-[#0B6B46] tabular-nums truncate">
                {formatCurrency(summary.netAmount, lang)}
              </p>
            </div>
            <div className="bg-white border border-[#E2E5DF] rounded-2xl p-3">
              <p className="text-[11.5px] text-[#5B655F] font-medium truncate">
                {summary.totalProfit >= 0 ? t.totalProfit : t.netLossLabel}
              </p>
              <p
                className={`mt-1 text-[18px] leading-tight font-bold tabular-nums truncate ${
                  summary.totalProfit >= 0 ? 'text-[#111814]' : 'text-[#B42318]'
                }`}
              >
                {formatCurrency(summary.totalProfit, lang)}
              </p>
            </div>
            <div className="bg-white border border-[#E2E5DF] rounded-2xl p-3">
              <p className="text-[11.5px] text-[#5B655F] font-medium truncate">
                {t.totalOrders}
              </p>
              <p className="mt-1 text-[18px] leading-tight font-bold text-[#111814] tabular-nums truncate">
                {t.ordersCount(summary.count)}
              </p>
            </div>
          </div>

          {summary.totalRefunds > 0 && (
            <div className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-[#FEF3F2] border border-[#FECDCA] text-[13px]">
              <span className="font-semibold text-[#B42318] inline-flex items-center gap-1.5">
                <RotateCcw className="w-3.5 h-3.5" />
                <span>
                  {t.totalRefundsLabel} ({t.ordersCount(refunds.length)})
                </span>
              </span>
              <span className="font-bold text-[#B42318] tabular-nums">
                −{formatCurrency(summary.totalRefunds, lang)}
              </span>
            </div>
          )}

          {summary.totalDue > 0 && (
            <div className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-[#FFF6ED] border border-[#FEDF89] text-[13.5px]">
              <span className="font-semibold text-[#B54708]">{t.totalDue}</span>
              <span className="font-bold text-[#B54708] tabular-nums">
                {formatCurrency(summary.totalDue, lang)}
              </span>
            </div>
          )}

          <div className="grid grid-cols-4 gap-1.5" role="tablist">
            {filters.map((f) => {
              const active = filter === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setFilter(f.id)}
                  className={`h-9 rounded-lg text-[13px] font-semibold whitespace-nowrap transition-colors ${
                    active
                      ? 'bg-[#0B6B46] text-white'
                      : 'bg-white border border-[#E2E5DF] text-[#3F4A43]'
                  }`}
                >
                  {f.label}
                </button>
              );
            })}
          </div>

          {filtered.length === 0 ? (
            <div className="bg-white border border-[#E2E5DF] rounded-2xl px-6 py-14 text-center">
              <p className="text-[15.5px] font-semibold text-[#1D2620]">
                {t.noSalesYet}
              </p>
              <p className="mt-1 text-[13px] text-[#5B655F]">
                {t.noSalesHint}
              </p>
            </div>
          ) : (
            <div className="bg-white border border-[#E2E5DF] rounded-2xl overflow-hidden divide-y divide-[#ECEFE9]">
              {filtered.map((sale) => {
                const isRefunded = refundedSaleIds.has(sale.id);
                const itemCount = sale.items.reduce(
                  (sum, i) => sum + i.quantity,
                  0
                );
                return (
                  <button
                    key={sale.id}
                    type="button"
                    onClick={() => onSelectSale(sale)}
                    className={`w-full px-3.5 py-3 flex items-center justify-between gap-3 text-left hover:bg-[#F8F9F7] active:bg-[#F1F3EF] transition-colors ${
                      isRefunded ? 'bg-[#FEF3F2]/40' : ''
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-[14.5px] font-bold text-[#111814] tabular-nums">
                          {toLocalDigits(sale.invoiceNo, lang)}
                        </span>
                        {isRefunded && (
                          <span className="px-1.5 py-0.5 rounded bg-[#FEF3F2] border border-[#FECDCA] text-[#B42318] text-[10px] font-bold">
                            {t.refundBadge}
                          </span>
                        )}
                        {sale.customerName && (
                          <span className="text-[13px] text-[#525D56] truncate">
                            · {sale.customerName}
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-[12.5px] text-[#5B655F] flex items-center gap-1.5 flex-wrap">
                        <span>{formatTime(sale.createdAt, lang)}</span>
                        <span aria-hidden="true">·</span>
                        <span>{t.itemsCount(itemCount)}</span>
                        <span aria-hidden="true">·</span>
                        <span
                          className={
                            sale.paymentMethod === 'due'
                              ? 'text-[#B42318] font-semibold'
                              : ''
                          }
                        >
                          {getPaymentLabel(sale.paymentMethod, lang)}
                        </span>
                        {sale.cashierName && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>{sale.cashierName}</span>
                          </>
                        )}
                      </p>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <span
                        className={`text-[15px] font-bold tabular-nums ${
                          isRefunded
                            ? 'line-through text-[#B42318]'
                            : 'text-[#111814]'
                        }`}
                      >
                        {formatCurrency(sale.total, lang)}
                      </span>
                      <ChevronRight className="w-4 h-4 text-[#8A948D]" />
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </>
      )}

      {viewingReport && (
        <ShiftReportModal
          lang={lang}
          record={viewingReport}
          onClose={() => setViewingReport(null)}
        />
      )}
    </div>
  );
}
