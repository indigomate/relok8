import React from 'react';
import { classNames } from './classNames';

const controlBaseClass =
  'w-full rounded-[var(--radius-control)] border border-[var(--color-border-strong)] bg-[var(--color-surface)] text-sm text-[var(--color-text)] placeholder:text-[var(--color-text-subtle)] transition-colors focus:border-[var(--color-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]/20 disabled:cursor-not-allowed disabled:bg-[var(--color-bg-subtle)] disabled:text-[var(--color-text-muted)]';

const controlInvalidClass = 'border-[var(--color-danger)] focus:border-[var(--color-danger)] focus:ring-[var(--color-danger)]/20';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  leadingIcon?: React.ReactNode;
  trailingAddon?: React.ReactNode;
  invalid?: boolean;
  controlSize?: 'sm' | 'md';
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(function Input(
  { leadingIcon, trailingAddon, invalid, controlSize = 'md', className, ...props },
  ref,
) {
  const heightClass = controlSize === 'sm' ? 'min-h-10' : 'min-h-11';
  const hasInvalid = invalid || props['aria-invalid'] === true || props['aria-invalid'] === 'true';

  if (!leadingIcon && !trailingAddon) {
    return (
      <input
        ref={ref}
        className={classNames(controlBaseClass, heightClass, 'px-3.5 py-2', hasInvalid && controlInvalidClass, className)}
        {...props}
      />
    );
  }

  return (
    <div className="relative flex items-center">
      {leadingIcon && (
        <span aria-hidden="true" className="pointer-events-none absolute left-3.5 inline-flex text-[var(--color-text-subtle)]">
          {leadingIcon}
        </span>
      )}
      <input
        ref={ref}
        className={classNames(
          controlBaseClass,
          heightClass,
          'py-2',
          leadingIcon ? 'pl-10' : 'pl-3.5',
          trailingAddon ? 'pr-12' : 'pr-3.5',
          hasInvalid && controlInvalidClass,
          className,
        )}
        {...props}
      />
      {trailingAddon && (
        <span className="absolute right-3 inline-flex items-center text-xs font-medium text-[var(--color-text-subtle)]">
          {trailingAddon}
        </span>
      )}
    </div>
  );
});

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  invalid?: boolean;
}

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea(
  { invalid, className, rows = 3, ...props },
  ref,
) {
  const hasInvalid = invalid || props['aria-invalid'] === true || props['aria-invalid'] === 'true';
  return (
    <textarea
      ref={ref}
      rows={rows}
      className={classNames(controlBaseClass, 'p-3.5 leading-relaxed', hasInvalid && controlInvalidClass, className)}
      {...props}
    />
  );
});

export interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  invalid?: boolean;
  controlSize?: 'sm' | 'md';
}

export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(function Select(
  { invalid, controlSize = 'md', className, children, ...props },
  ref,
) {
  const heightClass = controlSize === 'sm' ? 'min-h-10' : 'min-h-11';
  const hasInvalid = invalid || props['aria-invalid'] === true || props['aria-invalid'] === 'true';
  return (
    <select
      ref={ref}
      className={classNames(controlBaseClass, heightClass, 'px-3 py-2 cursor-pointer', hasInvalid && controlInvalidClass, className)}
      {...props}
    >
      {children}
    </select>
  );
});

export interface CheckboxProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label: React.ReactNode;
  description?: React.ReactNode;
}

export const Checkbox = React.forwardRef<HTMLInputElement, CheckboxProps>(function Checkbox(
  { label, description, className, id, ...props },
  ref,
) {
  return (
    <label
      htmlFor={id}
      className={classNames(
        'flex min-h-11 items-start gap-3 rounded-[var(--radius-control)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2.5 text-sm cursor-pointer transition-colors hover:border-[var(--color-border-strong)]',
        props.disabled && 'cursor-not-allowed opacity-60',
        className,
      )}
    >
      <input
        ref={ref}
        id={id}
        type="checkbox"
        className="mt-0.5 h-4 w-4 shrink-0 rounded border-[var(--color-border-strong)] accent-[var(--color-primary)] cursor-pointer"
        {...props}
      />
      <span className="min-w-0">
        <span className="block text-sm font-medium text-[var(--color-text)] leading-5">{label}</span>
        {description && (
          <span className="mt-0.5 block text-xs leading-4 text-[var(--color-text-muted)]">{description}</span>
        )}
      </span>
    </label>
  );
});

export interface RadioOption {
  value: string;
  label: React.ReactNode;
  description?: React.ReactNode;
  disabled?: boolean;
}

export function RadioGroup({
  name,
  legend,
  value,
  onChange,
  options,
  className,
  columns = 2,
}: {
  name: string;
  legend?: string;
  value: string;
  onChange: (value: string) => void;
  options: RadioOption[];
  className?: string;
  columns?: 1 | 2 | 3;
}) {
  const gridClass = columns === 1 ? 'grid-cols-1' : columns === 3 ? 'grid-cols-1 sm:grid-cols-3' : 'grid-cols-1 sm:grid-cols-2';
  return (
    <fieldset className={classNames('space-y-2', className)}>
      {legend && <legend className="text-sm font-semibold text-[var(--color-text)]">{legend}</legend>}
      <div className={classNames('grid gap-2.5', gridClass)}>
        {options.map((opt) => {
          const checked = value === opt.value;
          return (
            <label
              key={opt.value}
              className={classNames(
                'flex min-h-11 items-start gap-2.5 rounded-[var(--radius-control)] border p-3 text-left transition-colors cursor-pointer',
                checked
                  ? 'border-[var(--color-primary)] bg-[var(--color-secondary)] ring-1 ring-[var(--color-primary)]'
                  : 'border-[var(--color-border)] bg-[var(--color-surface)] hover:border-[var(--color-border-strong)]',
                opt.disabled && 'cursor-not-allowed opacity-60',
              )}
            >
              <input
                type="radio"
                name={name}
                value={opt.value}
                checked={checked}
                disabled={opt.disabled}
                onChange={() => onChange(opt.value)}
                className="mt-1 h-4 w-4 shrink-0 accent-[var(--color-primary)]"
              />
              <span className="min-w-0">
                <span className="block text-xs font-semibold text-[var(--color-text)]">{opt.label}</span>
                {opt.description && (
                  <span className="mt-0.5 block text-xs text-[var(--color-text-muted)]">{opt.description}</span>
                )}
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
