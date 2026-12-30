import { useState, type FormEvent } from 'react';
import { AlertCircle, Eye, EyeOff, ShoppingBag, Store } from 'lucide-react';
import { authenticateUser } from '../data/users';
import { STRINGS } from '../i18n';
import type { AppUser, Language } from '../types';
import { BrandLogo } from './BrandLogo';
import { LanguageToggle } from './LanguageToggle';

interface LoginViewProps {
  lang: Language;
  activeOfferCount: number;
  onChangeLang: (lang: Language) => void;
  onLoginSuccess: (user: AppUser) => void;
  onOpenOnlineShop: () => void;
}

export function LoginView({
  lang,
  activeOfferCount,
  onChangeLang,
  onLoginSuccess,
  onOpenOnlineShop,
}: LoginViewProps) {
  const t = STRINGS[lang];
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState(false);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const matched = authenticateUser(username, password);
    if (matched) {
      setError(false);
      onLoginSuccess(matched);
    } else {
      setError(true);
    }
  };

  return (
    <div className="min-h-dvh flex flex-col bg-[#F5F6F4] px-5 pt-4 pb-8">
      <div className="flex items-center justify-between h-11 gap-2">
        <button
          type="button"
          onClick={onOpenOnlineShop}
          className="h-9 px-3 rounded-xl bg-white border border-[#DCE0D9] text-[#0B6B46] text-[12.5px] font-bold flex items-center gap-1.5 hover:bg-[#EFFAF4] transition-colors whitespace-nowrap"
        >
          <Store className="w-4 h-4 shrink-0" />
          <span>{t.onlineShopBtn}</span>
        </button>
        <LanguageToggle lang={lang} onChange={onChangeLang} />
      </div>

      <main className="flex-1 flex flex-col justify-center pb-8">
        <div className="flex flex-col items-center text-center mb-6">
          <BrandLogo className="w-14 h-14 mb-4 shadow-sm rounded-[15px]" />
          <h1 className="text-[28px] leading-tight font-bold tracking-tight text-[#111814] [text-wrap:balance]">
            {t.storeName}
          </h1>
          <p className="mt-1.5 text-[15px] text-[#5B655F]">{t.storeTagline}</p>
        </div>

        <button
          type="button"
          onClick={onOpenOnlineShop}
          className="mb-4 w-full px-4 py-3 rounded-2xl bg-[#EFFAF4] border border-[#B7E2C9] text-left flex items-center justify-between gap-3 hover:bg-[#E3F6EB] active:scale-[0.99] transition-all"
        >
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-10 h-10 rounded-xl bg-[#0B6B46] text-white flex items-center justify-center shrink-0">
              <ShoppingBag className="w-5 h-5" />
            </span>
            <div className="min-w-0">
              <p className="text-[14.5px] font-bold text-[#0B6B46] truncate">
                {t.onlineShopTitle}
              </p>
              <p className="text-[12px] text-[#3F4A43] truncate">
                {activeOfferCount > 0
                  ? `${t.onlineShopSubtitle} · ${activeOfferCount} ${t.onlineShopOfferTag}`
                  : t.onlineShopSubtitle}
              </p>
            </div>
          </div>
          <span className="text-[12px] font-bold text-[#0B6B46] shrink-0">
            →
          </span>
        </button>

        <form
          onSubmit={handleSubmit}
          noValidate
          className="bg-white border border-[#E2E5DF] rounded-2xl p-5 space-y-4"
        >
          <div>
            <label
              htmlFor="login-username"
              className="block text-[14px] font-semibold text-[#1D2620] mb-1.5"
            >
              {t.username}
            </label>
            <input
              id="login-username"
              name="username"
              type="text"
              autoComplete="username"
              autoCapitalize="none"
              autoCorrect="off"
              value={username}
              onChange={(e) => {
                setUsername(e.target.value);
                if (error) setError(false);
              }}
              placeholder={t.usernamePlaceholder}
              className="w-full h-12 px-3.5 rounded-xl bg-[#F8F9F7] border border-[#DCE0D9] text-[15px] text-[#111814] placeholder:text-[#8A948D] focus:outline-none focus:bg-white focus:border-[#0B6B46] focus:ring-2 focus:ring-[#0B6B46]/15 transition-colors"
            />
          </div>

          <div>
            <label
              htmlFor="login-password"
              className="block text-[14px] font-semibold text-[#1D2620] mb-1.5"
            >
              {t.password}
            </label>
            <div className="relative">
              <input
                id="login-password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (error) setError(false);
                }}
                placeholder={t.passwordPlaceholder}
                className="w-full h-12 pl-3.5 pr-12 rounded-xl bg-[#F8F9F7] border border-[#DCE0D9] text-[15px] text-[#111814] placeholder:text-[#8A948D] focus:outline-none focus:bg-white focus:border-[#0B6B46] focus:ring-2 focus:ring-[#0B6B46]/15 transition-colors"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? t.hidePassword : t.showPassword}
                className="absolute right-0.5 top-0.5 w-11 h-11 flex items-center justify-center rounded-xl text-[#5B655F] hover:text-[#111814] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B6B46]"
              >
                {showPassword ? (
                  <EyeOff className="w-[18px] h-[18px]" />
                ) : (
                  <Eye className="w-[18px] h-[18px]" />
                )}
              </button>
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="flex items-center gap-2 text-[13px] font-medium text-[#B42318] bg-[#FEF3F2] border border-[#FECDCA] rounded-xl px-3 py-2.5"
            >
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{t.invalidCredentials}</span>
            </div>
          )}

          <button
            type="submit"
            className="w-full h-12 rounded-xl bg-[#0B6B46] hover:bg-[#085437] active:scale-[0.98] text-white text-[16px] font-semibold transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B6B46] focus-visible:ring-offset-2"
          >
            {t.signIn}
          </button>
        </form>

        <p className="mt-5 text-center text-[12.5px] text-[#626C66]">
          {t.defaultHint}
        </p>
      </main>
    </div>
  );
}
