import { useEffect } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Printer,
  X,
} from 'lucide-react';
import {
  STRINGS,
  formatCurrency,
  formatDateTime,
  toLocalDigits,
} from '../i18n';
import type { ClosedShiftRecord, Language } from '../types';
import { BrandLogo } from './BrandLogo';

interface ShiftReportModalProps {
  lang: Language;
  record: ClosedShiftRecord;
  onClose: () => void;
}

export function ShiftReportModal({
  lang,
  record,
  onClose,
}: ShiftReportModalProps) {
  const t = STRINGS[lang];

  useEffect(() => {
    document.body.dataset.printMode = 'receipt';
    return () => {
      delete document.body.dataset.printMode;
    };
  }, []);

  const cashOk = record.cashDiff === 0;
  const stockOk = record.stockMismatchCount === 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3.5"
      role="dialog"
      aria-modal="true"
      aria-label={t.archiveReportTitle}
    >
      <button
        type="button"
        aria-label={t.close}
        onClick={onClose}
        className="absolute inset-0 bg-black/55 backdrop-blur-[1.5px] animate-fade-in no-print"
      />

      <div className="relative w-full max-w-[390px] max-h-[92dvh] bg-white rounded-2xl shadow-2xl flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3 border-b border-[#E6E9E4] no-print">
          <span className="text-[15px] font-bold text-[#111814]">
            {t.archiveReportTitle}
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="w-9 h-9 flex items-center justify-center rounded-xl text-[#525D56] hover:bg-[#F3F4F1]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div
          id="receipt-print-area"
          data-paper-size="auto"
          className="flex-1 overflow-y-auto px-5 py-4 text-[#111814] space-y-3"
        >
          <div className="receipt-block flex flex-col items-center text-center pb-3 border-b-2 border-[#111814]">
            <BrandLogo className="w-9 h-9 mb-1" />
            <h2 className="text-[20px] font-bold leading-tight">
              {t.storeName}
            </h2>
            <p className="text-[12px] font-semibold text-[#3F4A43]">
              {t.archiveReportTitle}
            </p>
            <p className="text-[11.5px] text-[#5B655F] tabular-nums mt-0.5">
              {toLocalDigits(record.dateKey, lang)} · {record.cashierName}
            </p>
          </div>

          <div className="receipt-block text-[12px] space-y-1 pb-2.5 border-b border-dashed border-[#BFC7C1]">
            <div className="flex justify-between">
              <span className="text-[#5B655F]">{t.shiftDate}</span>
              <span className="font-semibold tabular-nums">
                {formatDateTime(record.closedAt, lang)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#5B655F]">
                {t.loginCountLabel} / {t.logoutCountLabel}
              </span>
              <span className="font-semibold tabular-nums">
                {toLocalDigits(record.loginCount, lang)} /{' '}
                {toLocalDigits(record.logoutCount, lang)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#5B655F]">{t.totalOrders}</span>
              <span className="font-semibold tabular-nums">
                {t.ordersCount(record.orderCount)}
              </span>
            </div>
          </div>

          <div className="receipt-block text-[12.5px] space-y-1 pb-2.5 border-b border-dashed border-[#BFC7C1]">
            <p className="font-bold text-[#111814] pb-1">{t.profitLossTitle}</p>
            <div className="flex justify-between">
              <span className="text-[#5B655F]">{t.grossSalesLabel}</span>
              <span className="font-bold tabular-nums">
                {formatCurrency(record.grossSales ?? record.totalSales, lang)}
              </span>
            </div>
            {(record.totalRefunds ?? 0) > 0 && (
              <div className="flex justify-between text-[#B42318]">
                <span>
                  {t.totalRefundsLabel} ({toLocalDigits(record.refundCount ?? 0, lang)})
                </span>
                <span className="tabular-nums font-semibold">
                  −{formatCurrency(record.totalRefunds ?? 0, lang)}
                </span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-[#5B655F]">{t.netSalesLabel}</span>
              <span className="font-bold tabular-nums">
                {formatCurrency(record.totalSales, lang)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#5B655F]">{t.totalCostLabel}</span>
              <span className="tabular-nums">
                {formatCurrency(record.totalCost, lang)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#5B655F]">{t.discount}</span>
              <span className="tabular-nums">
                −{formatCurrency(record.totalDiscount, lang)}
              </span>
            </div>
            <div className="flex justify-between pt-1 border-t border-[#ECEFE9] font-bold">
              <span>
                {record.netProfit >= 0 ? t.netProfitLabel : t.netLossLabel}
              </span>
              <span
                className={`tabular-nums ${
                  record.netProfit >= 0 ? 'text-[#0B6B46]' : 'text-[#B42318]'
                }`}
              >
                {record.netProfit >= 0 ? '+' : '−'}
                {formatCurrency(Math.abs(record.netProfit), lang)}
              </span>
            </div>
          </div>

          {record.cashierBreakdowns && record.cashierBreakdowns.length > 0 && (
            <div className="receipt-block text-[11.5px] space-y-1 pb-2.5 border-b border-dashed border-[#BFC7C1]">
              <p className="font-bold text-[#111814] pb-0.5 text-[12px]">
                {t.allCashiersTitle}
              </p>
              {record.cashierBreakdowns.map((c) => (
                <div
                  key={c.cashierName}
                  className="flex justify-between gap-2 tabular-nums"
                >
                  <span className="font-semibold">
                    {c.cashierName} ({toLocalDigits(c.orderCount, lang)})
                  </span>
                  <span>
                    {formatCurrency(c.grossSales, lang)}
                    {c.refundAmount > 0
                      ? ` / −${formatCurrency(c.refundAmount, lang)}`
                      : ''}
                  </span>
                </div>
              ))}
            </div>
          )}

          <div className="receipt-block text-[12.5px] space-y-1 pb-2.5 border-b border-dashed border-[#BFC7C1]">
            <p className="font-bold text-[#111814] pb-1">{t.cashCheckTitle}</p>
            <div className="flex justify-between">
              <span className="text-[#5B655F]">{t.openingCashLabel}</span>
              <span className="tabular-nums">
                {formatCurrency(record.openingCash, lang)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#5B655F]">{t.cashSalesLabel}</span>
              <span className="tabular-nums">
                {formatCurrency(record.cashSales, lang)}
              </span>
            </div>
            {(record.cashRefunds ?? 0) > 0 && (
              <div className="flex justify-between text-[#B42318]">
                <span>{t.cashRefundsLabel}</span>
                <span className="tabular-nums">
                  −{formatCurrency(record.cashRefunds ?? 0, lang)}
                </span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-[#5B655F]">{t.digitalSalesLabel}</span>
              <span className="tabular-nums">
                {formatCurrency(record.digitalSales, lang)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#5B655F]">{t.dueSalesLabel}</span>
              <span className="tabular-nums">
                {formatCurrency(record.dueSales, lang)}
              </span>
            </div>
            <div className="flex justify-between pt-1 border-t border-[#ECEFE9]">
              <span className="text-[#5B655F]">{t.expectedCashLabel}</span>
              <span className="font-bold tabular-nums">
                {formatCurrency(record.expectedCash, lang)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#5B655F]">{t.countedCashLabel}</span>
              <span className="font-bold tabular-nums">
                {formatCurrency(record.countedCash, lang)}
              </span>
            </div>
            <div
              className={`mt-1.5 flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[12px] font-bold ${
                cashOk
                  ? 'bg-[#E8F6EE] text-[#0B6B46]'
                  : 'bg-[#FEF3F2] text-[#B42318]'
              }`}
            >
              {cashOk ? (
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
              ) : (
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
              )}
              <span>
                {cashOk
                  ? t.cashMatched
                  : record.cashDiff < 0
                    ? t.cashShort(formatCurrency(Math.abs(record.cashDiff), lang))
                    : t.cashOver(formatCurrency(record.cashDiff, lang))}
              </span>
            </div>
          </div>

          <div className="receipt-block text-[12px] space-y-1.5">
            <div className="flex items-center justify-between">
              <p className="font-bold text-[#111814]">{t.stockCheckTitle}</p>
              <span
                className={`text-[11px] font-bold ${
                  stockOk ? 'text-[#0B6B46]' : 'text-[#B42318]'
                }`}
              >
                {stockOk ? t.matchedShort : t.mismatchShort}
              </span>
            </div>

            <div className="divide-y divide-[#F1F3EF] border border-[#E6E9E4] rounded-xl overflow-hidden">
              {record.stockAudits.map((row) => (
                <div
                  key={row.productId}
                  className="receipt-row px-2.5 py-1.5 flex items-center justify-between gap-2 text-[11.5px]"
                >
                  <span className="truncate font-medium">
                    {lang === 'bn' ? row.nameBn : row.nameEn}
                  </span>
                  <span className="tabular-nums shrink-0 text-[#525D56]">
                    {toLocalDigits(row.systemStock, lang)} /{' '}
                    {toLocalDigits(row.countedStock, lang)}
                  </span>
                  <span
                    className={`w-14 text-right font-bold tabular-nums shrink-0 ${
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
          </div>
        </div>

        <div className="p-3 bg-[#F8F9F7] border-t border-[#E6E9E4] grid grid-cols-2 gap-2 no-print">
          <button
            type="button"
            onClick={() => {
              document.body.dataset.printMode = 'receipt';
              window.print();
            }}
            className="h-11 rounded-xl bg-white border border-[#DCE0D9] text-[#111814] text-[13.5px] font-semibold flex items-center justify-center gap-1.5"
          >
            <Printer className="w-4 h-4" />
            <span>{t.print}</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="h-11 rounded-xl bg-[#0B6B46] text-white text-[13.5px] font-semibold"
          >
            {t.close}
          </button>
        </div>
      </div>
    </div>
  );
}
