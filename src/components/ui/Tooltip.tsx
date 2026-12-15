import React, { useEffect, useId, useState } from 'react';
import { classNames } from './classNames';

export function Tooltip({
  content,
  children,
  side = 'top',
  className,
}: {
  content: React.ReactNode;
  children: React.ReactElement<React.HTMLAttributes<HTMLElement>>;
  side?: 'top' | 'bottom';
  className?: string;
}) {
  const tooltipId = useId();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);

  const child = React.cloneElement(children, {
    'aria-describedby': open ? tooltipId : children.props['aria-describedby'],
    onFocus: (e: React.FocusEvent<HTMLElement>) => {
      setOpen(true);
      children.props.onFocus?.(e);
    },
    onBlur: (e: React.FocusEvent<HTMLElement>) => {
      setOpen(false);
      children.props.onBlur?.(e);
    },
  });

  return (
    <span
      className={classNames('relative inline-flex', className)}
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      {child}
      {open && (
        <span
          id={tooltipId}
          role="tooltip"
          className={classNames(
            'pointer-events-none absolute left-1/2 z-[var(--z-dropdown)] -translate-x-1/2 whitespace-nowrap rounded-[var(--radius-sm)] bg-[var(--color-brand-navy)] px-2.5 py-1.5 text-xs font-medium text-[var(--color-brand-white)] shadow-[var(--shadow-float)]',
            side === 'top' ? 'bottom-full mb-2' : 'top-full mt-2',
          )}
        >
          {content}
        </span>
      )}
    </span>
  );
}
