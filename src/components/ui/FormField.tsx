import React from 'react';
import { classNames } from './classNames';

export function FormField({
  label,
  htmlFor,
  hint,
  error,
  required = false,
  srOnlyLabel = false,
  className,
  children,
}: {
  label: string;
  htmlFor: string;
  hint?: string;
  error?: string;
  required?: boolean;
  srOnlyLabel?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  const detailId = `${htmlFor}-${error ? 'error' : 'hint'}`;
  const existingDescribedBy = React.isValidElement(children)
    ? (children.props as Record<string, unknown>)['aria-describedby']
    : undefined;
  const mergedDescribedBy = [
    typeof existingDescribedBy === 'string' ? existingDescribedBy : undefined,
    error || hint ? detailId : undefined,
  ]
    .filter(Boolean)
    .join(' ') || undefined;

  const control = React.isValidElement(children)
    ? React.cloneElement(children as React.ReactElement<React.HTMLAttributes<HTMLElement>>, {
        'aria-describedby': mergedDescribedBy,
        'aria-invalid': error ? true : undefined,
      })
    : children;

  return (
    <div className={classNames('space-y-1.5', className)}>
      <label
        htmlFor={htmlFor}
        className={classNames(
          srOnlyLabel ? 'sr-only' : 'block text-xs sm:text-sm font-semibold text-[var(--color-text)]',
        )}
      >
        {label}
        {required && <span className="ml-1 text-[var(--color-danger)]" aria-hidden="true">*</span>}
        {required && <span className="sr-only"> required</span>}
      </label>
      {control}
      {(error || hint) && (
        <div
          id={detailId}
          className={classNames(
            'text-xs leading-5',
            error ? 'text-[var(--color-danger)] font-medium' : 'text-[var(--color-text-muted)]',
          )}
          role={error ? 'alert' : undefined}
        >
          {error || hint}
        </div>
      )}
    </div>
  );
}
