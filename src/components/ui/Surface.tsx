import React from 'react';
import { classNames } from './classNames';

export type SurfaceTone = 'default' | 'subtle' | 'primary' | 'warning' | 'danger' | 'dark';
export type SurfaceElevation = 'flat' | 'xs' | 'raised';

const toneClasses: Record<SurfaceTone, string> = {
  default: 'border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text)]',
  subtle: 'border-[var(--color-border)] bg-[var(--color-bg-subtle)] text-[var(--color-text)]',
  primary: 'border-[var(--color-info-border)] bg-[var(--color-secondary)] text-[var(--color-text)]',
  warning: 'border-[var(--color-warning-border)] bg-[var(--color-warning-bg)] text-[var(--color-text)]',
  danger: 'border-[var(--color-danger-border)] bg-[var(--color-danger-bg)] text-[var(--color-text)]',
  dark: 'border-slate-800 bg-[var(--color-brand-navy)] text-[var(--color-brand-white)]',
};

const elevationClasses: Record<SurfaceElevation, string> = {
  flat: '',
  xs: 'shadow-[var(--shadow-xs)]',
  raised: 'shadow-[var(--shadow-raised)]',
};

export interface SurfaceProps extends React.HTMLAttributes<HTMLElement> {
  as?: 'div' | 'section' | 'article' | 'aside' | 'header';
  padding?: 'none' | 'sm' | 'md' | 'lg';
  tone?: SurfaceTone;
  elevation?: SurfaceElevation;
}

export function Surface({
  as: Element = 'section',
  padding = 'md',
  tone = 'default',
  elevation = 'flat',
  className,
  children,
  ...props
}: SurfaceProps) {
  const paddingClass = { none: '', sm: 'p-3.5', md: 'p-5', lg: 'p-6 sm:p-7' }[padding];
  return (
    <Element
      className={classNames(
        'r8-surface relative rounded-[var(--radius-dialog)] border',
        toneClasses[tone],
        elevationClasses[elevation],
        paddingClass,
        className,
      )}
      data-tone={tone}
      data-elevation={elevation}
      {...props}
    >
      {children}
    </Element>
  );
}

export const Card = Surface;

export function CardHeader({
  title,
  description,
  actions,
  className,
}: {
  title: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={classNames('flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 pb-4 border-b border-[var(--color-border)]', className)}>
      <div className="min-w-0 space-y-1">
        <div className="text-base font-semibold text-[var(--color-text)] leading-6">{title}</div>
        {description && <div className="text-xs leading-5 text-[var(--color-text-muted)]">{description}</div>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div>}
    </div>
  );
}
