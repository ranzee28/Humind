import React from 'react';
import { cn } from '../../utils/cn';

/**
 * Logo utama Humind (256x256, trimmed & optimized: 829 KB -> 44.7 KB).
 * Master asli disimpan di folder root `assets/humind_logo-png01.png`.
 */
const LOGO_SRC = '/logo-humind-256.png';

export default function HumindLogo({ variant = 'light', className = '' }) {
  const isDark = variant === 'dark';

  return (
    <span className={cn('inline-flex items-center gap-2.5 select-none', className)}>
      <span
        className={cn(
          'w-9 h-9 rounded-xl overflow-hidden flex items-center justify-center shrink-0 transition-transform duration-300 ease-humind group-hover:scale-105',
          isDark ? 'bg-white p-1 shadow-soft' : ''
        )}
      >
        <img
          src={LOGO_SRC}
          alt=""
          className="w-full h-full object-contain"
          aria-hidden="true"
        />
      </span>
      <span
        className={cn(
          'font-display font-bold text-[21px] tracking-[-0.03em] leading-none',
          isDark
            ? 'text-white'
            : 'bg-gradient-to-r from-[#2c84ea] to-[#2fb9ab] bg-clip-text text-transparent'
        )}
      >
        Humind
      </span>
    </span>
  );
}
