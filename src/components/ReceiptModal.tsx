import { useEffect, useState } from 'react';
import { Check, CheckCircle2, Copy, Printer, RotateCcw, X } from 'lucide-react';
import {
  STRINGS,
  formatCurrency,
  formatDateTime,
  getPaymentLabel,
  toLocalDigits,
} from '../i18n';
import type { Language, ReceiptPaperSize, SaleRecord } from '../types';
import { BarcodeSvg } from './BarcodeSvg';
import { BrandLogo } from './BrandLogo';

interface ReceiptModalProps {
  lang: Language;
  sale: SaleRecord;
  isNewSale?: boolean;
  isRefunded?: boolean;
  onRefund?: (sale: SaleRecord, reason?: string) => void;
  onClose: () => void;
}

export function ReceiptModal({
  lang,
  sale,
  isNewSale = false,
  isRefunded = false,
  onRefund,
  onClose,
}: ReceiptModalProps) {
  const t = STRINGS[lang];
  const [copied, setCopied] = useState(false);
  const [paperSize, setPaperSize] = useState<ReceiptPaperSize>('auto');
  const [refundOpen, setRefundOpen] = useState(false);
  const [refundReason, setRefundReason] = useState('');

  useEffect(() => {
    document.body.dataset.printMode = 'receipt';
    return () => {
      delete document.body.dataset.printMode;
    };
  }, []);

  const totalQty = sale.items.reduce((sum, i) => sum + i.quantity, 0);
  const barcodeValue = sale.invoiceNo.replace('#', '');

  const handlePrint = () => {
    document.body.dataset.printMode = 'receipt';
    window.print();
  };

  const handleCopy = async () => {
    const lines = [
      `${t.storeName} — ${t.cashMemo}`,
      `${t.invoice}: ${toLocalDigits(sale.invoiceNo, lang)}`,
      `${t.date}: ${formatDateTime(sale.createdAt, lang)}`,
      ...(sale.cashierName ? [`${t.cashier}: ${sale.cashierName}`] : []),
      ...(sale.customerName ? [`${t.customer}: ${sale.customerName}`] : []),
      `${t.payment}: ${getPaymentLabel(sale.paymentMethod, lang)}`,
      '------------------------',
      ...sale.items.map((item) => {
        const name = lang === 'bn' ? item.nameBn : item.nameEn;
        return `${name} (${toLocalDigits(item.quantity, lang)} × ${toLocalDigits(item.price, lang)}) = ${formatCurrency(item.price * item.quantity, lang)}`;
      }),
      '------------------------',
      `${t.subtotal}: ${formatCurrency(sale.subtotal, lang)}`,
      ...(sale.discount > 0
        ? [`${t.discount}: -${formatCurrency(sale.discount, lang)}`]
        : []),
      `${t.grandTotal}: ${formatCurrency(sale.total, lang)}`,
      t.thankYou,
    ];
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3.5"
      role="dialog"
      aria-modal="true"
      aria-label={t.cashMemo}
    >
      <button
        type="button"
        aria-label={t.close}
        onClick={onClose}
        className="absolute inset-0 bg-black/55 backdrop-blur-[1.5px] animate-fade-in no-print"
      />

      <div className="relative w-full max-w-[376px] max-h-[92dvh] bg-white rounded-2xl shadow-2xl flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-4 pt-3 pb-2 border-b border-[#ECEFE9] no-print">
          {isRefunded ? (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[#FEF3F2] text-[#B42318] text-[12.5px] font-bold">
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{t.refundBadge}</span>
            </span>
          ) : isNewSale ? (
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
          data-paper-size={paperSize}
          className="flex-1 overflow-y-auto px-5 py-4 text-[#111814] bg-white"
        >
          <div className="receipt-block flex flex-col items-center text-center pb-3 border-b-2 border-[#111814]">
            <BrandLogo className="w-10 h-10 mb-1.5" />
            <h2 className="text-[22px] font-bold leading-tight tracking-tight">
              {t.storeName}
            </h2>
            <p className="text-[11.5px] text-[#4A554E] mt-0.5">
              {t.storeAddress}
            </p>
            <p className="text-[11.5px] text-[#4A554E] tabular-nums">
              {t.storePhone}
            </p>
            <p className="mt-2 pt-1.5 border-t border-dashed border-[#CBD2CC] w-full text-[12px] font-bold tracking-wide text-[#111814]">
              {t.cashMemo}
            </p>
          </div>

          <div className="py-2.5 grid grid-cols-2 gap-x-3 gap-y-1.5 text-[12px] border-b border-dashed border-[#BFC7C1]">
            <div>
              <span className="text-[#626C66]">{t.invoice}: </span>
              <span className="font-bold tabular-nums">
                {toLocalDigits(sale.invoiceNo, lang)}
              </span>
            </div>
            <div className="text-right">
              <span className="text-[#626C66]">{t.payment}: </span>
              <span className="font-bold">
                {getPaymentLabel(sale.paymentMethod, lang)}
              </span>
            </div>
            <div className="col-span-2">
              <span className="text-[#626C66]">{t.date}: </span>
              <span className="tabular-nums font-medium">
                {formatDateTime(sale.createdAt, lang)}
              </span>
            </div>
            {sale.cashierName && (
              <div>
                <span className="text-[#626C66]">{t.cashier}: </span>
                <span className="font-semibold">{sale.cashierName}</span>
              </div>
            )}
            {sale.customerName && (
              <div className={sale.cashierName ? 'text-right' : 'col-span-2'}>
                <span className="text-[#626C66]">{t.customer}: </span>
                <span className="font-semibold">{sale.customerName}</span>
              </div>
            )}
          </div>

          <div className="py-2.5 border-b border-dashed border-[#BFC7C1]">
            <div className="grid grid-cols-[18px_1fr_auto_auto] gap-1.5 text-[11px] font-bold text-[#4A554E] pb-1.5 border-b border-[#E6E9E4]">
              <span>#</span>
              <span>{t.item}</span>
              <span className="text-right w-14">{t.qty}</span>
              <span className="text-right w-16">{t.amount}</span>
            </div>
            <div className="divide-y divide-[#F1F3EF]">
              {sale.items.map((item, idx) => {
                const name = lang === 'bn' ? item.nameBn : item.nameEn;
                const unit = lang === 'bn' ? item.unitBn : item.unitEn;
                return (
                  <div
                    key={item.productId}
                    className="receipt-row py-1.5 grid grid-cols-[18px_1fr_auto_auto] gap-1.5 items-baseline text-[12.5px]"
                  >
                    <span className="text-[11px] text-[#626C66] tabular-nums">
                      {toLocalDigits(idx + 1, lang)}
                    </span>
                    <div className="min-w-0">
                      <p className="font-semibold leading-tight truncate">
                        {name}
                      </p>
                      <p className="text-[10.5px] text-[#6B756F] leading-tight">
                        {unit}
                      </p>
                      {item.serialCodes && item.serialCodes.length > 0 && (
                        <p className="text-[9.5px] font-mono text-[#4A554E] leading-tight break-all">
                          {item.serialCodes.join(', ')}
                        </p>
                      )}
                    </div>
                    <span className="text-right w-14 tabular-nums text-[11.5px] text-[#4A554E]">
                      {toLocalDigits(item.quantity, lang)}×
                      {toLocalDigits(item.price, lang)}
                    </span>
                    <span className="text-right w-16 font-bold tabular-nums">
                      {formatCurrency(item.price * item.quantity, lang)}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="py-2.5 text-[12.5px] space-y-1">
            <div className="flex justify-between text-[#525D56]">
              <span>{t.totalItemsLabel}</span>
              <span className="tabular-nums font-medium">
                {toLocalDigits(totalQty, lang)}
              </span>
            </div>
            <div className="flex justify-between text-[#525D56]">
              <span>{t.subtotal}</span>
              <span className="tabular-nums font-medium">
                {formatCurrency(sale.subtotal, lang)}
              </span>
            </div>
            {sale.discount > 0 && (
              <div className="flex justify-between text-[#525D56]">
                <span>{t.discount}</span>
                <span className="tabular-nums font-medium text-[#B42318]">
                  −{formatCurrency(sale.discount, lang)}
                </span>
              </div>
            )}

            <div className="flex justify-between items-baseline text-[17px] font-bold py-1.5 my-1 border-y border-[#111814]">
              <span>{t.grandTotal}</span>
              <span className="tabular-nums">
                {formatCurrency(sale.total, lang)}
              </span>
            </div>

            {sale.paymentMethod === 'cash' && (
              <>
                <div className="flex justify-between text-[#3F4A43] font-medium">
                  <span>{t.paid}</span>
                  <span className="tabular-nums">
                    {formatCurrency(sale.received, lang)}
                  </span>
                </div>
                {sale.change > 0 && (
                  <div className="flex justify-between text-[#0B6B46] font-bold">
                    <span>{t.changeAmount}</span>
                    <span className="tabular-nums">
                      {formatCurrency(sale.change, lang)}
                    </span>
                  </div>
                )}
                {sale.received < sale.total && (
                  <div className="flex justify-between text-[#B42318] font-bold">
                    <span>{t.dueAmount}</span>
                    <span className="tabular-nums">
                      {formatCurrency(sale.total - sale.received, lang)}
                    </span>
                  </div>
                )}
              </>
            )}

            {sale.paymentMethod === 'due' && (
              <div className="flex justify-between text-[#B42318] font-bold">
                <span>{t.dueAmount}</span>
                <span className="tabular-nums">
                  {formatCurrency(sale.total, lang)}
                </span>
              </div>
            )}
          </div>

          <div className="pt-2.5 mt-1 border-t border-dashed border-[#BFC7C1] flex flex-col items-center text-center">
            <BarcodeSvg
              value={barcodeValue}
              height={34}
              className="w-full max-w-[185px] h-auto"
            />
            <p className="mt-2 text-[11px] text-[#5B655F] leading-snug">
              {t.receiptPolicy}
            </p>
            <p className="mt-1 text-[12px] font-bold text-[#111814]">
              {t.thankYou}
            </p>
          </div>
        </div>

        <div className="px-3 pt-2.5 pb-1 bg-[#F8F9F7] border-t border-[#E6E9E4] flex items-center justify-between gap-2 no-print">
          <span className="text-[12px] font-semibold text-[#525D56] shrink-0">
            {t.paperSizeLabel}
          </span>
          <div className="grid grid-cols-4 gap-1 flex-1 max-w-[240px]">
            {(
              [
                { id: 'auto', label: t.paperAuto },
                { id: '58mm', label: '58mm' },
                { id: '80mm', label: '80mm' },
                { id: 'a4', label: 'A4' },
              ] as { id: ReceiptPaperSize; label: string }[]
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setPaperSize(opt.id)}
                className={`h-7 rounded-md text-[11px] font-semibold transition-colors ${
                  paperSize === opt.id
                    ? 'bg-[#0B6B46] text-white'
                    : 'bg-white border border-[#DCE0D9] text-[#525D56]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {onRefund && !isRefunded && !isNewSale && refundOpen && (
          <div className="px-3.5 py-3 bg-[#FEF3F2] border-t border-[#FECDCA] space-y-2 no-print">
            <p className="text-[12.5px] font-bold text-[#B42318]">
              {t.refundConfirmMsg(
                toLocalDigits(sale.invoiceNo, lang),
                formatCurrency(sale.total, lang)
              )}
            </p>
            <input
              type="text"
              value={refundReason}
              onChange={(e) => setRefundReason(e.target.value)}
              placeholder={t.refundReasonPlaceholder}
              aria-label={t.refundReasonLabel}
              className="w-full h-9 px-3 rounded-lg bg-white border border-[#FECDCA] text-[13px] focus:outline-none focus:border-[#B42318]"
            />
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  setRefundOpen(false);
                  setRefundReason('');
                }}
                className="h-9 rounded-lg bg-white border border-[#DCE0D9] text-[12.5px] font-semibold text-[#111814]"
              >
                {t.cancel}
              </button>
              <button
                type="button"
                onClick={() => {
                  onRefund(sale, refundReason.trim() || undefined);
                  setRefundOpen(false);
                  setRefundReason('');
                }}
                className="h-9 rounded-lg bg-[#B42318] text-white text-[12.5px] font-bold"
              >
                {t.refundConfirmBtn}
              </button>
            </div>
          </div>
        )}

        <div className="p-3 pt-2 bg-[#F8F9F7] flex items-center gap-2 no-print">
          {onRefund && !isRefunded && !isNewSale && !refundOpen && (
            <button
              type="button"
              onClick={() => setRefundOpen(true)}
              className="h-11 px-2.5 rounded-xl bg-[#FEF3F2] border border-[#FECDCA] text-[#B42318] text-[12.5px] font-bold flex items-center justify-center gap-1 shrink-0 active:scale-[0.98] transition-all"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{t.refundBtn}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => void handleCopy()}
            aria-label={t.copyMemo}
            className="h-11 px-3 rounded-xl bg-white border border-[#DCE0D9] text-[#111814] text-[13px] font-semibold flex items-center justify-center gap-1 shrink-0 hover:bg-[#F3F4F1] active:scale-[0.98] transition-all"
          >
            {copied ? (
              <Check className="w-4 h-4 text-[#0B6B46]" />
            ) : (
              <Copy className="w-4 h-4" />
            )}
            <span>{copied ? t.memoCopied : t.copyMemo}</span>
          </button>
          <button
            type="button"
            onClick={handlePrint}
            className="flex-1 h-11 rounded-xl bg-white border border-[#DCE0D9] text-[#111814] text-[13.5px] font-semibold flex items-center justify-center gap-1.5 hover:bg-[#F3F4F1] active:scale-[0.98] transition-all"
          >
            <Printer className="w-4 h-4" />
            <span>{t.print}</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="flex-1 h-11 rounded-xl bg-[#0B6B46] text-white text-[13.5px] font-semibold hover:bg-[#085437] active:scale-[0.98] transition-all whitespace-nowrap px-2"
          >
            {isNewSale ? t.newSale : t.close}
          </button>
        </div>
      </div>
    </div>
  );
}
