import type { HousingTerms } from '../../convex/lib/listingTerms';
import { formatDate, formatPLN, type SupportedLocale } from '../utils/formatters';

export function HousingTermsSummary({ terms, locale, heading }: { terms: HousingTerms; locale: SupportedLocale; heading?: string }) {
  const pl = locale === 'pl';
  const money = (minor: number) => formatPLN(minor / 100, locale);
  const bills = terms.billsMode === 'included' ? (pl ? 'W cenie' : 'Included')
    : terms.billsMode === 'fixed' && terms.fixedBillsMinor !== undefined ? money(terms.fixedBillsMinor)
      : terms.billsMode === 'usage' ? (pl ? 'Według zużycia · kwota nieznana' : 'By usage · amount unknown')
        : (pl ? 'Do potwierdzenia' : 'To confirm');
  const knownMonthlyMinor = terms.rentMinor + terms.administrationMinor + (terms.billsMode === 'fixed' ? terms.fixedBillsMinor ?? 0 : 0);
  const rows = [
    [pl ? 'Czynsz' : 'Rent', money(terms.rentMinor)],
    [pl ? 'Opłaty administracyjne' : 'Administration', money(terms.administrationMinor)],
    [pl ? 'Media' : 'Utilities', bills],
    [pl ? 'Kaucja' : 'Deposit', money(terms.depositMinor)],
    [pl ? 'Proponowane przejęcie' : 'Proposed takeover', formatDate(terms.availableFrom, locale)],
    [pl ? 'Koniec obecnej umowy' : 'Current lease ends', formatDate(terms.leaseEndDate, locale)],
  ];
  return <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-700">
    <p className="mb-2 font-semibold text-slate-900">{heading || (pl ? 'Warunki ogłoszenia' : 'Advertised housing terms')}</p>
    <dl className="grid grid-cols-2 gap-x-3 gap-y-2">
      {rows.map(([label, value]) => <div key={label} className="contents"><dt>{label}</dt><dd className="text-right font-medium text-slate-900">{value}</dd></div>)}
    </dl>
    <p className="mt-3 flex justify-between border-t border-slate-200 pt-2 font-semibold text-slate-900"><span>{pl ? 'Znane koszty miesięczne' : 'Known monthly cost'}</span><span>{money(knownMonthlyMinor)}</span></p>
    {terms.advertisedNotes && <p className="mt-3 border-t border-slate-200 pt-2 whitespace-pre-wrap">{terms.advertisedNotes}</p>}
    <p className="mt-2 text-slate-600">{pl ? 'Potwierdź warunki z właścicielem przed podpisaniem umowy lub wpłatą.' : 'Confirm terms with the landlord before signing or paying.'}</p>
  </div>;
}
