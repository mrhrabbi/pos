import type { Language } from '../types';

interface LanguageToggleProps {
  lang: Language;
  onChange: (lang: Language) => void;
}

export function LanguageToggle({ lang, onChange }: LanguageToggleProps) {
  return (
    <div
      className="inline-flex items-center p-0.5 rounded-lg bg-[#ECEFE9] border border-[#DFE3DC] shrink-0"
      role="group"
      aria-label="Language"
    >
      <button
        type="button"
        onClick={() => onChange('bn')}
        aria-pressed={lang === 'bn'}
        className={`px-2.5 h-7 rounded-md text-[12px] font-semibold leading-none whitespace-nowrap transition-colors ${
          lang === 'bn'
            ? 'bg-white text-[#0B6B46] shadow-xs'
            : 'text-[#525D56] hover:text-[#111814]'
        }`}
      >
        বাং
      </button>
      <button
        type="button"
        onClick={() => onChange('en')}
        aria-pressed={lang === 'en'}
        className={`px-2.5 h-7 rounded-md text-[12px] font-semibold leading-none whitespace-nowrap transition-colors ${
          lang === 'en'
            ? 'bg-white text-[#0B6B46] shadow-xs'
            : 'text-[#525D56] hover:text-[#111814]'
        }`}
      >
        EN
      </button>
    </div>
  );
}
