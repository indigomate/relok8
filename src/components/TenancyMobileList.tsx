import { Badge } from './ui';
import { formatPLN } from '../utils/formatters';
import type { SupportedLocale } from '../utils/formatters';

export function TenancyMobileList({ tenancies, role, locale }: { tenancies: any[]; role: 'tenant' | 'landlord'; locale: SupportedLocale }) {
  const pl = locale === 'pl';
  const say = (en: string, po: string) => pl ? po : en;
  return <div className="space-y-3 sm:hidden">
    {tenancies.map(tenancy => <article key={tenancy._id} className="rounded-lg border border-[var(--color-border)] p-4 text-sm">
      <div className="flex items-start justify-between gap-2"><p className="font-semibold">{role === 'tenant' ? say('You', 'Ty') : tenancy.tenantNames?.join(', ') || say('Tenant name unavailable', 'Brak imienia najemcy')}</p><Badge tone={tenancy.status === 'current' ? 'success' : 'neutral'}>{tenancy.status === 'current' ? say('Current', 'Aktualny') : tenancy.status}</Badge></div>
      <dl className="mt-4 grid grid-cols-2 gap-3">
        <div><dt className="text-[var(--color-text-muted)]">{tenancy.startDateIsTakeoverEstimate ? say('Proposed takeover', 'Proponowana cesja') : say('Move-in', 'Początek')}</dt><dd className="font-medium">{tenancy.startDate}</dd></div>
        <div><dt className="text-[var(--color-text-muted)]">{say('Lease ends', 'Koniec umowy')}</dt><dd className="font-medium">{tenancy.endDate}</dd></div>
        <div><dt className="text-[var(--color-text-muted)]">{say('Monthly rent', 'Czynsz miesięczny')}</dt><dd className="font-medium">{formatPLN((tenancy.rentMinor || 0) / 100, locale)}</dd></div>
        <div><dt className="text-[var(--color-text-muted)]">{say('Deposit', 'Kaucja')}</dt><dd className="font-medium">{formatPLN((tenancy.depositMinor || 0) / 100, locale)}</dd></div>
      </dl>
    </article>)}
  </div>;
}
