'use client';

import React, { useState, useEffect } from 'react';
import { Search, X } from 'lucide-react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  TrashBinIcon,
} from '@/components/ui';
import type { TargetRole } from '@/types/payroll';
import { TARGET_ROLE_LABELS } from '@/types/payroll';

interface AttendanceToolbarProps {
  month: number;
  year: number;
  onMonthChange: (month: number) => void;
  onYearChange: (year: number) => void;
  search: string;
  onSearchChange: (search: string) => void;
  role: TargetRole | 'ALL';
  onRoleChange: (role: TargetRole | 'ALL') => void;
}

export function AttendanceToolbar({
  month,
  year,
  onMonthChange,
  onYearChange,
  search,
  onSearchChange,
  role,
  onRoleChange,
}: AttendanceToolbarProps) {
  const [localSearch, setLocalSearch] = useState(search);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (localSearch !== search) {
        onSearchChange(localSearch);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [localSearch, onSearchChange, search]);

  useEffect(() => {
    setLocalSearch(search);
  }, [search]);

  const hasFilter = Boolean(localSearch || role !== 'ALL');

  const handleResetFilters = () => {
    setLocalSearch('');
    onSearchChange('');
    onRoleChange('ALL');
  };

  const currentYear = new Date().getFullYear();
  const yearOptions = [currentYear - 1, currentYear, currentYear + 1];
  const monthOptions = Array.from({ length: 12 }, (_, i) => i + 1);

  return (
    <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center justify-end gap-2.5 min-[1680px]:gap-3 w-full xl:w-auto">
      <div className="relative w-full sm:w-[210px] min-[1680px]:w-[280px] h-[40px] min-[1680px]:h-[48px] px-3 min-[1680px]:px-3.5 bg-slate-50 border border-slate-200 rounded-[8px] flex items-center transition-all focus-within:bg-white focus-within:border-[#064343] focus-within:ring-1 focus-within:ring-[#064343] shrink-0">
        <Search className="w-4 h-4 min-[1680px]:w-5 min-[1680px]:h-5 text-[#697586] mr-2 min-[1680px]:mr-2.5 shrink-0 pointer-events-none stroke-[2.2]" />
        <input
          type="text"
          value={localSearch}
          onChange={(e) => setLocalSearch(e.target.value)}
          placeholder="Tìm theo tên hoặc mã NV..."
          className="w-full bg-transparent text-[13px] min-[1680px]:text-[14px] text-[#202939] placeholder:text-[#697586] outline-none"
        />
        {localSearch && (
          <button
            type="button"
            onClick={() => {
              setLocalSearch('');
              onSearchChange('');
            }}
            className="text-[#697586] hover:text-[#202939] p-0.5 cursor-pointer ml-1"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      <div className="w-full sm:w-[130px] shrink-0">
        <Select
          value={String(month)}
          onValueChange={(val) => onMonthChange(Number(val))}
        >
          <SelectTrigger className="h-[40px] min-[1680px]:h-[48px] w-full rounded-[8px] bg-slate-50 px-3 min-[1680px]:px-3.5 text-[13px] min-[1680px]:text-[14px] text-[#202939] border-slate-200 shadow-none focus:bg-white focus:border-[#064343] focus:ring-1 focus:ring-[#064343] cursor-pointer">
            <SelectValue placeholder="Chọn tháng" />
          </SelectTrigger>
          <SelectContent className="bg-white border-[#E2E8F0] shadow-lg rounded-lg min-w-[130px]">
            {monthOptions.map((m) => (
              <SelectItem key={m} value={String(m)} className="text-[14px] py-2 cursor-pointer">
                Tháng {m}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="w-full sm:w-[130px] shrink-0">
        <Select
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

      <div className="w-full sm:w-[160px] shrink-0">
        <Select
          value={role}
          onValueChange={(val) => onRoleChange(val as TargetRole | 'ALL')}
        >
          <SelectTrigger className="h-[40px] min-[1680px]:h-[48px] w-full rounded-[8px] bg-slate-50 px-3 min-[1680px]:px-3.5 text-[13px] min-[1680px]:text-[14px] text-[#202939] border-slate-200 shadow-none focus:bg-white focus:border-[#064343] focus:ring-1 focus:ring-[#064343] cursor-pointer">
            <SelectValue placeholder="Chọn" />
          </SelectTrigger>
          <SelectContent className="bg-white border-[#E2E8F0] shadow-lg rounded-lg min-w-[180px]">
            <SelectItem value="ALL" className="text-[14px] py-2 cursor-pointer">
              Tất cả chức vụ
            </SelectItem>
            <SelectItem value="TRAINER" className="text-[14px] py-2 cursor-pointer">
              {TARGET_ROLE_LABELS.TRAINER}
            </SelectItem>
            <SelectItem value="RECEPTIONIST" className="text-[14px] py-2 cursor-pointer">
              {TARGET_ROLE_LABELS.RECEPTIONIST}
            </SelectItem>
          </SelectContent>
        </Select>
      </div>

      {hasFilter && (
        <button
          type="button"
          onClick={handleResetFilters}
          className="h-[40px] min-[1680px]:h-[48px] px-4 min-[1680px]:px-5 min-w-[118px] min-[1680px]:min-w-[130px] bg-white border border-[#E2E8F0] active:scale-[0.98] text-[13px] min-[1680px]:text-[14px] font-normal leading-[20px] text-[#EE464C] rounded-[8px] shadow-2xs transition-transform flex items-center justify-center gap-2 cursor-pointer shrink-0"
          title="Xóa bộ lọc"
        >
          <TrashBinIcon className="w-4 h-4 min-[1680px]:w-5 min-[1680px]:h-5" color="#EE464C" />
          <span>Xóa bộ lọc</span>
        </button>
      )}
    </div>
  );
}

export default AttendanceToolbar;
