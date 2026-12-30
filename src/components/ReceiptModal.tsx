import { CheckCircle2, Printer, X } from 'lucide-react';
import {
  STRINGS,
  formatCurrency,
  formatDateTime,
  getPaymentLabel,
  toLocalDigits,
} from '../i18n';
import type { Language, SaleRecord } from '../types';

interface ReceiptModalProps {
  lang: Language;
  sale: SaleRecord;
  isNewSale?: boolean;
  onClose: () => void;
}

export function ReceiptModal({
  lang,
  sale,
  isNewSale = false,
  onClose,
}: ReceiptModalProps) {
  const t = STRINGS[lang];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={t.cashMemo}
    >
      <button
        type="button"
        aria-label={t.close}
        onClick={onClose}
        className="absolute inset-0 bg-black/50 backdrop-blur-[1.5px] animate-fade-in no-print"
      />

      <div className="relative w-full max-w-[360px] max-h-[90dvh] bg-white rounded-2xl shadow-xl flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-4 pt-3 pb-1 no-print">
          {isNewSale ? (
            <div className="flex items-center gap-1.5 text-[13.5px] font-semibold text-[#0B6B46]">
              <CheckCircle2 className="w-4 h-4" />
              <span>{t.saleSaved}</span>
            </div>
          ) : (
            <span className="text-[13.5px] font-semibold text-[#5B655F]">
              {t.cashMemo}
            </span>
          )}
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
          className="flex-1 overflow-y-auto px-5 py-3 text-[#111814]"
        >
          <div className="text-center pb-3 border-b border-dashed border-[#CBD2CC]">
            <h2 className="text-[21px] font-bold leading-tight">{t.storeName}</h2>
            <p className="text-[12.5px] text-[#5B655F] mt-0.5">{t.cashMemo}</p>
          </div>

          <div className="py-2.5 text-[12.5px] space-y-1 border-b border-dashed border-[#CBD2CC]">
            <div className="flex justify-between">
              <span className="text-[#5B655F]">{t.invoice}</span>
              <span className="font-semibold tabular-nums">
                {toLocalDigits(sale.invoiceNo, lang)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#5B655F]">{t.date}</span>
              <span className="tabular-nums">
                {formatDateTime(sale.createdAt, lang)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#5B655F]">{t.payment}</span>
              <span className="font-semibold">
                {getPaymentLabel(sale.paymentMethod, lang)}
              </span>
            </div>
            {sale.customerName && (
              <div className="flex justify-between">
                <span className="text-[#5B655F]">{t.customer}</span>
                <span className="font-semibold">{sale.customerName}</span>
              </div>
            )}
          </div>

          <div className="py-2.5 border-b border-dashed border-[#CBD2CC]">
            <div className="grid grid-cols-[1fr_auto_auto] gap-2 text-[11.5px] font-semibold text-[#5B655F] pb-1.5">
              <span>{t.item}</span>
              <span className="text-right w-14">{t.qty}</span>
              <span className="text-right w-16">{t.amount}</span>
            </div>
            <div className="space-y-1.5 text-[13px]">
              {sale.items.map((item) => {
                const name = lang === 'bn' ? item.nameBn : item.nameEn;
                return (
                  <div
                    key={item.productId}
                    className="grid grid-cols-[1fr_auto_auto] gap-2 items-baseline"
                  >
                    <span className="truncate">{name}</span>
                    <span className="text-right w-14 tabular-nums text-[#525D56]">
                      {toLocalDigits(item.quantity, lang)} ×{' '}
                      {toLocalDigits(item.price, lang)}
                    </span>
                    <span className="text-right w-16 font-semibold tabular-nums">
                      {formatCurrency(item.price * item.quantity, lang)}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="py-2.5 text-[13px] space-y-1">
            <div className="flex justify-between text-[#525D56]">
              <span>{t.subtotal}</span>
              <span className="tabular-nums">
                {formatCurrency(sale.subtotal, lang)}
              </span>
            </div>
            {sale.discount > 0 && (
              <div className="flex justify-between text-[#525D56]">
                <span>{t.discount}</span>
                <span className="tabular-nums">
                  −{formatCurrency(sale.discount, lang)}
                </span>
              </div>
            )}
            <div className="flex justify-between text-[16px] font-bold pt-1">
              <span>{t.grandTotal}</span>
              <span className="tabular-nums">
                {formatCurrency(sale.total, lang)}
              </span>
            </div>
            {sale.paymentMethod === 'cash' && (
              <>
                <div className="flex justify-between text-[#525D56]">
                  <span>{t.paid}</span>
                  <span className="tabular-nums">
                    {formatCurrency(sale.received, lang)}
                  </span>
                </div>
                {sale.change > 0 && (
                  <div className="flex justify-between text-[#525D56]">
                    <span>{t.changeAmount}</span>
                    <span className="tabular-nums">
                      {formatCurrency(sale.change, lang)}
                    </span>
                  </div>
                )}
                {sale.received < sale.total && (
                  <div className="flex justify-between text-[#B42318] font-semibold">
                    <span>{t.dueAmount}</span>
                    <span className="tabular-nums">
                      {formatCurrency(sale.total - sale.received, lang)}
                    </span>
                  </div>
                )}
              </>
            )}
          </div>

          <p className="text-center text-[12.5px] text-[#5B655F] pt-3 pb-1 border-t border-dashed border-[#CBD2CC]">
            {t.thankYou}
          </p>
        </div>

        <div className="p-3.5 bg-[#F8F9F7] border-t border-[#E6E9E4] grid grid-cols-2 gap-2.5 no-print">
          <button
            type="button"
            onClick={() => window.print()}
            className="h-11 rounded-xl bg-white border border-[#DCE0D9] text-[#111814] text-[14px] font-semibold flex items-center justify-center gap-1.5 hover:bg-[#F3F4F1] active:scale-[0.98] transition-all"
          >
            <Printer className="w-4 h-4" />
            <span>{t.print}</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="h-11 rounded-xl bg-[#0B6B46] text-white text-[14px] font-semibold hover:bg-[#085437] active:scale-[0.98] transition-all"
          >
            {isNewSale ? t.newSale : t.close}
          </button>
        </div>
      </div>
    </div>
  );
}
