import React from 'react';
import { ArrowRight, ArrowUpRight, CheckCircle2 } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { COMPANY_SEO, READINESS_LABELS, type ReadinessStatus } from '../../data/companyContent';
import { companyPath, domainBaseOrigin, marketplaceHomeUrl, resolveDomainFromHost, type CompanySubpath } from '../../utils/domains';
import { navigateTo, type RouteType } from '../../utils/router';
import { CompanyReveal } from './CompanyReveal';
import { CompanyHeroScene } from './CompanyHeroScene';
import './company-pages.css';

export type CompanyLocale = 'en' | 'pl';
export const tr = (locale: CompanyLocale, en: string, pl: string) => locale === 'pl' ? pl : en;

/** Preserve unified preview paths while sending visitors on the corporate host to the correct app. */
export function corporateAppHref(domain: 'online' | 'io', locale: CompanyLocale, path = '/', hostname = typeof window !== 'undefined' ? window.location.hostname : '') {
  const cleanPath = path.startsWith('/') ? path : '/' + path;
  if (domain === 'online' && cleanPath === '/') return marketplaceHomeUrl(locale);
  const local = locale === 'pl' ? '/pl' + (cleanPath === '/' ? '' : cleanPath) : cleanPath;
  return resolveDomainFromHost(hostname) === 'tech' ? domainBaseOrigin(domain) + local : local;
}

export function followCorporateLink(event: React.MouseEvent<HTMLAnchorElement>, href: string, beforeNavigate?: () => void) {
  if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || !href.startsWith('/') || href.startsWith('//')) return;
  event.preventDefault();
  beforeNavigate?.();
  navigateTo(href);
}

export function CorporateLink({ href, children, variant = 'primary', className = '' }: { href: string; children: React.ReactNode; variant?: 'primary' | 'secondary' | 'text'; className?: string }) {
  const external = /^https:\/\//.test(href) || href.startsWith('mailto:');
  const Icon = external ? ArrowUpRight : ArrowRight;
  return <a className={`r8-corp-link r8-corp-link--${variant} ${className}`} href={href} onClick={(event) => followCorporateLink(event, href)}>{children}<span className="r8-corp-link-icon"><Icon size={16} strokeWidth={1.7} aria-hidden="true" /></span></a>;
}

export function CorporateReadiness({ status, locale }: { status: ReadinessStatus; locale: CompanyLocale }) {
  return <span className={`r8-corp-readiness r8-corp-readiness--${status}`}><i aria-hidden="true" />{READINESS_LABELS[status][locale]}</span>;
}

export function CorporatePage({ name, children }: { name: string; children: React.ReactNode }) {
  return <div className={`r8-corporate-page r8-page-${name}`} data-corporate-page={name}>{children}</div>;
}

export function CorporateHero({ route, locale, kicker, title, highlight, description, status, visual, actions, children }: { route: RouteType; locale: CompanyLocale; kicker: string; title: string; highlight?: string; description?: string; children?: React.ReactNode; status?: ReadinessStatus; visual?: React.ReactNode; actions?: React.ReactNode }) {
  const seo = COMPANY_SEO[route];
  return <section className={`r8-subhero ${visual ? 'r8-subhero-split' : 'r8-subhero-simple'}`} aria-labelledby="r8-page-title">
    <div className="r8-corp-container">
      <nav className="r8-corp-breadcrumb" aria-label={tr(locale, 'Breadcrumb', 'Ścieżka nawigacji')}>
        <a href={companyPath('', locale)} onClick={(event) => followCorporateLink(event, companyPath('', locale))}>relok8.tech</a><span aria-hidden="true">/</span>
        <span aria-current="page">{seo ? tr(locale, seo.breadcrumbEn, seo.breadcrumbPl) : kicker}</span>
      </nav>
      <div className="r8-subhero-grid">
        <CompanyReveal className="r8-subhero-copy">
          <div className="r8-subhero-meta"><p className="r8-corp-eyebrow">{kicker}</p></div>
          <h1 id="r8-page-title">{title}{highlight && <> <span>{highlight}</span></>}</h1>
          {description && <p className="r8-subhero-description">{description}</p>}
          {actions && <div className="r8-corp-actions">{actions}</div>}
          {status && <div className="r8-subhero-readiness"><CorporateReadiness status={status} locale={locale} /></div>}
        </CompanyReveal>
        {visual && <div className="r8-subhero-visual"><CompanyHeroScene route={route}>{visual}</CompanyHeroScene></div>}
        {children}
      </div>
    </div>
  </section>;
}

