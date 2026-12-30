import { useState } from 'react';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { corporateDestination } from '../utils/domains';
import { formatPLN, type SupportedLocale } from '../utils/formatters';

export function estimateMoveIn(rent: string, bills: string, deposit: string) {
  function amount(raw: string) {
    const value = raw.trim().replace(',', '.');
    if (!value) return 0;
    return /^\d{1,8}(?:\.\d{1,2})?$/.test(value) ? Math.round(Number(value) * 100) : NaN;
  }
  const values = [rent, bills, deposit].map(amount);
  const errors = values.map((value, i) => !Number.isFinite(value) || (i === 0 && !!rent.trim() && value <= 0));
  const ready = !!rent.trim() && !errors.some(Boolean);
  return {
    errors,
    monthly: ready ? (values[0] + values[1]) / 100 : null,
    upfront: ready ? (values[0] + values[1] + values[2]) / 100 : null,
  };
}

function MoveInPlanner({ locale }: { locale: SupportedLocale }) {
  const pl = locale === 'pl';
  const [values, setValues] = useState(['', '', '']);
  const { errors, monthly, upfront } = estimateMoveIn(values[0], values[1], values[2]);
  const labels = pl
    ? ['Miesięczny czynsz', 'Miesięczne opłaty', 'Kaucja']
    : ['Monthly rent', 'Monthly bills', 'Deposit'];
  return (
    <section
      aria-labelledby="planner-title"
      className="rounded-2xl bg-white border border-slate-200 shadow-xs overflow-hidden"
    >
      <div className="p-5 sm:p-6">
        <div className="flex items-center justify-between gap-3 mb-4">
          <h2 id="planner-title" className="font-bold text-xl tracking-tight">
            {pl ? 'Koszt wprowadzenia' : 'Move-in budget'}
          </h2>
          <button
            type="button"
            disabled={!values.some(Boolean)}
            className="min-h-11 text-sm font-medium text-indigo-700 disabled:text-slate-400"
            onClick={() => setValues(['', '', ''])}
          >
            {pl ? 'Wyczyść' : 'Reset'}
          </button>
        </div>
        <div className="grid gap-3">
          {labels.map((label, i) => (
            <div key={i}>
              <div className="flex items-center gap-2 justify-between text-sm">
                <label htmlFor={'cost-' + i} className="font-medium">
                  {label}
                </label>
                <div className="flex items-center shrink-0 rounded-lg border border-slate-300 px-3 focus-within:ring-2 focus-within:ring-indigo-600">
                  <input
                    id={'cost-' + i}
                    inputMode="decimal"
                    autoComplete="off"
                    placeholder="0"
                    aria-invalid={errors[i]}
                    aria-describedby={errors[i] ? 'amount-error' : undefined}
                    className="min-h-11 w-20 sm:w-24 bg-transparent text-right outline-none tabular-nums text-base"
                    value={values[i]}
                    onChange={(event) => setValues(values.map((v, j) => (i === j ? event.target.value : v)))}
                  />
                  <span className="text-xs text-slate-500 ml-2">PLN</span>
                </div>
              </div>
            </div>
          ))}
          {errors.some(Boolean) && (
            <p id="amount-error" role="alert" className="text-sm text-rose-700">
              {pl
                ? 'Podaj dodatni czynsz i poprawne kwoty do dwóch miejsc po przecinku.'
                : 'Enter a positive rent and valid amounts with up to two decimal places.'}
            </p>
          )}
        </div>
      </div>
      <div className="bg-indigo-50/70 border-t border-indigo-100 p-5 sm:p-6 space-y-3">
        <dl aria-live="polite" aria-atomic="true" className="space-y-3 tabular-nums">
          <div className="flex flex-wrap gap-2 justify-between text-sm">
            <dt>{pl ? 'Miesięcznie' : 'Each month'}</dt>
            <dd className="font-semibold">{monthly === null ? '—' : formatPLN(monthly, locale)}</dd>
          </div>
          <div className="flex flex-wrap items-baseline gap-2 justify-between text-indigo-950 font-semibold">
            <dt>{pl ? 'Na start' : 'To move in'}</dt>
            <dd className="text-2xl tracking-tight">{upfront === null ? '—' : formatPLN(upfront, locale)}</dd>
          </div>
        </dl>
        <p className="text-xs leading-5 text-slate-600">
          {pl
            ? 'Szacunkowy koszt pierwszego miesiąca z opłatami i kaucją.'
            : 'Estimate includes the first month’s rent, bills and deposit.'}
        </p>
      </div>
    </section>
  );
}

