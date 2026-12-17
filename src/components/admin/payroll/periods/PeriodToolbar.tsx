'use client';

import React from 'react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui';
import type { PayrollPeriodStatus } from '@/types/payroll';

interface PeriodToolbarProps {
  year: number;
  onYearChange: (year: number) => void;
  status: PayrollPeriodStatus | 'ALL';
  onStatusChange: (status: PayrollPeriodStatus | 'ALL') => void;
}

export function PeriodToolbar({
  year,
  onYearChange,
  status,
  onStatusChange,
}: PeriodToolbarProps) {
  const currentYear = new Date().getFullYear();
  const yearOptions = [currentYear - 1, currentYear, currentYear + 1];

  return (
    <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center justify-end gap-2.5 min-[1680px]:gap-3 w-full xl:w-auto">
      <div className="w-full sm:w-[130px] shrink-0">
        <Select
          clearValue={String(currentYear)}
          value={String(year)}
          onValueChange={(val) => onYearChange(Number(val))}
        >
          <SelectTrigger className="h-[40px] min-[1680px]:h-[48px] w-full rounded-[8px] bg-slate-50 px-3 min-[1680px]:px-3.5 text-[13px] min-[1680px]:text-[14px] text-[#202939] border-slate-200 shadow-none focus:bg-white focus:border-[#064343] focus:ring-1 focus:ring-[#064343] cursor-pointer">
            <SelectValue placeholder="Chọn năm" />
          </SelectTrigger>
          <SelectContent className="bg-white border-[#E2E8F0] shadow-lg rounded-lg min-w-[130px]">
            {yearOptions.map((y) => (
              <SelectItem key={y} value={String(y)} className="text-[14px] py-2 cursor-pointer">
                Năm {y}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="w-full sm:w-[170px] shrink-0">
        <Select
          value={status}
          onValueChange={(val) => onStatusChange(val as PayrollPeriodStatus | 'ALL')}
        >
          <SelectTrigger className="h-[40px] min-[1680px]:h-[48px] w-full rounded-[8px] bg-slate-50 px-3 min-[1680px]:px-3.5 text-[13px] min-[1680px]:text-[14px] text-[#202939] border-slate-200 shadow-none focus:bg-white focus:border-[#064343] focus:ring-1 focus:ring-[#064343] cursor-pointer">
            <SelectValue placeholder="Trạng thái" />
          </SelectTrigger>
          <SelectContent className="bg-white border-[#E2E8F0] shadow-lg rounded-lg min-w-[180px]">
            <SelectItem value="ALL" className="text-[14px] py-2 cursor-pointer">
              Tất cả trạng thái
            </SelectItem>
            <SelectItem value="CALCULATED" className="text-[14px] py-2 cursor-pointer">
              Đã tính
            </SelectItem>
            <SelectItem value="CONFIRMED" className="text-[14px] py-2 cursor-pointer">
              Đã khóa
            </SelectItem>
          </SelectContent>
        </Select>
      </div>
    </div>
  );
}

export default PeriodToolbar;

