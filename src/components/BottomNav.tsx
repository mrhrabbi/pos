import { Package, PackagePlus, ReceiptText, Store } from 'lucide-react';
import { STRINGS } from '../i18n';
import type { AppTab, Language } from '../types';

interface BottomNavProps {
  lang: Language;
  activeTab: AppTab;
  onSelect: (tab: AppTab) => void;
}

export function BottomNav({ lang, activeTab, onSelect }: BottomNavProps) {
  const t = STRINGS[lang];
  const items: { id: AppTab; label: string; icon: typeof Store }[] = [
    { id: 'pos', label: t.tabPos, icon: Store },
    { id: 'receive', label: t.tabReceive, icon: PackagePlus },
    { id: 'sales', label: t.tabSales, icon: ReceiptText },
    { id: 'items', label: t.tabItems, icon: Package },
  ];

  return (
    <nav
      aria-label="Primary"
      className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[430px] z-30 bg-white/95 backdrop-blur-md border-t border-[#E2E5DF] no-print"
    >
      <div className="grid grid-cols-4 h-[56px]">
        {items.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelect(item.id)}
              aria-current={active ? 'page' : undefined}
              className={`flex flex-col items-center justify-center gap-0.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#0B6B46] ${
                active
                  ? 'text-[#0B6B46]'
                  : 'text-[#626C66] hover:text-[#111814]'
              }`}
            >
              <Icon className="w-[21px] h-[21px]" strokeWidth={active ? 2.3 : 1.8} />
              <span className="text-[11px] leading-none font-semibold whitespace-nowrap">
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
