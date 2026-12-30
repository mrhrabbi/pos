import { useMemo, useState } from 'react';
import { Minus, Plus, X } from 'lucide-react';
import {
  STRINGS,
  formatCurrency,
  getPaymentLabel,
  toLocalDigits,
} from '../i18n';
import type { CartItem, Language, PaymentMethod } from '../types';
import { ProductThumb } from './ProductThumb';

interface CartSheetProps {
  lang: Language;
  items: CartItem[];
  onClose: () => void;
  onIncrement: (productId: string) => void;
  onDecrement: (productId: string) => void;
  onClear: () => void;
  onCompleteSale: (payload: {
    discount: number;
    paymentMethod: PaymentMethod;
    received: number;
    customerName?: string;
  }) => void;
}

const PAYMENT_METHODS: PaymentMethod[] = ['cash', 'bkash', 'nagad', 'due'];

export function CartSheet({
  lang,
  items,
  onClose,
  onIncrement,
  onDecrement,
  onClear,
  onCompleteSale,
}: CartSheetProps) {
  const t = STRINGS[lang];
  const [discountInput, setDiscountInput] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cash');
  const [receivedInput, setReceivedInput] = useState('');
  const [customerName, setCustomerName] = useState('');

  const subtotal = useMemo(
    () => items.reduce((sum, item) => sum + item.product.price * item.quantity, 0),
    [items]
  );

  const parsedDiscount = Math.max(0, Number(discountInput) || 0);
  const discount = Math.min(subtotal, Math.round(parsedDiscount));
  const total = Math.max(0, subtotal - discount);

  const received =
    paymentMethod === 'due'
      ? 0
      : paymentMethod === 'cash' && receivedInput.trim() !== ''
        ? Math.max(0, Number(receivedInput) || 0)
        : total;

  const diff = received - total;

  const quickAmounts = useMemo(() => {
    if (total <= 0) return [];
    const candidates = [
      Math.ceil(total / 50) * 50,
      Math.ceil(total / 100) * 100,
      Math.ceil(total / 500) * 500,
      1000,
    ];
    return Array.from(new Set(candidates))
      .filter((amt) => amt > total)
      .slice(0, 3);
  }, [total]);

  const totalCount = items.reduce((sum, i) => sum + i.quantity, 0);

  const handleCheckout = () => {
    if (items.length === 0) return;
    onCompleteSale({
      discount,
      paymentMethod,
      received: paymentMethod === 'cash' ? Math.max(received, 0) : paymentMethod === 'due' ? 0 : total,
      customerName: customerName.trim() || undefined,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center no-print"
      role="dialog"
      aria-modal="true"
      aria-label={t.currentBill}
    >
      <button
        type="button"
        aria-label={t.close}
        onClick={onClose}
        className="absolute inset-0 bg-black/45 backdrop-blur-[1.5px] animate-fade-in"
      />

      <div className="relative w-full max-w-[430px] max-h-[88dvh] bg-white rounded-t-3xl flex flex-col animate-sheet-up overflow-hidden">
        <div className="pt-2.5 pb-1 flex justify-center shrink-0">
          <div className="w-10 h-1 rounded-full bg-[#CFD5CE]" />
        </div>

        <div className="flex items-center justify-between px-4 pb-3 border-b border-[#E6E9E4] shrink-0">
          <div className="flex items-baseline gap-2 min-w-0">
            <h2 className="text-[18px] font-bold text-[#111814] whitespace-nowrap">
              {t.currentBill}
            </h2>
            <span className="text-[13px] text-[#5B655F] whitespace-nowrap">
              · {t.itemsCount(totalCount)}
            </span>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            {items.length > 0 && (
              <button
                type="button"
                onClick={onClear}
                className="h-9 px-2.5 rounded-lg text-[13px] font-semibold text-[#B42318] hover:bg-[#FEF3F2] transition-colors whitespace-nowrap"
              >
                {t.clearCart}
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label={t.close}
              className="w-10 h-10 flex items-center justify-center rounded-xl text-[#525D56] hover:bg-[#F3F4F1]"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {items.length === 0 ? (
          <div className="py-16 px-6 text-center text-[15px] text-[#5B655F]">
            {t.emptyCart}
          </div>
        ) : (
          <>
            <div className="flex-1 overflow-y-auto px-4 divide-y divide-[#ECEFE9]">
              {items.map(({ product, quantity }) => {
                const name = lang === 'bn' ? product.nameBn : product.nameEn;
                const unit = lang === 'bn' ? product.unitBn : product.unitEn;
                const lineTotal = product.price * quantity;
                return (
                  <div
                    key={product.id}
                    className="py-3 flex items-center gap-3"
                  >
                    <div className="w-11 h-11 rounded-lg overflow-hidden bg-[#F3F4F1] shrink-0">
                      <ProductThumb
                        src={product.imageUrl}
                        artwork={product.artwork}
                        alt={name}
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-[14.5px] font-semibold text-[#111814] truncate">
                        {name}
                      </p>
                      <p className="text-[12.5px] text-[#5B655F] tabular-nums">
                        {formatCurrency(product.price, lang)} / {unit}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => onDecrement(product.id)}
                        aria-label={`Decrease ${name}`}
                        className="w-8 h-8 rounded-lg bg-[#F2F4F0] border border-[#E1E5DE] flex items-center justify-center text-[#111814] active:scale-90 transition-transform"
                      >
                        <Minus className="w-3.5 h-3.5" strokeWidth={2.4} />
                      </button>
                      <span className="w-6 text-center text-[14px] font-bold text-[#111814] tabular-nums">
                        {toLocalDigits(quantity, lang)}
                      </span>
                      <button
                        type="button"
                        onClick={() => onIncrement(product.id)}
                        aria-label={`Increase ${name}`}
                        className="w-8 h-8 rounded-lg bg-[#0B6B46] text-white flex items-center justify-center active:scale-90 transition-transform"
                      >
                        <Plus className="w-3.5 h-3.5" strokeWidth={2.4} />
                      </button>
                    </div>
                    <div className="w-[62px] text-right text-[14px] font-bold text-[#111814] tabular-nums shrink-0">
                      {formatCurrency(lineTotal, lang)}
                    </div>
                  </div>
                );
              })}

              <div className="py-4 space-y-3.5">
                <div>
                  <span className="block text-[13px] font-semibold text-[#3F4A43] mb-1.5">
                    {t.paymentMethod}
                  </span>
                  <div className="grid grid-cols-4 gap-1.5">
                    {PAYMENT_METHODS.map((method) => {
                      const active = paymentMethod === method;
                      return (
                        <button
                          key={method}
                          type="button"
                          onClick={() => setPaymentMethod(method)}
                          aria-pressed={active}
                          className={`h-9 px-1.5 rounded-lg text-[12.5px] font-semibold whitespace-nowrap truncate transition-colors ${
                            active
                              ? 'bg-[#0B6B46] text-white'
                              : 'bg-[#F3F5F2] border border-[#E2E5DF] text-[#3F4A43]'
                          }`}
                        >
                          {getPaymentLabel(method, lang)}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label
                      htmlFor="cart-discount"
                      className="block text-[12.5px] font-semibold text-[#3F4A43] mb-1"
                    >
                      {t.discount}
                    </label>
                    <input
                      id="cart-discount"
                      type="number"
                      inputMode="numeric"
                      min="0"
                      max={subtotal}
                      value={discountInput}
                      onChange={(e) => setDiscountInput(e.target.value)}
                      placeholder="0"
                      className="w-full h-10 px-3 rounded-xl bg-[#F6F7F5] border border-[#DCE0D9] text-[14.5px] font-semibold text-[#111814] tabular-nums focus:outline-none focus:bg-white focus:border-[#0B6B46]"
                    />
                  </div>

                  {paymentMethod === 'cash' && (
                    <div>
                      <label
                        htmlFor="cart-received"
                        className="block text-[12.5px] font-semibold text-[#3F4A43] mb-1"
                      >
                        {t.receivedAmount}
                      </label>
                      <input
                        id="cart-received"
                        type="number"
                        inputMode="numeric"
                        min="0"
                        value={receivedInput}
                        onChange={(e) => setReceivedInput(e.target.value)}
                        placeholder={String(total)}
                        className="w-full h-10 px-3 rounded-xl bg-[#F6F7F5] border border-[#DCE0D9] text-[14.5px] font-semibold text-[#111814] tabular-nums focus:outline-none focus:bg-white focus:border-[#0B6B46]"
                      />
                    </div>
                  )}
                </div>

                {paymentMethod === 'cash' && quickAmounts.length > 0 && (
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <button
                      type="button"
                      onClick={() => setReceivedInput('')}
                      className={`h-8 px-2.5 rounded-lg text-[12px] font-semibold transition-colors ${
                        receivedInput === ''
                          ? 'bg-[#E6F4EC] text-[#0B6B46]'
                          : 'bg-[#F3F5F2] text-[#4A554E]'
                      }`}
                    >
                      {t.exact}
                    </button>
                    {quickAmounts.map((amt) => (
                      <button
                        key={amt}
                        type="button"
                        onClick={() => setReceivedInput(String(amt))}
                        className={`h-8 px-2.5 rounded-lg text-[12px] font-semibold tabular-nums transition-colors ${
                          Number(receivedInput) === amt
                            ? 'bg-[#E6F4EC] text-[#0B6B46]'
                            : 'bg-[#F3F5F2] text-[#4A554E]'
                        }`}
                      >
                        {formatCurrency(amt, lang)}
                      </button>
                    ))}
                  </div>
                )}

                {paymentMethod === 'due' && (
                  <div>
                    <label
                      htmlFor="cart-customer"
                      className="block text-[12.5px] font-semibold text-[#3F4A43] mb-1"
                    >
                      {t.customerName}
                    </label>
                    <input
                      id="cart-customer"
                      type="text"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder={t.customerPlaceholder}
                      className="w-full h-10 px-3 rounded-xl bg-[#F6F7F5] border border-[#DCE0D9] text-[14.5px] text-[#111814] placeholder:text-[#8A948D] focus:outline-none focus:bg-white focus:border-[#0B6B46]"
                    />
                  </div>
                )}
              </div>
            </div>

            <div className="px-4 pt-3 pb-4 bg-[#F8F9F7] border-t border-[#E6E9E4] shrink-0 space-y-2">
              <div className="space-y-1 text-[13.5px]">
                <div className="flex justify-between text-[#525D56]">
                  <span>{t.subtotal}</span>
                  <span className="tabular-nums font-medium">
                    {formatCurrency(subtotal, lang)}
                  </span>
                </div>
                {discount > 0 && (
                  <div className="flex justify-between text-[#525D56]">
                    <span>{t.discount}</span>
                    <span className="tabular-nums font-medium text-[#B42318]">
                      −{formatCurrency(discount, lang)}
                    </span>
                  </div>
                )}
                <div className="flex justify-between text-[17px] font-bold text-[#111814] pt-0.5">
                  <span>{t.grandTotal}</span>
                  <span className="tabular-nums text-[#0B6B46]">
                    {formatCurrency(total, lang)}
                  </span>
                </div>
                {paymentMethod === 'cash' && receivedInput.trim() !== '' && (
                  <div className="flex justify-between text-[13.5px] font-semibold">
                    <span className={diff < 0 ? 'text-[#B42318]' : 'text-[#0B6B46]'}>
                      {diff < 0 ? t.dueAmount : t.changeAmount}
                    </span>
                    <span
                      className={`tabular-nums ${
                        diff < 0 ? 'text-[#B42318]' : 'text-[#0B6B46]'
                      }`}
                    >
                      {formatCurrency(Math.abs(diff), lang)}
                    </span>
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={handleCheckout}
                className="w-full h-12 rounded-xl bg-[#0B6B46] hover:bg-[#085437] active:scale-[0.98] text-white text-[16px] font-semibold transition-all duration-150 flex items-center justify-center gap-2"
              >
                <span>{t.completeSale}</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">{formatCurrency(total, lang)}</span>
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
