import { useEffect, useState, type FormEvent } from 'react';
import { Banknote, Clock, Lock, LogOut, ShieldCheck } from 'lucide-react';
import { getRoleLabel } from '../data/users';
import { STRINGS, formatCurrency } from '../i18n';
import type { Language, UserProfile, UserRole } from '../types';
import { formatBdTime } from '../utils/bdTime';
import { BrandLogo } from './BrandLogo';
import { LanguageToggle } from './LanguageToggle';

interface CounterOpenViewProps {
  lang: Language;
  username: string;
  role: UserRole;
  userProfile?: UserProfile;
  canOpenCounter: boolean;
  blockReason: 'none' | 'final_closed' | 'paused' | 'outside_hours';
  onChangeLang: (lang: Language) => void;
  onOpenCounter: (openingFloatCash: number) => void;
  onCancelLogout: () => void;
}

const QUICK_FLOATS = [0, 500, 1000, 2000, 5000];

export function CounterOpenView({
  lang,
  username,
  role,
  userProfile,
  canOpenCounter,
  blockReason,
  onChangeLang,
  onOpenCounter,
  onCancelLogout,
}: CounterOpenViewProps) {
  const t = STRINGS[lang];
  const [floatInput, setFloatInput] = useState('');
  const [error, setError] = useState(false);
  const [now, setNow] = useState(() => new Date());

  // Keep live Bangladesh clock updated every 15 seconds
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 15_000);
    return () => window.clearInterval(timer);
  }, []);

  const parsedFloat = Math.max(0, Math.round(Number(floatInput) || 0));
  const displayName = userProfile?.displayName?.trim() || username;
  const designation = userProfile?.designation?.trim() || getRoleLabel(role, lang);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!canOpenCounter) return;
    if (
      floatInput.trim() === '' ||
      Number(floatInput) < 0 ||
      Number.isNaN(Number(floatInput))
    ) {
      setError(true);
      return;
    }
    setError(false);
    onOpenCounter(parsedFloat);
  };

  return (
    <div className="min-h-dvh flex flex-col bg-[#F5F6F4] px-5 pt-4 pb-8">
      <div className="flex items-center justify-between h-11 gap-2">
        <button
          type="button"
          onClick={onCancelLogout}
          className="h-9 px-3 rounded-xl bg-white border border-[#DCE0D9] text-[#525D56] text-[12.5px] font-semibold flex items-center gap-1.5 hover:bg-[#F3F4F1]"
        >
          <LogOut className="w-4 h-4" />
          <span>{t.logout}</span>
        </button>
        <LanguageToggle lang={lang} onChange={onChangeLang} />
      </div>

      <main className="flex-1 flex flex-col justify-center pb-8">
        <div className="flex flex-col items-center text-center mb-5">
          {userProfile?.photoDataUrl ? (
            <img
              src={userProfile.photoDataUrl}
              alt={displayName}
              className="w-16 h-16 mb-3 rounded-full object-cover border-2 border-[#0B6B46] shadow-sm"
            />
          ) : (
            <BrandLogo className="w-12 h-12 mb-3 shadow-sm rounded-[13px]" />
          )}
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#E8F6EE] text-[#0B6B46] text-[11.5px] font-bold mb-2">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>
              {displayName} · {designation}
            </span>
          </span>
          <h1 className="text-[24px] leading-tight font-bold tracking-tight text-[#111814]">
            {t.counterOpenTitle}
          </h1>
          <p className="mt-1.5 text-[14px] text-[#5B655F] max-w-[300px] leading-snug">
            {t.counterOpenSubtitle}
          </p>
        </div>

        {/* Live Bangladesh shift window info banner */}
        <div className="mb-3 rounded-xl bg-white border border-[#E2E5DF] px-3 py-2 flex items-start gap-2 text-[12px] text-[#3F4A43]">
          <Clock className="w-4 h-4 text-[#0B6B46] shrink-0 mt-0.5" />
          <div className="min-w-0 leading-snug">
            <p className="font-bold text-[#111814]">{t.bdShiftWindowLabel}</p>
            <p className="text-[#5B655F] mt-0.5">
              {t.bdCurrentTimePrefix}: {formatBdTime(now, lang)}
            </p>
          </div>
        </div>

        {!canOpenCounter ? (
          <div
            className={`border rounded-2xl p-5 text-center space-y-2 ${
              blockReason === 'outside_hours'
                ? 'bg-[#FFF6ED] border-[#FEDF89] text-[#B54708]'
                : 'bg-[#FEF3F2] border-[#FECDCA] text-[#B42318]'
            }`}
          >
            {blockReason === 'outside_hours' ? (
              <Clock className="w-6 h-6 mx-auto" />
            ) : (
              <Lock className="w-6 h-6 mx-auto" />
            )}
            <p className="text-[14px] font-bold leading-snug">
              {blockReason === 'final_closed'
                ? t.bdFinalClosedNoReopen
                : blockReason === 'paused'
                  ? t.bdShiftPausedNotice
                  : t.bdOutsideShiftWindow}
            </p>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            noValidate
            className="bg-white border border-[#E2E5DF] rounded-2xl p-5 space-y-4 shadow-xs"
          >
            <div>
              <label
                htmlFor="opening-float-cash"
                className="flex items-center gap-1.5 text-[14px] font-bold text-[#111814] mb-2"
              >
                <Banknote className="w-4 h-4 text-[#0B6B46]" />
                <span>{t.floatCashLabel}</span>
              </label>
              <input
                id="opening-float-cash"
                type="number"
                inputMode="numeric"
                min="0"
                autoFocus
                value={floatInput}
                onChange={(e) => {
                  setFloatInput(e.target.value);
                  if (error) setError(false);
                }}
                placeholder={t.floatCashPlaceholder}
                className="w-full h-14 px-4 rounded-xl bg-[#F8F9F7] border-2 border-[#DCE0D9] text-[24px] font-bold text-[#0B6B46] tabular-nums text-center focus:outline-none focus:bg-white focus:border-[#0B6B46] transition-colors"
              />
            </div>

            <div className="grid grid-cols-5 gap-1.5">
              {QUICK_FLOATS.map((amt) => (
                <button
                  key={amt}
                  type="button"
                  onClick={() => {
                    setFloatInput(String(amt));
                    if (error) setError(false);
                  }}
                  className={`h-9 rounded-lg text-[11.5px] font-bold tabular-nums border transition-colors ${
                    floatInput === String(amt)
                      ? 'bg-[#0B6B46] border-[#0B6B46] text-white'
                      : 'bg-[#F8F9F7] border-[#DCE0D9] text-[#3F4A43] hover:bg-[#EFFAF4]'
                  }`}
                >
                  {formatCurrency(amt, lang)}
                </button>
              ))}
            </div>

            <p className="flex items-start gap-1.5 text-[12px] text-[#5B655F] bg-[#F8F9F7] border border-[#E6E9E4] rounded-xl px-3 py-2 leading-snug">
              <Lock className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#0B6B46]" />
              <span>{t.floatCashHint}</span>
            </p>

            {error && (
              <p className="text-[12.5px] font-semibold text-[#B42318] text-center">
                {t.floatCashRequiredError}
              </p>
            )}

            <button
              type="submit"
              className="w-full h-12 rounded-xl bg-[#0B6B46] hover:bg-[#085437] active:scale-[0.98] text-white text-[16px] font-bold transition-all"
            >
              {t.openCounterBtn}
            </button>
          </form>
        )}

        <p className="mt-4 text-center text-[11.5px] text-[#6B756F] leading-snug px-2">
          {t.bdShiftWindowNote}
        </p>
      </main>
    </div>
  );
}
