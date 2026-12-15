import React from 'react';
import { ArrowLeft, ArrowRight, Award, Calculator, CircleHelp, FileText, Home, ShieldCheck } from 'lucide-react';
import { Button, Surface } from '../components/ui';
import type { SupportedLocale } from '../utils/formatters';

export function ServicesPage({
  locale,
  onBack,
  onNavigate,
}: {
  locale: SupportedLocale;
  onBack: () => void;
  onNavigate: (path: string) => void;
}) {
  const pl = locale === 'pl';
  const items = [
    {
      icon: Home,
      title: pl ? 'Jak to działa' : 'How it works',
      description: pl ? 'Poznaj proces przejęcia najmu.' : 'Learn how rental transfers work.',
      path: '/how-it-works',
    },
    {
      icon: Calculator,
      title: pl ? 'Kalkulator oszczędności' : 'Savings calculator',
      description: pl ? 'Porównaj koszty przeprowadzki.' : 'Compare relocation costs.',
      path: '/savings-calculator',
    },
    {
      icon: FileText,
      title: pl ? 'Dokumenty i poradniki' : 'Documents and guides',
      description: pl ? 'Wzór uzgodnienia przejęcia najmu.' : 'Explore the takeover agreement template.',
      path: '/cesja-template',
    },
    {
      icon: ShieldCheck,
      title: pl ? 'Bezpieczny najem' : 'Rental safety',
      description: pl ? 'Sprawdź wskazówki dotyczące bezpieczeństwa.' : 'Read practical rental safety guidance.',
      path: '/safety-guide',
    },
    {
      icon: Award,
      title: pl ? 'Program nagród' : 'Tenant rewards',
      description: pl ? 'Sprawdź program Relok8.' : 'Discover the Relok8 rewards programme.',
      path: '/rewards',
    },
    {
      icon: CircleHelp,
      title: pl ? 'Pomoc i wsparcie' : 'Help and support',
      description: pl ? 'Znajdź odpowiedzi na pytania.' : 'Find answers and get assistance.',
      path: '/help',
    },
  ];

  return (
    <main className="r8-motion-page w-full min-w-0 max-w-[var(--container-workspace)] mx-auto px-4 sm:px-6 pt-3 sm:pt-8 pb-[calc(5.5rem+env(safe-area-inset-bottom,0px))] md:pb-12">
      <Button
        variant="ghost"
        size="md"
        leadingIcon={<ArrowLeft size={16} />}
        onClick={onBack}
      >
        {pl ? 'Wróć' : 'Back'}
      </Button>

      <header className="mt-2 mb-5 sm:mb-6 space-y-1">
        <h1 className="text-2xl sm:text-3xl leading-tight font-bold tracking-tight text-[var(--color-text)]">
          {pl ? 'Usługi' : 'Services'}
        </h1>
        <p className="text-sm leading-snug text-[var(--color-text-muted)]">
          {pl ? 'Narzędzia i wsparcie na każdym etapie najmu.' : 'Tools and support for your rental journey.'}
        </p>
      </header>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
        {items.map(({ icon: Icon, title, description, path }) => (
          <Surface
            key={path}
            as="div"
            padding="none"
            elevation="xs"
            className="overflow-hidden hover:border-[var(--color-primary)] transition-colors"
          >
            <button
              type="button"
              onClick={() => onNavigate(path)}
              className="relative flex w-full min-h-20 min-w-0 items-center gap-3.5 text-left p-4 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] focus-visible:ring-inset"
            >
              <span
                aria-hidden="true"
                className="flex shrink-0 w-11 h-11 items-center justify-center rounded-xl bg-[var(--color-secondary)] text-[var(--color-primary-text)]"
              >
                <Icon size={20} />
              </span>
              <span className="block w-full min-w-0 flex-1">
                <span className="block text-sm leading-snug font-semibold text-[var(--color-text)] break-words">
                  {title}
                </span>
                <span className="block text-xs leading-snug mt-0.5 text-[var(--color-text-muted)] break-words">
                  {description}
                </span>
              </span>
              <ArrowRight size={16} aria-hidden="true" className="shrink-0 text-[var(--color-text-subtle)]" />
            </button>
          </Surface>
        ))}
      </div>
    </main>
  );
}
