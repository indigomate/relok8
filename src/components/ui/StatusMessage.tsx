import React from 'react';
import { AlertCircle, CheckCircle2, Info, TriangleAlert } from 'lucide-react';
import { classNames } from './classNames';

export type StatusTone = 'success' | 'error' | 'warning' | 'info';

const toneClasses: Record<StatusTone, string> = {
  success: 'border-[var(--color-success-border)] bg-[var(--color-success-bg)] text-emerald-950',
  error: 'border-[var(--color-danger-border)] bg-[var(--color-danger-bg)] text-red-950',
  warning: 'border-[var(--color-warning-border)] bg-[var(--color-warning-bg)] text-amber-950',
  info: 'border-[var(--color-info-border)] bg-[var(--color-info-bg)] text-indigo-950',
};

const iconClasses: Record<StatusTone, string> = {
  success: 'text-[var(--color-success)]',
  error: 'text-[var(--color-danger)]',
  warning: 'text-[var(--color-warning)]',
  info: 'text-[var(--color-primary)]',
};

const icons: Record<StatusTone, React.ReactNode> = {
  success: <CheckCircle2 className="h-5 w-5" />,
  error: <AlertCircle className="h-5 w-5" />,
  warning: <TriangleAlert className="h-5 w-5" />,
  info: <Info className="h-5 w-5" />,
};

export function StatusMessage({
  tone = 'info',
  title,
  action,
  children,
  className,
}: {
  tone?: StatusTone;
  title?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  const isError = tone === 'error';

  return (
    <div
      role={isError ? 'alert' : 'status'}
      aria-live={isError ? 'assertive' : 'polite'}
      aria-atomic="true"
      className={classNames(
        'flex items-start gap-3 rounded-[var(--radius-control)] border p-4 text-sm leading-5',
        toneClasses[tone],
        className,
      )}
    >
      <span aria-hidden="true" className={classNames('mt-0.5 shrink-0', iconClasses[tone])}>
        {icons[tone]}
      </span>
      <div className="min-w-0 flex-1">
        {title && <div className="font-semibold">{title}</div>}
        <div className={classNames(title && 'mt-0.5')}>{children}</div>
      </div>
      {action && <div className="shrink-0 self-center">{action}</div>}
    </div>
  );
}
