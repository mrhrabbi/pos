import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { STRINGS, formatCurrency, toLocalDigits } from '../i18n';
import type { ClosedShiftRecord, Language } from '../types';

interface MonthlyArchiveViewProps {
  lang: Language;
  archivedShifts: ClosedShiftRecord[];
  onSelectReport: (record: ClosedShiftRecord) => void;
}

const BN_MONTHS = [
  'জানুয়ারি', 'ফেব্রুয়ারি', 'মার্চ', 'এপ্রিল', 'মে', 'জুন',
  'জুলাই', 'আগস্ট', 'সেপ্টেম্বর', 'অক্টোবর', 'নভেম্বর', 'ডিসেম্বর',
];

const EN_MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

function formatMonthLabel(monthKey: string, lang: Language): string {
  const [y, m] = monthKey.split('-').map(Number);
  const name = lang === 'bn' ? BN_MONTHS[(m || 1) - 1] : EN_MONTHS[(m || 1) - 1];
  return `${name ?? ''} ${toLocalDigits(y || 2026, lang)}`;
}

function shiftMonth(monthKey: string, delta: number): string {
  const [y, m] = monthKey.split('-').map(Number);
  const date = new Date(y || 2026, (m || 1) - 1 + delta, 1);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

export function MonthlyArchiveView({
  lang,
  archivedShifts,
  onSelectReport,
}: MonthlyArchiveViewProps) {
  const t = STRINGS[lang];
  const [monthKey, setMonthKey] = useState(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  });

  const monthRecords = useMemo(
    () =>
      archivedShifts
        .filter((s) => s.monthKey === monthKey)
        .sort((a, b) => b.dateKey.localeCompare(a.dateKey)),
    [archivedShifts, monthKey]
  );

  const summary = useMemo(() => {
    let sales = 0;
    let profit = 0;
    let mismatchDays = 0;
    for (const r of monthRecords) {
      sales += r.totalSales;
      profit += r.netProfit;
      if (r.cashDiff !== 0 || r.stockMismatchCount > 0) mismatchDays++;
    }
    return { sales, profit, count: monthRecords.length, mismatchDays };
  }, [monthRecords]);

  return (
    <div className="space-y-3">
      <div className="bg-white border border-[#E2E5DF] rounded-2xl p-2 flex items-center justify-between">
        <button
          type="button"
          onClick={() => setMonthKey((m) => shiftMonth(m, -1))}
          aria-label="Previous month"
          className="w-10 h-10 rounded-xl flex items-center justify-center text-[#3F4A43] hover:bg-[#F3F4F1]"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>
        <span className="text-[15.5px] font-bold text-[#111814]">
          {formatMonthLabel(monthKey, lang)}
        </span>
        <button
          type="button"
          onClick={() => setMonthKey((m) => shiftMonth(m, 1))}
          aria-label="Next month"
          className="w-10 h-10 rounded-xl flex items-center justify-center text-[#3F4A43] hover:bg-[#F3F4F1]"
        >
          <ChevronRight className="w-5 h-5" />
        </button>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div className="bg-white border border-[#E2E5DF] rounded-2xl p-3">
          <p className="text-[11.5px] text-[#5B655F] font-medium">
            {t.todaySales}
          </p>
          <p className="mt-0.5 text-[18px] font-bold text-[#0B6B46] tabular-nums">
            {formatCurrency(summary.sales, lang)}
          </p>
        </div>
        <div className="bg-white border border-[#E2E5DF] rounded-2xl p-3">
          <p className="text-[11.5px] text-[#5B655F] font-medium">
            {summary.profit >= 0 ? t.netProfitLabel : t.netLossLabel}
          </p>
          <p
            className={`mt-0.5 text-[18px] font-bold tabular-nums ${
              summary.profit >= 0 ? 'text-[#111814]' : 'text-[#B42318]'
            }`}
          >
            {summary.profit >= 0 ? '+' : '−'}
            {formatCurrency(Math.abs(summary.profit), lang)}
          </p>
        </div>
        <div className="bg-white border border-[#E2E5DF] rounded-2xl p-3">
          <p className="text-[11.5px] text-[#5B655F] font-medium">
            {t.archiveShiftsCount}
          </p>
          <p className="mt-0.5 text-[18px] font-bold text-[#111814] tabular-nums">
            {t.ordersCount(summary.count)}
          </p>
        </div>
        <div className="bg-white border border-[#E2E5DF] rounded-2xl p-3">
          <p className="text-[11.5px] text-[#5B655F] font-medium">
            {t.archiveMismatchDays}
          </p>
          <p
            className={`mt-0.5 text-[18px] font-bold tabular-nums ${
              summary.mismatchDays > 0 ? 'text-[#B42318]' : 'text-[#0B6B46]'
            }`}
          >
            {t.ordersCount(summary.mismatchDays)}
          </p>
        </div>
      </div>

      {monthRecords.length === 0 ? (
        <div className="bg-white border border-[#E2E5DF] rounded-2xl px-6 py-12 text-center">
          <p className="text-[14.5px] font-semibold text-[#1D2620]">
            {t.archiveEmpty}
          </p>
        </div>
      ) : (
        <div className="bg-white border border-[#E2E5DF] rounded-2xl overflow-hidden divide-y divide-[#ECEFE9]">
          {monthRecords.map((rec) => {
            const cashOk = rec.cashDiff === 0;
            const stockOk = rec.stockMismatchCount === 0;
            return (
              <button
                key={rec.id}
                type="button"
                onClick={() => onSelectReport(rec)}
                className="w-full px-3.5 py-3 flex items-center justify-between gap-2 text-left hover:bg-[#F8F9F7] active:bg-[#F1F3EF]"
              >
                <div className="min-w-0">
                  <p className="text-[14.5px] font-bold text-[#111814] tabular-nums">
                    {toLocalDigits(rec.dateKey, lang)}{' '}
                    <span className="text-[12.5px] font-normal text-[#5B655F]">
                      · {rec.cashierName}
                    </span>
                  </p>
                  <p className="mt-0.5 text-[11.5px] flex items-center gap-2 flex-wrap">
                    <span
                      className={`inline-flex items-center gap-0.5 font-semibold ${
                        cashOk ? 'text-[#0B6B46]' : 'text-[#B42318]'
                      }`}
                    >
                      {cashOk ? (
                        <CheckCircle2 className="w-3 h-3" />
                      ) : (
                        <AlertTriangle className="w-3 h-3" />
                      )}
                      {t.cashCheckTitle.split(' ')[0]}:{' '}
                      {cashOk ? t.matchedShort : t.mismatchShort}
                    </span>
                    <span
                      className={`inline-flex items-center gap-0.5 font-semibold ${
                        stockOk ? 'text-[#0B6B46]' : 'text-[#B42318]'
                      }`}
                    >
                      {stockOk ? (
                        <CheckCircle2 className="w-3 h-3" />
                      ) : (
                        <AlertTriangle className="w-3 h-3" />
                      )}
                      {t.stock}: {stockOk ? t.matchedShort : t.mismatchShort}
                    </span>
                  </p>
                </div>

                <div className="text-right shrink-0 flex items-center gap-1">
                  <div>
                    <p className="text-[14.5px] font-bold text-[#111814] tabular-nums">
                      {formatCurrency(rec.totalSales, lang)}
                    </p>
                    <p
                      className={`text-[11px] font-semibold tabular-nums ${
                        rec.netProfit >= 0 ? 'text-[#0B6B46]' : 'text-[#B42318]'
                      }`}
                    >
                      {rec.netProfit >= 0 ? '+' : '−'}
                      {formatCurrency(Math.abs(rec.netProfit), lang)}
                    </p>
                  </div>
                  <ChevronRight className="w-4 h-4 text-[#8A948D]" />
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