export function CorporateSection({ id, title, description, eyebrow, tone = 'paper', children, className = '' }: { id: string; title?: string; description?: string; eyebrow?: string; tone?: 'paper' | 'soft' | 'dark'; children: React.ReactNode; className?: string }) {
  return <section className={`r8-corp-section r8-corp-section--${tone} ${className}`} aria-labelledby={title ? id : undefined}>
    <div className="r8-corp-container">
      {title && <CompanyReveal className="r8-corp-section-heading">
        <div>{eyebrow && <p className="r8-corp-eyebrow">{eyebrow}</p>}<h2 id={id}>{title}</h2></div>
        {description && <p className="r8-corp-section-description">{description}</p>}
      </CompanyReveal>}
      {children}
    </div>
  </section>;
}

export interface CompanyFeature { icon: LucideIcon; title: string; description: string }
export function CorporateFeatures({ features, className = '' }: { features: CompanyFeature[]; className?: string }) {
  return <div className={`r8-corp-features ${className}`}>{features.map(({ icon: Icon, title, description }) =>
    <CompanyReveal key={title} className="r8-corp-feature"><span className="r8-corp-feature-icon"><Icon size={23} strokeWidth={1.6} aria-hidden="true" /></span><h3>{title}</h3><p>{description}</p></CompanyReveal>
  )}</div>;
}

export function CorporatePhoto({ src, alt, label, caption }: { src: string; alt: string; label?: string; caption?: string }) {
  return <figure className="r8-corp-photo"><img src={src} alt={alt} width={1200} height={896} fetchPriority="high" /><div className="r8-corp-photo-shade" aria-hidden="true" />{label && <figcaption className="r8-corp-photo-caption"><small>{caption}</small><strong>{label}</strong></figcaption>}</figure>;
}

export function CorporateStatus({ locale, status, available, next, children }: { locale: CompanyLocale; status: ReadinessStatus; available: string; next: string; children?: React.ReactNode }) {
  return <div className="r8-corp-status"><div className="r8-corp-status-heading"><h3>{tr(locale, 'Implementation status', 'Status wdrożenia')}</h3><CorporateReadiness status={status} locale={locale} /></div><div className="r8-corp-status-grid"><div><CheckCircle2 size={20} strokeWidth={1.7} aria-hidden="true" /><div><strong>{tr(locale, 'Current implementation', 'Obecna realizacja')}</strong><p>{available}</p></div></div><div><span className="r8-status-next-symbol" aria-hidden="true">→</span><div><strong>{tr(locale, 'Next on the roadmap', 'Kolejny etap rozwoju')}</strong><p>{next}</p></div></div></div>{children && <div className="r8-corp-actions">{children}</div>}</div>;
}

export function CorporateNext({ locale, title, description, link, secondary }: { locale: CompanyLocale; title: string; description?: string; link: { path: CompanySubpath; label: string }; secondary?: { path: CompanySubpath; label: string } }) {
  return <CorporateSection id="r8-next-title" tone="dark" className="r8-corp-next"><div className="r8-corp-next-inner"><div><h2 id="r8-next-title">{title}</h2>{description && <p>{description}</p>}</div><div className="r8-corp-actions"><CorporateLink href={companyPath(link.path, locale)}>{link.label}</CorporateLink>{secondary && <CorporateLink href={companyPath(secondary.path, locale)} variant="secondary">{secondary.label}</CorporateLink>}</div></div></CorporateSection>;
}
