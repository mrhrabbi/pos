import { useMemo, useState } from 'react';
import { ChevronRight } from 'lucide-react';
import {
  STRINGS,
  formatCurrency,
  formatTime,
  getPaymentLabel,
  toLocalDigits,
} from '../i18n';
import type { Language, SaleRecord } from '../types';

type SalesFilter = 'all' | 'cash' | 'digital' | 'due';

interface SalesViewProps {
  lang: Language;
  sales: SaleRecord[];
  onSelectSale: (sale: SaleRecord) => void;
}

export function SalesView({ lang, sales, onSelectSale }: SalesViewProps) {
  const t = STRINGS[lang];
  const [filter, setFilter] = useState<SalesFilter>('all');

  const summary = useMemo(() => {
    let totalAmount = 0;
    let totalDue = 0;
    let totalProfit = 0;
    for (const s of sales) {
      totalAmount += s.total;
      let cost = 0;
      for (const item of s.items) {
        cost += (item.costPrice ?? item.price) * item.quantity;
      }
      totalProfit += s.total - cost;

      if (s.paymentMethod === 'due') {
        totalDue += s.total;
      } else if (s.paymentMethod === 'cash' && s.received < s.total) {
        totalDue += s.total - s.received;
      }
    }
    return { totalAmount, totalDue, totalProfit, count: sales.length };
  }, [sales]);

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

  return (
    <div className="pb-20 px-3 pt-3 space-y-3">
      <div className="grid grid-cols-3 gap-2">
        <div className="bg-white border border-[#E2E5DF] rounded-2xl p-3">
          <p className="text-[11.5px] text-[#5B655F] font-medium truncate">
            {t.todaySales}
          </p>
          <p className="mt-1 text-[18px] leading-tight font-bold text-[#0B6B46] tabular-nums truncate">
            {formatCurrency(summary.totalAmount, lang)}
          </p>
        </div>
        <div className="bg-white border border-[#E2E5DF] rounded-2xl p-3">
          <p className="text-[11.5px] text-[#5B655F] font-medium truncate">
            {t.totalProfit}
          </p>
          <p className="mt-1 text-[18px] leading-tight font-bold text-[#111814] tabular-nums truncate">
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

      {summary.totalDue > 0 && (
        <div className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-[#FEF3F2] border border-[#FECDCA] text-[13.5px]">
          <span className="font-semibold text-[#B42318]">{t.totalDue}</span>
          <span className="font-bold text-[#B42318] tabular-nums">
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
          <p className="mt-1 text-[13px] text-[#5B655F]">{t.noSalesHint}</p>
        </div>
      ) : (
        <div className="bg-white border border-[#E2E5DF] rounded-2xl overflow-hidden divide-y divide-[#ECEFE9]">
          {filtered.map((sale) => {
            const itemCount = sale.items.reduce((sum, i) => sum + i.quantity, 0);
            return (
              <button
                key={sale.id}
                type="button"
                onClick={() => onSelectSale(sale)}
                className="w-full px-3.5 py-3 flex items-center justify-between gap-3 text-left hover:bg-[#F8F9F7] active:bg-[#F1F3EF] transition-colors"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[14.5px] font-bold text-[#111814] tabular-nums">
                      {toLocalDigits(sale.invoiceNo, lang)}
                    </span>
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
                  <span className="text-[15px] font-bold text-[#111814] tabular-nums">
                    {formatCurrency(sale.total, lang)}
                  </span>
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
