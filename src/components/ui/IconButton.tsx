import React from 'react';
import { classNames } from './classNames';

export type IconButtonVariant = 'ghost' | 'outline' | 'subtle';

const variantClasses: Record<IconButtonVariant, string> = {
  ghost: 'border-transparent bg-transparent text-[var(--color-text-muted)] hover:bg-[var(--color-bg-subtle)] hover:text-[var(--color-primary-text)]',
  outline: 'border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text)] hover:bg-[var(--color-bg-subtle)] hover:border-[var(--color-border-strong)]',
  subtle: 'border-transparent bg-[var(--color-bg-subtle)] text-[var(--color-text)] hover:bg-slate-200/80',
};

export interface IconButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  label: string;
  size?: 'sm' | 'md';
  variant?: IconButtonVariant;
}

export const IconButton = React.forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton(
  {
    label,
    size = 'md',
    variant = 'ghost',
    className,
    children,
    type = 'button',
    ...props
  },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      aria-label={label}
      className={classNames(
        'inline-flex shrink-0 items-center justify-center rounded-full border transition-colors cursor-pointer',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] focus-visible:ring-offset-2',
        'disabled:cursor-not-allowed disabled:opacity-50',
        variantClasses[variant],
        size === 'sm' ? 'min-h-10 min-w-10' : 'min-h-11 min-w-11',
        className,
      )}
      {...props}
    >
      <span aria-hidden="true" className="inline-flex items-center justify-center gap-1">
        {children}
      </span>
    </button>
  );
});
