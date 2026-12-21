import React from 'react';
import { cn } from '../../utils/cn';

export default function Badge({
  children,
  variant = 'default',
  size = 'md',
  className = '',
  icon: Icon,
  ...props
}) {
  const baseStyles = 'inline-flex items-center font-semibold rounded-full select-none whitespace-nowrap';

  const variants = {
    default: 'bg-humind-surface text-humind-neutral-700',
    primary: 'bg-humind-primary-50 text-humind-cobalt',
    ink: 'bg-humind-ink text-white',
    lime: 'bg-humind-lime text-humind-ink',
    success: 'bg-humind-wellness-50 text-humind-wellness-700',
    sipp: 'bg-humind-primary-50 text-humind-cobalt border border-humind-primary-100',
    crisis: 'bg-rose-50 text-rose-700 border border-rose-200/70',
    warning: 'bg-humind-surface text-humind-neutral-700 border border-humind-neutral-200',
  };

  const sizes = {
    sm: 'text-[11px] px-2.5 py-0.5 gap-1',
    md: 'text-xs px-3 py-1 gap-1.5',
    lg: 'text-sm px-3.5 py-1.5 gap-2',
  };

  return (
    <span
      className={cn(baseStyles, variants[variant] || variants.default, sizes[size], className)}
      {...props}
    >
      {Icon && <Icon weight="duotone" className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />}
      {children}
    </span>
  );
}
