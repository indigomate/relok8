import React from 'react';
import { Building2, Home, Terminal } from 'lucide-react';
import { Relok8Domain, domainPath } from '../../utils/domains';
import type { SupportedLocale } from '../../utils/formatters';
import { navigateTo } from '../../utils/router';
import { BreadcrumbItem, Breadcrumbs } from './Breadcrumbs';
import { Button } from './Button';
import { Surface } from './Surface';
import { classNames } from './classNames';

const domainMeta: Record<
  Relok8Domain,
  {
    host: string;
    icon: React.ReactNode;
    badgeClass: string;
  }
> = {
  online: {
    host: 'relok8.online',
    icon: <Home className="h-3.5 w-3.5" aria-hidden="true" />,
    badgeClass: 'bg-[var(--color-secondary)] text-[var(--color-primary-text)] border-[var(--color-info-border)]',
  },
  io: {
    host: 'relok8.io',
    icon: <Building2 className="h-3.5 w-3.5" aria-hidden="true" />,
    badgeClass: 'bg-[var(--color-secondary)] text-[var(--color-primary-text)] border-[var(--color-info-border)]',
  },
  tech: {
    host: 'relok8.tech',
    icon: <Terminal className="h-3.5 w-3.5" aria-hidden="true" />,
    badgeClass: 'bg-[var(--color-brand-navy)] text-[var(--color-brand-white)] border-transparent',
  },
};

export function EnvironmentSwitcher({
  activeDomain,
  locale = 'en',
  extraActions,
}: {
  activeDomain: Relok8Domain;
  locale?: SupportedLocale;
  extraActions?: React.ReactNode;
}) {
  const domainLocale: 'en' | 'pl' = locale === 'pl' ? 'pl' : 'en';
  const targets = (['online', 'io', 'tech'] as const).filter((d) => d !== activeDomain);
  return (
    <div className="flex flex-wrap items-center gap-2 shrink-0">
      {targets.map((target) => {
        const meta = domainMeta[target];
        return (
          <Button
            key={target}
            variant="secondary"
            size="md"
            leadingIcon={meta.icon}
            onClick={() => navigateTo(domainPath(target, domainLocale))}
          >
            {meta.host}
          </Button>
        );
      })}
      {extraActions}
    </div>
  );
}

export function WorkspaceLayout({
  domain,
  locale = 'en',
  sectionLabel,
  title,
  description,
  breadcrumbs,
  headerActions,
  headerFooter,
  showEnvironmentSwitcher = true,
  workspaceOnly = false,
  onBack,
  backLabel,
  maxWidth = 'wide',
  className,
  children,
}: {
  domain: Relok8Domain;
  locale?: SupportedLocale;
  sectionLabel: string;
  title: React.ReactNode;
  description?: React.ReactNode;
  breadcrumbs?: BreadcrumbItem[];
  headerActions?: React.ReactNode;
  headerFooter?: React.ReactNode;
  showEnvironmentSwitcher?: boolean;
  workspaceOnly?: boolean;
  onBack?: () => void;
  backLabel?: string;
  maxWidth?: 'narrow' | 'workspace' | 'wide';
  className?: string;
  children: React.ReactNode;
}) {
  const meta = domainMeta[domain];
  const widthClass = {
    narrow: 'max-w-[var(--container-narrow)]',
    workspace: 'max-w-[var(--container-workspace)]',
    wide: 'max-w-[var(--container-wide)]',
  }[maxWidth];

  return (
    <main
      data-workspace-shell={workspaceOnly ? 'scoped' : 'standard'}
      className={classNames('r8-motion-page flex-1 bg-[var(--color-bg)] text-[var(--color-text)] pb-24', className)}
    >
      <div className={classNames('mx-auto px-4 sm:px-6 py-5 sm:py-7 space-y-5 sm:space-y-6', widthClass)}>
        {breadcrumbs && breadcrumbs.length > 0 && <Breadcrumbs items={breadcrumbs} />}

        <Surface as="header" padding="lg" elevation="xs" className="space-y-4 bg-white">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div className="min-w-0 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
                <span className={classNames('inline-flex items-center gap-1.5 rounded-[var(--radius-sm)] border px-2.5 py-1', meta.badgeClass)}>
                  {meta.icon}
                  <span>{workspaceOnly ? 'Relok8 OS' : meta.host}</span>
                  {workspaceOnly && <span className="sr-only">{meta.host}</span>}
                </span>
                <span aria-hidden="true" className={workspaceOnly ? 'text-slate-400' : 'text-[var(--color-text-subtle)]'}>/</span>
                <span className={workspaceOnly ? 'text-slate-300' : 'text-[var(--color-text-muted)]'}>{sectionLabel}</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[var(--color-text)] leading-tight">
                {title}
              </h1>
              {description && (
                <p className="text-sm text-[var(--color-text-muted)] max-w-3xl leading-relaxed">
                  {description}
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {!showEnvironmentSwitcher && onBack && (
                <Button variant="secondary" size="md" onClick={onBack}>
                  {backLabel || 'My Place'}
                </Button>
              )}
              {showEnvironmentSwitcher && <EnvironmentSwitcher activeDomain={domain} locale={locale} />}
              {headerActions}
            </div>
          </div>

          {headerFooter}
        </Surface>

        {children}
      </div>
    </main>
  );
}
