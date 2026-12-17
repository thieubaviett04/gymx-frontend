'use client';

import React from 'react';
import { cn } from '@/lib/utils';
import {
  EMPTY_ILLUSTRATION_MAP,
  type EmptyIllustration,
} from './stateIllustrations';

export interface EmptyStateProps {
  icon?: React.ReactNode;
  illustration?: EmptyIllustration;
  title: string;
  description?: string;
  subtitle?: string;
  action?: React.ReactNode;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_STYLES = {
  sm: {
    container: 'py-6 sm:py-7 min-[1680px]:py-10 px-4',
    image:
      'w-[72px] h-[72px] sm:w-[80px] sm:h-[80px] min-[1680px]:w-[100px] min-[1680px]:h-[100px] mb-2.5 min-[1680px]:mb-3.5',
    title:
      'text-[13px] sm:text-[13.5px] min-[1680px]:text-[15px] font-medium text-[#202939] leading-snug',
    description:
      'text-[12px] min-[1680px]:text-[13px] font-normal text-[#64748B] leading-relaxed mt-1 max-w-[300px] min-[1680px]:max-w-[360px]',
  },
  md: {
    container: 'flex-1 py-8 sm:py-10 min-[1680px]:py-14 px-4',
    image:
      'w-[84px] h-[84px] sm:w-[96px] sm:h-[96px] min-[1680px]:w-[120px] min-[1680px]:h-[120px] mb-3 min-[1680px]:mb-4',
    title:
      'text-[13.5px] sm:text-[14.5px] min-[1680px]:text-[16px] font-medium text-[#202939] leading-snug',
    description:
      'text-[12px] sm:text-[12.5px] min-[1680px]:text-[14px] font-normal text-[#64748B] leading-relaxed mt-1 max-w-[320px] sm:max-w-[380px] min-[1680px]:max-w-[440px]',
  },
  lg: {
    container: 'py-10 sm:py-12 min-[1680px]:py-16 px-4',
    image:
      'w-[96px] h-[96px] sm:w-[108px] sm:h-[108px] min-[1680px]:w-[136px] min-[1680px]:h-[136px] mb-3.5 min-[1680px]:mb-5',
    title:
      'text-[14.5px] sm:text-[15.5px] min-[1680px]:text-[17px] font-medium text-[#202939] leading-snug',
    description:
      'text-[12.5px] sm:text-[13px] min-[1680px]:text-[14px] font-normal text-[#64748B] leading-relaxed mt-1.5 max-w-[360px] min-[1680px]:max-w-[440px]',
  },
} as const;

export function EmptyState({
  icon,
  illustration = 'default',
  title,
  description,
  subtitle,
  action,
  size = 'md',
  className,
}: EmptyStateProps) {
  const styles = SIZE_STYLES[size];
  const resolvedDescription = description ?? subtitle;

  return (
    <div
      className={cn(
        'w-full flex flex-col items-center justify-center text-center',
        styles.container,
        className,
      )}
    >
      {icon ? (
        <div className="mb-3 min-[1680px]:mb-4 text-[#94A3B8]">{icon}</div>
      ) : (
        <img
          src={EMPTY_ILLUSTRATION_MAP[illustration]}
          alt={title}
          className={cn('object-contain select-none', styles.image)}
        />
      )}
      <h3 className={cn('font-sans', styles.title)}>{title}</h3>
      {resolvedDescription && (
        <p className={cn('font-sans', styles.description)}>
          {resolvedDescription}
        </p>
      )}
      {action && <div className="mt-4 min-[1680px]:mt-5">{action}</div>}
    </div>
  );
}

export default EmptyState;
