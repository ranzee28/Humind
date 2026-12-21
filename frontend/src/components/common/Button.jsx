import React from 'react';
import { ArrowUpRight } from '@phosphor-icons/react';
import { cn } from '../../utils/cn';

export default function Button({
  children,
  variant = 'primary',
  size = 'md',
  className = '',
  isLoading = false,
  disabled = false,
  iconLeft: IconLeft,
  iconRight: IconRight,
  type = 'button',
  ...props
}) {
  const baseStyles =
    'inline-flex items-center justify-center font-semibold rounded-full whitespace-nowrap transition-all duration-300 ease-humind focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed select-none active:scale-[0.98]';

  const variants = {
    primary:
      'bg-humind-cobalt text-white hover:bg-humind-cobalt-dark focus-visible:ring-humind-cobalt shadow-soft hover:shadow-soft-hover',
    ink:
      'bg-humind-ink text-white hover:bg-humind-cobalt focus-visible:ring-humind-ink shadow-soft',
    white:
      'bg-white text-humind-ink hover:bg-humind-primary-50 focus-visible:ring-white shadow-soft',
    secondary:
      'bg-humind-primary-50 text-humind-cobalt hover:bg-humind-primary-100 focus-visible:ring-humind-cobalt',
    outline:
      'border border-humind-neutral-200 bg-white text-humind-ink hover:border-humind-cobalt/40 hover:text-humind-cobalt hover:bg-humind-primary-50/50 focus-visible:ring-humind-cobalt',
    ghost:
      'text-humind-neutral-600 hover:bg-humind-surface hover:text-humind-ink focus-visible:ring-humind-neutral-300',
    crisis:
      'bg-humind-crisis-600 text-white hover:bg-humind-crisis-700 focus-visible:ring-humind-crisis-500 shadow-sm',
  };

  const sizes = {
    sm: 'text-xs px-4 py-2 gap-1.5',
    md: 'text-sm px-5 py-2.5 gap-2',
    lg: 'text-[15px] px-6 py-3.5 gap-2.5',
  };

  return (
    <button
      type={type}
      disabled={disabled || isLoading}
      className={cn(baseStyles, variants[variant] || variants.primary, sizes[size], className)}
      {...props}
    >
      {isLoading ? (
        <span
          className="w-4 h-4 rounded-full border-2 border-current border-t-transparent animate-spin shrink-0"
          aria-hidden="true"
        />
      ) : IconLeft ? (
        <IconLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
      ) : null}

      <span>{children}</span>

      {!isLoading && IconRight && (
        <IconRight className="w-4 h-4 shrink-0" aria-hidden="true" />
      )}
    </button>
  );
}

/**
 * Button-in-Button nested pill CTA inspired by tactile agency craft.
 * Always keeps label single-line and pairs with a circular kinetic trailing badge.
 */
export function ActionPill({
  children,
  tone = 'white',
  size = 'md',
  className = '',
  icon: Icon = ArrowUpRight,
}) {
  const toneStyles = {
    white: {
      shell: 'bg-white text-humind-ink hover:bg-humind-primary-50 shadow-hero',
      badge: 'bg-humind-ink text-white group-hover:bg-humind-cobalt',
    },
    ink: {
      shell: 'bg-humind-ink text-white hover:bg-humind-cobalt shadow-soft',
      badge: 'bg-white/15 text-white group-hover:bg-white group-hover:text-humind-cobalt',
    },
    cobalt: {
      shell: 'bg-humind-cobalt text-white hover:bg-humind-cobalt-dark shadow-soft hover:shadow-soft-hover',
      badge: 'bg-white text-humind-cobalt',
    },
  };

  const sizeStyles = {
    sm: {
      shell: 'pl-4 pr-1.5 py-1.5 text-xs gap-2.5',
      badge: 'w-7 h-7',
      icon: 'w-3.5 h-3.5',
    },
    md: {
      shell: 'pl-5 pr-1.5 py-1.5 text-sm gap-3',
      badge: 'w-8 h-8',
      icon: 'w-4 h-4',
    },
    lg: {
      shell: 'pl-6 pr-2 py-2 text-[15px] gap-3.5',
      badge: 'w-9 h-9',
      icon: 'w-4 h-4',
    },
  };

  const t = toneStyles[tone] || toneStyles.white;
  const s = sizeStyles[size] || sizeStyles.md;

  return (
    <span
      className={cn(
        'group inline-flex items-center justify-between font-semibold rounded-full whitespace-nowrap transition-all duration-300 ease-humind active:scale-[0.98] select-none',
        t.shell,
        s.shell,
        className
      )}
    >
      <span>{children}</span>
      <span
        className={cn(
          'rounded-full flex items-center justify-center shrink-0 transition-transform duration-300 ease-humind group-hover:scale-105',
          t.badge,
          s.badge
        )}
        aria-hidden="true"
      >
        <Icon
          weight="bold"
          className={cn(
            'transition-transform duration-300 ease-humind group-hover:translate-x-0.5 group-hover:-translate-y-0.5',
            s.icon
          )}
        />
      </span>
    </span>
  );
}
