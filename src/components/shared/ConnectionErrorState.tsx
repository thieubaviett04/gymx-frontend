'use client';

import React from 'react';
import { RotateCw } from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  resolveErrorStateMeta,
  type ErrorStateVariant,
} from './stateIllustrations';

export interface ConnectionErrorStateProps {
  onRetry?: () => void;
  title?: string;
  message?: string;
  resourceLabel?: string;
  retryLabel?: string;
  error?: unknown;
  statusCode?: number;
  variant?: ErrorStateVariant;
  size?: 'sm' | 'md' | 'full';
  action?: React.ReactNode;
  className?: string;
}

const SIZE_STYLES = {
  sm: {
    container:
      'min-h-[200px] sm:min-h-[230px] min-[1680px]:min-h-[280px] py-6 sm:py-8 min-[1680px]:py-10 px-4',
    image:
      'w-[76px] h-[76px] sm:w-[88px] sm:h-[88px] min-[1680px]:w-[108px] min-[1680px]:h-[108px] mb-3 min-[1680px]:mb-4',
    title:
      'text-[14px] sm:text-[15px] min-[1680px]:text-[16px] font-semibold text-[#011010] leading-snug',
    message:
      'text-[12px] sm:text-[12.5px] min-[1680px]:text-[13.5px] font-normal text-[#64748B] leading-relaxed mt-1 max-w-[320px] min-[1680px]:max-w-[380px]',
    buttonWrap: 'mt-3.5 min-[1680px]:mt-4',
  },
  md: {
    container:
      'flex-1 min-h-[260px] sm:min-h-[300px] min-[1680px]:min-h-[380px] py-8 sm:py-10 min-[1680px]:py-14 px-4',
    image:
      'w-[92px] h-[92px] sm:w-[104px] sm:h-[104px] min-[1680px]:w-[132px] min-[1680px]:h-[132px] mb-3.5 min-[1680px]:mb-5',
    title:
      'text-[15px] sm:text-[16px] min-[1680px]:text-[18px] font-semibold text-[#011010] leading-snug',
    message:
      'text-[12.5px] sm:text-[13px] min-[1680px]:text-[14px] font-normal text-[#64748B] leading-relaxed mt-1.5 max-w-[340px] sm:max-w-[400px] min-[1680px]:max-w-[460px]',
    buttonWrap: 'mt-4 min-[1680px]:mt-5',
  },
  full: {
    container: 'min-h-[65vh] py-10 sm:py-14 px-4',
    image:
      'w-[112px] h-[112px] sm:w-[128px] sm:h-[128px] min-[1680px]:w-[156px] min-[1680px]:h-[156px] mb-4 min-[1680px]:mb-6',
    title:
      'text-[17px] sm:text-[18px] min-[1680px]:text-[20px] font-semibold text-[#011010] leading-snug',
    message:
      'text-[13px] sm:text-[13.5px] min-[1680px]:text-[15px] font-normal text-[#64748B] leading-relaxed mt-1.5 max-w-[380px] sm:max-w-[440px] min-[1680px]:max-w-[480px]',
    buttonWrap: 'mt-5 min-[1680px]:mt-6',
  },
} as const;

export function ConnectionErrorState({
  onRetry,
  title,
  message,
  resourceLabel,
  retryLabel = 'Tải lại trang',
  error,
  statusCode,
  variant,
  size = 'md',
  action,
  className,
}: ConnectionErrorStateProps) {
  const meta = resolveErrorStateMeta({ error, statusCode, variant, resourceLabel });
  const styles = SIZE_STYLES[size];

  const resolvedTitle = title ?? meta.defaultTitle;
  const resolvedMessage = message ?? meta.defaultMessage;

  return (
    <div
      className={cn(
        'w-full flex flex-col items-center justify-center text-center',
        styles.container,
        className,
      )}
    >
      <img
        src={meta.illustrationSrc}
        alt={resolvedTitle}
        className={cn('object-contain select-none', styles.image)}
      />

      <h3 className={cn('font-heading tracking-[-0.015em]', styles.title)}>
        {resolvedTitle}
      </h3>

      {resolvedMessage && (
        <p className={cn('font-sans', styles.message)}>{resolvedMessage}</p>
      )}

      {(action || onRetry) && (
        <div className={cn('flex items-center justify-center gap-2.5', styles.buttonWrap)}>
          {action}
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="h-[36px] min-[1680px]:h-[40px] px-4 min-[1680px]:px-5 bg-[#064343] hover:bg-[#053737] text-white text-[13px] min-[1680px]:text-[14px] font-normal rounded-[8px] transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <RotateCw className="w-3.5 h-3.5 min-[1680px]:w-4 min-[1680px]:h-4 shrink-0" />
              <span>{retryLabel}</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}

export default ConnectionErrorState;
