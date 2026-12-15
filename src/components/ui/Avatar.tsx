import React, { useState } from 'react';
import { classNames } from './classNames';

export type AvatarSize = 'sm' | 'md' | 'lg';

const sizeClasses: Record<AvatarSize, string> = {
  sm: 'h-8 w-8 text-xs',
  md: 'h-10 w-10 text-sm',
  lg: 'h-16 w-16 text-lg',
};

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'R8';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function Avatar({
  src,
  name,
  alt,
  size = 'md',
  shape = 'circle',
  className,
}: {
  src?: string | null;
  name: string;
  alt?: string;
  size?: AvatarSize;
  shape?: 'circle' | 'rounded';
  className?: string;
}) {
  const [failed, setFailed] = useState(false);
  const showImage = Boolean(src && !failed);
  const radiusClass = shape === 'circle' ? 'rounded-full' : 'rounded-2xl';

  return (
    <span
      className={classNames(
        'inline-flex shrink-0 items-center justify-center overflow-hidden bg-[var(--color-brand-navy)] text-[var(--color-brand-white)] font-semibold select-none',
        sizeClasses[size],
        radiusClass,
        className,
      )}
    >
      {showImage ? (
        <img
          src={src!}
          alt={alt ?? name}
          onError={() => setFailed(true)}
          className="h-full w-full object-cover"
        />
      ) : (
        <span aria-hidden={alt === '' ? true : undefined}>{getInitials(name)}</span>
      )}
    </span>
  );
}
