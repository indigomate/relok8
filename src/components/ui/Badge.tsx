import React from 'react';
import { classNames } from './classNames';

export type BadgeTone = 'neutral' | 'primary' | 'success' | 'warning' | 'danger' | 'dark';

const toneClasses: Record<BadgeTone, string> = {
  neutral: 'border-[var(--color-border)] bg-[var(--color-bg-subtle)] text-[var(--color-text)]',
  primary: 'border-[var(--color-info-border)] bg-[var(--color-info-bg)] text-[var(--color-info)]',
  success: 'border-[var(--color-success-border)] bg-[var(--color-success-bg)] text-[var(--color-success)]',
  warning: 'border-[var(--color-warning-border)] bg-[var(--color-warning-bg)] text-[var(--color-warning)]',
  danger: 'border-[var(--color-danger-border)] bg-[var(--color-danger-bg)] text-[var(--color-danger)]',
  dark: 'border-transparent bg-[var(--color-brand-navy)] text-[var(--color-brand-white)]',
};

const dotClasses: Record<BadgeTone, string> = {
  neutral: 'bg-slate-500',
  primary: 'bg-[var(--color-primary)]',
  success: 'bg-[var(--color-success)]',
  warning: 'bg-[var(--color-warning)]',
  danger: 'bg-[var(--color-danger)]',
  dark: 'bg-[var(--color-brand-indigo)]',
};

export function Badge({
  tone = 'neutral',
  dot = false,
  icon,
  className,
  children,
}: {
  tone?: BadgeTone;
  dot?: boolean;
  icon?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <span
      className={classNames(
        'inline-flex min-h-6 items-center gap-1.5 rounded-[var(--radius-pill)] border px-2.5 py-0.5 text-xs font-semibold leading-4',
        toneClasses[tone],
        className,
      )}
    >
      {dot && <span aria-hidden="true" className={classNames('h-1.5 w-1.5 rounded-full shrink-0', dotClasses[tone])} />}
      {icon && <span aria-hidden="true" className="shrink-0 inline-flex">{icon}</span>}
      <span>{children}</span>
    </span>
  );
}