export function ServicesPage({
  locale,
  onNavigate,
}: {
  locale: SupportedLocale;
  onBack: () => void;
  onNavigate: (path: string) => void;
}) {
  const pl = locale === 'pl';
  const t = (en: string, po: string) => (pl ? po : en);
  const groups = [
    {
      title: t('Moving in or out', 'Przeprowadzka'),
      rows: [
        [
          '/messages',
          t('Lease takeovers', 'Przejęcie najmu'),
          t(
            'Request approval and confirm handover in your conversation.',
            'Poproś o zgodę i potwierdź przekazanie w rozmowie.',
          ),
        ],
        [
          '/cesja-template',
          t('Transfer agreement', 'Umowa cesji'),
          t('Prepare a draft for the tenants and landlord.', 'Przygotuj projekt dla najemców i właściciela.'),
        ],
        [
          '/savings-calculator',
          t('Savings calculator', 'Kalkulator oszczędności'),
          t('Compare moving costs before you commit.', 'Porównaj koszty przed podjęciem decyzji.'),
        ],
      ],
    },
    {
      title: t('During your tenancy', 'W trakcie najmu'),
      rows: [
        [
          '/place',
          t('My Place', 'Moje miejsce'),
          t('Manage your home and connect your landlord.', 'Zarządzaj lokalem i zaproś właściciela.'),
        ],
        [
          '/place?tab=maintenance',
          t('Repairs', 'Naprawy'),
          t('Report an issue or track a repair in My Place.', 'Zgłoś problem lub śledź naprawę w Moim miejscu.'),
        ],
        [
          '/place?tab=documents',
          t('Property documents', 'Dokumenty lokalu'),
          t('Find shared files and tenancy records.', 'Znajdź udostępnione pliki i dokumenty najmu.'),
        ],
        [
          '/place?tab=ledger',
          t('Rent schedule', 'Harmonogram czynszu'),
          t('Check recorded amounts and due dates.', 'Sprawdź zapisane kwoty i terminy płatności.'),
        ],
      ],
    },
  ];
  const links = [
    ['/how-it-works', t('How it works', 'Jak to działa')],
    ['/safety-guide', t('Rental safety', 'Bezpieczny najem')],
    ['/meldunek-guide', t('Address registration', 'Meldunek')],
    ['/rewards', t('Tenant rewards', 'Nagrody dla najemców')],
    ['/help', t('Help and Onlo', 'Pomoc i Onlo')],
  ];
  const pay = corporateDestination('/platform/payments', pl ? 'pl' : 'en');
  return (
    <main className="r8-motion-page mx-auto w-full max-w-6xl px-5 sm:px-8 pt-7 sm:pt-12 pb-28">
      <h1 className="text-3xl sm:text-4xl font-bold tracking-tight mb-7 sm:mb-10">{t('Services', 'Usługi')}</h1>
      <div className="grid gap-x-14 lg:gap-x-20 gap-y-9 md:grid-cols-[minmax(0,1.3fr)_minmax(21rem,1fr)] items-start">
        <div className="space-y-9">
          {groups.map(({ title, rows }) => (
            <section key={title}>
              <h2 className="text-xl tracking-tight font-bold mb-3">{title}</h2>
              <div className="border-y border-slate-200 divide-y divide-slate-200">
                {rows.map(([path, label, description]) => (
                  <button
                    type="button"
                    key={path}
                    onClick={() => onNavigate(path)}
                    className="group w-full flex min-h-16 gap-4 items-center justify-between rounded-xl px-3 py-4 text-left motion-safe:transition-colors hover:bg-indigo-50/70 hover:text-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-indigo-600"
                  >
                    <span>
                      <span className="font-semibold">{label}</span>
                      <span className="block text-sm mt-1 text-slate-600">{description}</span>
                    </span>
                    <ArrowRight
                      aria-hidden="true"
                      size={18}
                      className="shrink-0 text-slate-400 group-hover:text-indigo-600 motion-safe:transition-transform motion-safe:group-hover:translate-x-1"
                    />
                  </button>
                ))}
              </div>
            </section>
          ))}
        </div>
        <div className="space-y-6">
          <MoveInPlanner locale={locale} />
          <section className="rounded-2xl bg-slate-950 text-white p-6">
            <div className="flex items-center gap-3">
              <h2 className="font-bold tracking-tight text-xl text-white">Relok8 Pay</h2>
              <span className="text-xs font-medium text-indigo-100 border border-indigo-300/40 rounded-full px-2.5 py-1">
                {t('Planned', 'W planach')}
              </span>
            </div>
            <p className="mt-3 text-sm text-slate-300 leading-6">
              {t(
                'We’re building rent payments and deposit tracking into the tenancy record. Payments are not available yet.',
                'Planujemy połączyć płatności czynszu i śledzenie kaucji z historią najmu. Płatności nie są jeszcze dostępne.',
              )}
            </p>
            <a
              className="mt-3 inline-flex gap-2 items-center min-h-11 font-semibold text-sm text-white hover:underline"
              href={pay.href}
            >
              {t('Explore the roadmap', 'Poznaj plany')}
              <ArrowUpRight size={16} aria-hidden="true" />
            </a>
          </section>
        </div>
      </div>
      <section className="mt-10">
        <h2 className="font-bold text-xl tracking-tight">{t('Guides and support', 'Poradniki i pomoc')}</h2>
        <div className="mt-2 flex flex-wrap gap-x-6">
          {links.map(([path, label]) => (
            <button
              type="button"
              key={path}
              className="text-indigo-700 hover:underline font-semibold text-sm min-h-11"
              onClick={() => onNavigate(path)}
            >
              {label}
            </button>
          ))}
        </div>
      </section>
    </main>
  );
}
