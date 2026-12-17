'use client';

import React from 'react';
import { cn } from '@/lib/utils';

export interface GymXLogoProps {
  /** 'light' = nền sáng (chữ GYM đen), 'dark' = nền tối (chữ GYM trắng) */
  variant?: 'light' | 'dark';
  /** Khi sidebar thu gọn, chỉ hiện khối vuông [X] */
  collapsed?: boolean;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_MAP = {
  sm: {
    wrapper: 'gap-2',
    text: 'text-[19px] min-[1680px]:text-[21px]',
    box: 'w-[30px] h-[30px] min-[1680px]:w-[34px] min-[1680px]:h-[34px]',
    xText: 'text-[19px] min-[1680px]:text-[21px]',
  },
  md: {
    wrapper: 'gap-2 sm:gap-2.5',
    text: 'text-[20px] sm:text-[22px] min-[1680px]:text-[24px]',
    box: 'w-[32px] h-[32px] sm:w-[35px] sm:h-[35px] min-[1680px]:w-[38px] min-[1680px]:h-[38px]',
    xText: 'text-[20px] sm:text-[22px] min-[1680px]:text-[24px]',
  },
  lg: {
    wrapper: 'gap-2.5 sm:gap-3',
    text: 'text-[26px] sm:text-[30px] min-[1680px]:text-[34px]',
    box: 'w-[42px] h-[42px] sm:w-[48px] sm:h-[48px] min-[1680px]:w-[54px] min-[1680px]:h-[54px]',
    xText: 'text-[26px] sm:text-[30px] min-[1680px]:text-[34px]',
  },
} as const;

export function GymXLogo({
  variant = 'light',
  collapsed = false,
  size = 'sm',
  className,
}: GymXLogoProps) {
  const s = SIZE_MAP[size];

  return (
    <span
      className={cn(
        'inline-flex items-center select-none leading-none',
        s.wrapper,
        className,
      )}
      aria-label="GYMX"
    >
      {!collapsed && (
        <span
          className={cn(
            'font-heading font-extrabold tracking-[0.03em] leading-none',
            s.text,
            variant === 'dark' ? 'text-white' : 'text-[#000000]',
          )}
        >
          GYM
        </span>
      )}
      <span
        className={cn(
          'inline-flex items-center justify-center bg-[#064343] shrink-0 leading-none',
          variant === 'dark' && 'ring-1 ring-white/15',
          s.box,
        )}
      >
        <span
          className={cn(
            'font-heading font-extrabold text-white leading-none',
            s.xText,
          )}
        >
          X
        </span>
      </span>
    </span>
  );
}

export default GymXLogo;
