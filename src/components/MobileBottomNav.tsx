import { Search, House, LayoutGrid } from 'lucide-react';
import type { SupportedLocale } from '../utils/formatters';
import { navigateTo } from '../utils/router';

export function MobileBottomNav({ currentPath, locale }: { currentPath: string; locale: SupportedLocale }) {
  const pl = locale === 'pl';
  const tabs = [
    {
      label: pl ? 'Odkrywaj' : 'Explore',
      path: pl ? '/pl' : '/',
      icon: Search,
      active: ['home', 'city'].includes(currentPath),
    },
    {
      label: pl ? 'Moje miejsce' : 'My Place',
      path: pl ? '/pl/place' : '/place',
      icon: House,
      active: ['place', 'os', 'list'].includes(currentPath),
    },
    {
      label: pl ? 'Usługi' : 'Services',
      path: pl ? '/pl/services' : '/services',
      icon: LayoutGrid,
      active: currentPath === 'services',
    },
  ];
  return (
    <nav
      aria-label={pl ? 'Nawigacja główna' : 'Main navigation'}
      className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white border-t border-slate-200 px-2 pt-1.5 grid grid-cols-3 pb-[max(0.5rem,env(safe-area-inset-bottom))]"
    >
      {tabs.map(({ label, path, icon: Icon, active }) => (
        <button
          key={path}
          type="button"
          aria-current={active ? 'page' : undefined}
          onClick={() => navigateTo(path)}
          className="min-h-12 flex flex-col gap-1 items-center justify-center rounded-xl text-xs font-medium text-slate-600 aria-[current=page]:bg-indigo-50 aria-[current=page]:text-indigo-700 focus-visible:ring-2 focus-visible:ring-indigo-600"
        >
          <Icon aria-hidden="true" size={20} />
          {label}
        </button>
      ))}
    </nav>
  );
}
