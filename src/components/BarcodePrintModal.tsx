import { useEffect, useState } from 'react';
import { Minus, Plus, Printer, X } from 'lucide-react';
import { getBrandMeta } from '../data/brands';
import { STRINGS, formatCurrency, toLocalDigits } from '../i18n';
import type { Language, Product } from '../types';
import { BarcodeSvg } from './BarcodeSvg';

interface BarcodePrintModalProps {
  lang: Language;
  product: Product;
  onClose: () => void;
}

const COPY_PRESETS = [1, 4, 8, 12];

export function BarcodePrintModal({
  lang,
  product,
  onClose,
}: BarcodePrintModalProps) {
  const t = STRINGS[lang];
  const [copies, setCopies] = useState(4);
  const [size, setSize] = useState<'small' | 'medium'>('small');

  useEffect(() => {
    document.body.dataset.printMode = 'barcode';
    return () => {
      delete document.body.dataset.printMode;
    };
  }, []);

  const name = lang === 'bn' ? product.nameBn : product.nameEn;
  const unit = lang === 'bn' ? product.unitBn : product.unitEn;
  const brand = product.brandId && product.brandId !== 'local'
    ? getBrandMeta(product.brandId)[lang]
    : null;

  const handlePrint = () => {
    document.body.dataset.printMode = 'barcode';
    window.print();
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={t.printBarcode}
    >
      <button
        type="button"
        aria-label={t.close}
        onClick={onClose}
        className="absolute inset-0 bg-black/50 backdrop-blur-[1.5px] animate-fade-in no-print"
      />

      <div className="relative w-full max-w-[390px] max-h-[90dvh] bg-white rounded-2xl shadow-xl flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3 border-b border-[#E6E9E4] no-print">
          <h2 className="text-[17px] font-bold text-[#111814]">
            {t.printBarcode}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="w-9 h-9 flex items-center justify-center rounded-xl text-[#525D56] hover:bg-[#F3F4F1]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 space-y-3 border-b border-[#E6E9E4] no-print">
          <div className="flex items-center justify-between gap-3">
            <span className="text-[13px] font-semibold text-[#3F4A43]">
              {t.labelCopies}
            </span>
            <div className="flex items-center gap-1.5">
              {COPY_PRESETS.map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setCopies(n)}
                  className={`h-8 min-w-[32px] px-2 rounded-lg text-[12.5px] font-semibold tabular-nums transition-colors ${
                    copies === n
                      ? 'bg-[#0B6B46] text-white'
                      : 'bg-[#F3F5F2] text-[#3F4A43]'
                  }`}
                >
                  {toLocalDigits(n, lang)}
                </button>
              ))}
              <div className="flex items-center border border-[#DCE0D9] rounded-lg overflow-hidden ml-1">
                <button
                  type="button"
                  onClick={() => setCopies((c) => Math.max(1, c - 1))}
                  aria-label="Decrease copies"
                  className="w-7 h-8 flex items-center justify-center text-[#111814] bg-[#F8F9F7]"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="w-7 text-center text-[13px] font-bold tabular-nums">
                  {toLocalDigits(copies, lang)}
                </span>
                <button
                  type="button"
                  onClick={() => setCopies((c) => Math.min(40, c + 1))}
                  aria-label="Increase copies"
                  className="w-7 h-8 flex items-center justify-center text-[#111814] bg-[#F8F9F7]"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between gap-3">
            <span className="text-[13px] font-semibold text-[#3F4A43]">
              {t.labelSize}
            </span>
            <div className="inline-flex p-0.5 rounded-lg bg-[#F1F3EF] border border-[#E2E5DF]">
              <button
                type="button"
                onClick={() => setSize('small')}
                className={`h-8 px-3 rounded-md text-[12.5px] font-semibold transition-colors ${
                  size === 'small'
                    ? 'bg-white text-[#0B6B46] shadow-xs'
                    : 'text-[#525D56]'
                }`}
              >
                {t.sizeSmall}
              </button>
              <button
                type="button"
                onClick={() => setSize('medium')}
                className={`h-8 px-3 rounded-md text-[12.5px] font-semibold transition-colors ${
                  size === 'medium'
                    ? 'bg-white text-[#0B6B46] shadow-xs'
                    : 'text-[#525D56]'
                }`}
              >
                {t.sizeMedium}
              </button>
            </div>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto bg-[#F5F6F4] p-3">
          <div
            id="barcode-print-area"
            className={`grid gap-2 ${
              size === 'small'
                ? 'grid-cols-2 print:grid-cols-4'
                : 'grid-cols-1 print:grid-cols-2'
            }`}
          >
            {Array.from({ length: copies }).map((_, idx) => (
              <div
                key={idx}
                className="bg-white border border-dashed border-[#CBD2CC] rounded-lg px-2 py-2 text-center break-inside-avoid flex flex-col items-center justify-center"
              >
                <p className="text-[10px] font-bold text-[#111814] leading-none">
                  {t.storeName}
                </p>
                <p className="text-[11px] font-semibold text-[#111814] leading-tight mt-0.5 line-clamp-1">
                  {name}
                </p>
                {brand && (
                  <p className="text-[9px] text-[#5B655F] leading-none mt-0.5">
                    {brand}
                  </p>
                )}
                <div className="w-full flex justify-center mt-1">
                  <BarcodeSvg
                    value={product.barcode}
                    height={size === 'small' ? 30 : 42}
                    className={
                      size === 'small'
                        ? 'w-full max-w-[140px] h-auto'
                        : 'w-full max-w-[200px] h-auto'
                    }
                  />
                </div>
                <p className="text-[12px] font-bold text-[#111814] tabular-nums leading-none mt-0.5">
                  {formatCurrency(product.price, lang)}
                  <span className="text-[9.5px] font-normal text-[#5B655F]">
                    {' '}
                    / {unit}
                  </span>
                </p>
              </div>
            ))}
          </div>
        </div>

        <div className="p-3.5 bg-white border-t border-[#E6E9E4] grid grid-cols-2 gap-2.5 no-print">
          <button
            type="button"
            onClick={onClose}
            className="h-11 rounded-xl bg-[#F3F5F2] text-[#111814] text-[14px] font-semibold"
          >
            {t.close}
          </button>
          <button
            type="button"
            onClick={handlePrint}
            className="h-11 rounded-xl bg-[#0B6B46] hover:bg-[#085437] text-white text-[14px] font-semibold flex items-center justify-center gap-1.5"
          >
            <Printer className="w-4 h-4" />
            <span>{t.print}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
