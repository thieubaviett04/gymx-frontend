'use client';

import React from 'react';
import { cn } from '@/lib/utils';

export interface InfoItemProps {
  label: string;
  value?: React.ReactNode;
  isHighlight?: boolean;
  className?: string;
  valueClassName?: string;
  fallback?: string;
}

export function InfoItem({
  label,
  value,
  isHighlight = false,
  className,
  valueClassName,
  fallback = '—',
}: InfoItemProps) {
  const displayValue =
    value !== undefined && value !== null && value !== '' ? value : fallback;

  return (
    <div className={cn('flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0', className)}>
      <span className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#64748B] leading-none">
        {label}
      </span>
      <div
        className={cn(
          'text-[13px] min-[1680px]:text-[14px] leading-relaxed break-words',
          isHighlight ? 'font-semibold text-[#064343]' : 'font-medium text-[#011010]',
          valueClassName
        )}
      >
        {displayValue}
      </div>
    </div>
  );
}
