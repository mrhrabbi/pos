import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Lock,
  LogOut,
  X,
} from 'lucide-react';
import { getRoleLabel } from '../data/users';
import {
  STRINGS,
  formatCurrency,
  formatTime,
  toLocalDigits,
} from '../i18n';
import type {
  CashHandoverLog,
  Language,
  RefundRecord,
  SaleRecord,
  UserRole,
} from '../types';

interface LogoutCashModalProps {
  lang: Language;
  username: string;
  role: UserRole;
  todayKey: string;
  sessionLoginAt: string;
  sales: SaleRecord[];
  refunds: RefundRecord[];
  onCancel: () => void;
  onConfirmLogout: (handover: CashHandoverLog) => void;
}

export function LogoutCashModal({
  lang,
  username,
  role,
  todayKey,
  sessionLoginAt,
  sales,
  refunds,
  onCancel,
  onConfirmLogout,
}: LogoutCashModalProps) {
  const t = STRINGS[lang];
  const [openingCashInput, setOpeningCashInput] = useState('0');
  const [countedCashInput, setCountedCashInput] = useState('');

  const sessionStats = useMemo(() => {
    const loginMs = new Date(sessionLoginAt).getTime();

    const mySales = sales.filter((s) => {
      const cashier = (s.cashierName || 'admin').toLowerCase();
      if (cashier !== username.toLowerCase()) return false;
      const saleMs = new Date(s.createdAt).getTime();
      return saleMs >= loginMs || s.createdAt.slice(0, 10) === todayKey;
    });

    // Strictly this session's sales since login timestamp (falls back cleanly if loginMs equals now)
    const strictSales = mySales.filter(
      (s) => new Date(s.createdAt).getTime() >= loginMs
    );
    const activeSales = strictSales.length > 0 ? strictSales : mySales.filter(
      (s) => s.createdAt.slice(0, 10) === todayKey && new Date(s.createdAt).getTime() >= loginMs
    );

    const activeRefunds = refunds.filter((r) => {
      const cashier = (r.cashierName || 'admin').toLowerCase();
      if (cashier !== username.toLowerCase()) return false;
      return new Date(r.createdAt).getTime() >= loginMs;
    });

    let grossSales = 0;
    let cashSales = 0;
    let digitalSales = 0;
    let dueSales = 0;

    for (const s of activeSales) {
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

    let totalRefunds = 0;
    let cashRefunds = 0;
    for (const r of activeRefunds) {
      totalRefunds += r.amount;
      cashRefunds += r.cashRefunded;
    }

    return {
      orderCount: activeSales.length,
      grossSales,
      cashSales,
      digitalSales,
      dueSales,
      refundCount: activeRefunds.length,
      totalRefunds,
      cashRefunds,
    };
  }, [sales, refunds, username, sessionLoginAt, todayKey]);

  const openingCash = Math.max(0, Math.round(Number(openingCashInput) || 0));
  const expectedCash = Math.max(
    0,
    openingCash + sessionStats.cashSales - sessionStats.cashRefunds
  );
  const hasCounted = countedCashInput.trim() !== '';
  const countedCash = hasCounted
    ? Math.max(0, Math.round(Number(countedCashInput) || 0))
    : 0;
  const diff = hasCounted ? countedCash - expectedCash : 0;
  const isMatched = hasCounted && diff === 0;

  const submitLogout = (overrideByAdmin = false) => {
    if (!overrideByAdmin && !isMatched) return;
    const handover: CashHandoverLog = {
      id: `ho-${Date.now()}`,
      dateKey: todayKey,
      cashierName: username,
      loginAt: sessionLoginAt,
      logoutAt: new Date().toISOString(),
      sessionSales: sessionStats.grossSales,
      sessionRefunds: sessionStats.totalRefunds,
      openingCash,
      expectedCash,
      countedCash: hasCounted ? countedCash : expectedCash,
      diff: hasCounted ? diff : 0,
      overrideByAdmin: overrideByAdmin || undefined,
    };
    onConfirmLogout(handover);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-3.5 no-print"
      role="dialog"
      aria-modal="true"
      aria-label={t.logoutCheckTitle}
    >
      <button
        type="button"
        aria-label={t.cancel}
        onClick={onCancel}
        className="absolute inset-0 bg-black/55 backdrop-blur-[1.5px] animate-fade-in"
      />

      <div className="relative w-full max-w-[430px] max-h-[92dvh] bg-white rounded-t-3xl sm:rounded-2xl shadow-2xl flex flex-col overflow-hidden animate-sheet-up">
        <div className="px-4 py-3 border-b border-[#E6E9E4] flex items-center justify-between gap-2">
          <div className="min-w-0">
            <h2 className="text-[16.5px] font-bold text-[#111814] truncate">
              {t.logoutCheckTitle}
            </h2>
            <p className="text-[12px] text-[#5B655F] truncate">
              {username} ({getRoleLabel(role, lang)}) · {formatTime(sessionLoginAt, lang)}
            </p>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label={t.cancel}
            className="w-9 h-9 rounded-xl flex items-center justify-center text-[#525D56] hover:bg-[#F3F4F1] shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          <p className="text-[12.5px] text-[#525D56] leading-relaxed">
            {t.logoutCheckSubtitle}
          </p>

          <div className="bg-[#F8F9F7] border border-[#E6E9E4] rounded-2xl p-3 space-y-1.5 text-[13px]">
            <div className="flex justify-between">
              <span className="text-[#5B655F]">
                {t.logoutSessionOrders}
              </span>
              <span className="font-bold tabular-nums">
                {t.ordersCount(sessionStats.orderCount)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#5B655F]">{t.logoutSessionSales}</span>
              <span className="font-bold text-[#0B6B46] tabular-nums">
                {formatCurrency(sessionStats.grossSales, lang)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#5B655F]">{t.logoutSessionCashSales}</span>
              <span className="font-semibold tabular-nums">
                {formatCurrency(sessionStats.cashSales, lang)}
              </span>
            </div>
            {sessionStats.digitalSales > 0 && (
              <div className="flex justify-between">
                <span className="text-[#5B655F]">{t.digitalSalesLabel}</span>
                <span className="tabular-nums">
                  {formatCurrency(sessionStats.digitalSales, lang)}
                </span>
              </div>
            )}
            {sessionStats.dueSales > 0 && (
              <div className="flex justify-between">
                <span className="text-[#5B655F]">{t.dueSalesLabel}</span>
                <span className="tabular-nums text-[#B42318]">
                  {formatCurrency(sessionStats.dueSales, lang)}
                </span>
              </div>
            )}
            <div className="flex justify-between pt-1.5 border-t border-[#E2E5DF]">
              <span className="text-[#B42318] font-medium">
                {t.logoutSessionRefunds} ({toLocalDigits(sessionStats.refundCount, lang)})
              </span>
              <span className="font-semibold text-[#B42318] tabular-nums">
                −{formatCurrency(sessionStats.totalRefunds, lang)}
              </span>
            </div>
            {sessionStats.cashRefunds > 0 && (
              <div className="flex justify-between text-[12px]">
                <span className="text-[#B42318]">{t.logoutSessionCashRefunds}</span>
                <span className="tabular-nums text-[#B42318]">
                  −{formatCurrency(sessionStats.cashRefunds, lang)}
                </span>
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label
                htmlFor="logout-opening-cash"
                className="block text-[12px] font-semibold text-[#3F4A43] mb-1"
              >
                {t.logoutOpeningCash}
              </label>
              <input
                id="logout-opening-cash"
                type="number"
                inputMode="numeric"
                min="0"
                value={openingCashInput}
                onChange={(e) => setOpeningCashInput(e.target.value)}
                className="w-full h-11 px-3 rounded-xl bg-[#F6F7F5] border border-[#DCE0D9] text-[15px] font-semibold tabular-nums focus:outline-none focus:bg-white focus:border-[#0B6B46]"
              />
            </div>

            <div className="rounded-xl bg-[#EFFAF4] border border-[#B7E2C9] px-3 py-1.5 flex flex-col justify-center">
              <span className="text-[11px] font-semibold text-[#0B6B46]">
                {t.logoutExpectedCash}
              </span>
              <span className="text-[18px] font-bold text-[#0B6B46] tabular-nums leading-tight">
                {formatCurrency(expectedCash, lang)}
              </span>
            </div>
          </div>

          <div>
            <label
              htmlFor="logout-counted-cash"
              className="block text-[12.5px] font-bold text-[#111814] mb-1"
            >
              {t.logoutCountedCash}
            </label>
            <input
              id="logout-counted-cash"
              type="number"
              inputMode="numeric"
              min="0"
              autoFocus
              value={countedCashInput}
              onChange={(e) => setCountedCashInput(e.target.value)}
              placeholder={t.logoutCountedPlaceholder}
              className="w-full h-12 px-3.5 rounded-xl bg-white border-2 border-[#DCE0D9] text-[18px] font-bold text-[#111814] tabular-nums focus:outline-none focus:border-[#0B6B46]"
            />
          </div>

          {!hasCounted ? (
            <div className="px-3 py-2.5 rounded-xl bg-[#F6F7F5] border border-[#E2E5DF] text-[12.5px] font-semibold text-[#525D56] flex items-center gap-2">
              <Lock className="w-4 h-4 shrink-0" />
              <span>{t.logoutEnterAmountPrompt}</span>
            </div>
          ) : isMatched ? (
            <div className="px-3 py-2.5 rounded-xl bg-[#E8F6EE] border border-[#B7E2C9] text-[13px] font-bold text-[#0B6B46] flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{t.logoutMatchedReady}</span>
            </div>
          ) : (
            <div className="px-3 py-2.5 rounded-xl bg-[#FEF3F2] border border-[#FECDCA] text-[13px] font-bold text-[#B42318] flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <div className="min-w-0">
                <p>{t.logoutMismatchBlocked}</p>
                <p className="text-[12px] font-semibold mt-0.5 tabular-nums">
                  {diff < 0
                    ? t.cashShort(formatCurrency(Math.abs(diff), lang))
                    : t.cashOver(formatCurrency(diff, lang))}
                </p>
              </div>
            </div>
          )}
        </div>

        <div className="p-3 bg-[#F8F9F7] border-t border-[#E6E9E4] space-y-2">
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onCancel}
              className="h-11 rounded-xl bg-white border border-[#DCE0D9] text-[#111814] text-[14px] font-semibold"
            >
              {t.cancel}
            </button>
            <button
              type="button"
              disabled={!isMatched}
              onClick={() => submitLogout(false)}
              className="h-11 rounded-xl bg-[#0B6B46] text-white text-[14px] font-semibold flex items-center justify-center gap-1.5 disabled:opacity-45 disabled:cursor-not-allowed transition-opacity"
            >
              <LogOut className="w-4 h-4" />
              <span>{t.logoutConfirmBtn}</span>
            </button>
          </div>

          {role === 'super_admin' && !isMatched && (
            <button
              type="button"
              onClick={() => submitLogout(true)}
              className="w-full h-9 rounded-xl text-[12px] font-semibold text-[#525D56] hover:bg-[#ECEFE9] transition-colors"
            >
              {t.logoutAdminBypass}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
