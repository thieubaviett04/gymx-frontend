'use client';

import React from 'react';
import { cn } from '@/lib/utils';

interface FormReadOnlyFieldProps {
  label: string;
  labelRight?: React.ReactNode;
  value?: React.ReactNode;
  placeholder?: string;
  suffix?: string;
  highlight?: boolean;
  className?: string;
  valueClassName?: string;
}

export function FormReadOnlyField({
  label,
  labelRight,
  value,
  placeholder = 'Chưa chọn',
  suffix,
  highlight = false,
  className,
  valueClassName,
}: FormReadOnlyFieldProps) {
  const hasValue = value !== undefined && value !== null && value !== '';
  const displayValue = hasValue ? value : placeholder;

  return (
    <div className={cn('flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0', className)}>
      <div className="flex items-center justify-between gap-2 min-w-0">
        <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939] shrink-0">{label}</label>
        {labelRight}
      </div>
      <div
        className={cn(
          'h-[38px] min-[1680px]:h-[42px] px-3 min-[1680px]:px-3.5 rounded-[8px] border bg-slate-50 border-slate-200 flex items-center justify-between gap-2 text-[13px] min-[1680px]:text-[14px] font-normal',
          highlight ? 'text-[#064343] font-semibold' : hasValue ? 'text-[#202939]' : 'text-slate-400',
          valueClassName
        )}
      >
        <span className="truncate" title={typeof displayValue === 'string' ? displayValue : undefined}>{displayValue}</span>
        {suffix && (
          <div className="flex items-center gap-2 min-[1680px]:gap-2.5 shrink-0">
            <div className="w-[1px] h-4 bg-[#CDD5DF]" />
            <span className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#064343]">{suffix}</span>
          </div>
        )}
      </div>
    </div>
  );
}

export default FormReadOnlyField;
