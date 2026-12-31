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
  CounterSession,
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
  counterSession: CounterSession;
  sales: SaleRecord[];
  refunds: RefundRecord[];
  onCancel: () => void;
  onConfirmLogout: (
    handover: CashHandoverLog,
    closedCounter: CounterSession
  ) => void;
}

export function LogoutCashModal({
  lang,
  username,
  role,
  todayKey,
  counterSession,
  sales,
  refunds,
  onCancel,
  onConfirmLogout,
}: LogoutCashModalProps) {
  const t = STRINGS[lang];
  // Opening Float Cash is AUTO-LOCKED from CounterOpenView — ZERO manual editing allowed!
  const openingFloatCash = counterSession.openingFloatCash;
  const [countedCashInput, setCountedCashInput] = useState('');

  const sessionStats = useMemo(() => {
    const openedMs = new Date(counterSession.openedAt).getTime();

    const activeSales = sales.filter((s) => {
      const cashier = (s.cashierName || 'admin').toLowerCase();
      if (cashier !== username.toLowerCase()) return false;
      return new Date(s.createdAt).getTime() >= openedMs;
    });

    const activeRefunds = refunds.filter((r) => {
      const cashier = (r.cashierName || 'admin').toLowerCase();
      if (cashier !== username.toLowerCase()) return false;
      return new Date(r.createdAt).getTime() >= openedMs;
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
  }, [sales, refunds, username, counterSession.openedAt]);

  const expectedCash = Math.max(
    0,
    openingFloatCash + sessionStats.cashSales - sessionStats.cashRefunds
  );
  const hasCounted = countedCashInput.trim() !== '';
  const countedCash = hasCounted
    ? Math.max(0, Math.round(Number(countedCashInput) || 0))
    : 0;
  const diff = hasCounted ? countedCash - expectedCash : 0;
  const isMatched = hasCounted && diff === 0;

  // Strict tally rule for ALL cashiers (and Super Admin if a counter was opened!)
  const handleConfirmClose = () => {
    if (!isMatched) return;
    const closedAt = new Date().toISOString();

    const closedCounter: CounterSession = {
      ...counterSession,
      status: 'closed',
      closedAt,
      orderCount: sessionStats.orderCount,
      grossSales: sessionStats.grossSales,
      refundCount: sessionStats.refundCount,
      totalRefunds: sessionStats.totalRefunds,
      cashSales: sessionStats.cashSales,
      cashRefunds: sessionStats.cashRefunds,
      digitalSales: sessionStats.digitalSales,
      dueSales: sessionStats.dueSales,
      expectedCash,
      countedCash,
      diff: 0,
    };

    const handover: CashHandoverLog = {
      id: `ho-${Date.now()}`,
      dateKey: todayKey,
      cashierName: username,
      loginAt: counterSession.openedAt,
      logoutAt: closedAt,
      sessionSales: sessionStats.grossSales,
      sessionRefunds: sessionStats.totalRefunds,
      openingCash: openingFloatCash,
      expectedCash,
      countedCash,
      diff: 0,
    };

    onConfirmLogout(handover, closedCounter);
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
              {t.counterCloseBtn}
            </h2>
            <p className="text-[12px] text-[#5B655F] truncate">
              {username} ({getRoleLabel(role, lang)}) ·{' '}
              {formatTime(counterSession.openedAt, lang)}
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
          <div className="flex items-center gap-1.5 text-[11.5px] font-semibold text-[#0B6B46] bg-[#EFFAF4] border border-[#B7E2C9] rounded-xl px-3 py-1.5">
            <Lock className="w-3.5 h-3.5 shrink-0" />
            <span>{t.counterAutoNotice}</span>
          </div>

          {/* 100% Auto-Generated Read-Only Session Summary */}
          <div className="bg-[#F8F9F7] border border-[#E6E9E4] rounded-2xl p-3 space-y-1.5 text-[13px]">
            <div className="flex justify-between">
              <span className="text-[#5B655F] font-medium flex items-center gap-1">
                <Lock className="w-3 h-3 text-[#0B6B46]" />
                <span>{t.counterFloatLockedLabel}</span>
              </span>
              <span className="font-bold text-[#111814] tabular-nums">
                {formatCurrency(openingFloatCash, lang)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#5B655F]">{t.logoutSessionOrders}</span>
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
                {t.logoutSessionRefunds} (
                {toLocalDigits(sessionStats.refundCount, lang)})
              </span>
              <span className="font-semibold text-[#B42318] tabular-nums">
                −{formatCurrency(sessionStats.totalRefunds, lang)}
              </span>
            </div>
            {sessionStats.cashRefunds > 0 && (
              <div className="flex justify-between text-[12px]">
                <span className="text-[#B42318]">
                  {t.logoutSessionCashRefunds}
                </span>
                <span className="tabular-nums text-[#B42318]">
                  −{formatCurrency(sessionStats.cashRefunds, lang)}
                </span>
              </div>
            )}

            <div className="pt-2 mt-1 border-t border-[#DCE0D9] flex items-center justify-between">
              <span className="text-[13.5px] font-bold text-[#111814]">
                {t.logoutExpectedCash}
              </span>
              <span className="text-[20px] font-bold text-[#0B6B46] tabular-nums">
                {formatCurrency(expectedCash, lang)}
              </span>
            </div>
          </div>

          {/* ONLY Physical Count Input */}
          <div>
            <label
              htmlFor="logout-counted-cash"
              className="block text-[13px] font-bold text-[#111814] mb-1"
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
              className="w-full h-12 px-3.5 rounded-xl bg-white border-2 border-[#DCE0D9] text-[19px] font-bold text-[#111814] tabular-nums focus:outline-none focus:border-[#0B6B46]"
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

        <div className="p-3 bg-[#F8F9F7] border-t border-[#E6E9E4] grid grid-cols-2 gap-2">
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
            onClick={handleConfirmClose}
            className="h-11 rounded-xl bg-[#0B6B46] text-white text-[14px] font-semibold flex items-center justify-center gap-1.5 disabled:opacity-40 disabled:cursor-not-allowed transition-opacity"
          >
            <LogOut className="w-4 h-4" />
            <span>{t.logoutConfirmBtn}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
