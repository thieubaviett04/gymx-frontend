'use client';

import React, { useState, useEffect } from 'react';
import { Search, Plus, X } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui';
import { cn } from '@/lib/utils';
import { MEMBER_STATUS_LABELS, type MemberStatus } from '@/types/member';

interface MemberToolbarProps {
  searchValue: string;
  onSearchChange: (value: string) => void;
  selectedStatus: string;
  onStatusChange: (status: string) => void;
  onAddNew: () => void;
}

const STATUS_OPTIONS: { value: MemberStatus | 'ALL'; label: string }[] = [
  { value: 'ALL', label: 'Tất cả trạng thái' },
  { value: 'ACTIVE', label: MEMBER_STATUS_LABELS.ACTIVE },
  { value: 'INACTIVE', label: MEMBER_STATUS_LABELS.INACTIVE },
  { value: 'SUSPENDED', label: MEMBER_STATUS_LABELS.SUSPENDED },
  { value: 'PENDING', label: MEMBER_STATUS_LABELS.PENDING },
];

export function MemberToolbar({
  searchValue,
  onSearchChange,
  selectedStatus,
  onStatusChange,
  onAddNew,
}: MemberToolbarProps) {
  const [localSearch, setLocalSearch] = useState(searchValue);
  const [isFocused, setIsFocused] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (localSearch !== searchValue) {
        onSearchChange(localSearch);
      }
    }, 350);
    return () => clearTimeout(timer);
  }, [localSearch, onSearchChange, searchValue]);

  useEffect(() => {
    setLocalSearch(searchValue);
  }, [searchValue]);

  const hasFilter = !!selectedStatus || !!localSearch;

  const handleResetFilter = () => {
    setLocalSearch('');
    onSearchChange('');
    onStatusChange('');
  };

  return (
    <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-3.5 mb-5">
      <div className="flex flex-wrap items-center gap-3 flex-1">
        <div className="relative w-full sm:w-[380px] lg:w-[420px] h-[48px]">
          <Search
            className={cn(
              'absolute left-[14px] top-1/2 -translate-y-1/2 w-5 h-5 transition-colors pointer-events-none stroke-[2.2]',
              isFocused || localSearch ? 'text-[#064343]' : 'text-[#9EA5C0]'
            )}
          />
          <input
            type="text"
            value={localSearch}
            onFocus={() => setIsFocused(true)}
            onBlur={() => setIsFocused(false)}
            onChange={(e) => setLocalSearch(e.target.value)}
            placeholder="Tìm theo tên, SĐT, mã hội viên..."
            className={cn(
              'w-full h-[48px] pl-[44px] pr-9 rounded-[8px] bg-white text-[14px] text-[#0A0A0A] placeholder-[#9EA5C0] transition-all outline-none',
              isFocused || localSearch
                ? 'border-2 border-[#064343] ring-4 ring-[#064343]/20 shadow-md font-medium'
                : 'border border-[#E2E8F0] hover:border-[#CBD5E1] shadow-2xs'
            )}
          />
          {localSearch && (
            <button
              type="button"
              onClick={() => { setLocalSearch(''); onSearchChange(''); }}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[#9EA5C0] hover:text-[#525252] transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <Select
          value={selectedStatus || 'ALL'}
          onValueChange={(v) => onStatusChange(v === 'ALL' ? '' : v)}
        >
          <SelectTrigger className="h-[48px] w-full sm:w-[200px] rounded-[8px] border-[#E2E8F0] text-[14px] bg-white shadow-2xs">
            <SelectValue placeholder="Trạng thái" />
          </SelectTrigger>
          <SelectContent>
            {STATUS_OPTIONS.map((opt) => (
              <SelectItem key={opt.value} value={opt.value}>
                {opt.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {hasFilter && (
          <button
            type="button"
            onClick={handleResetFilter}
            className="h-[48px] w-full sm:w-auto px-4 rounded-[8px] border border-[#E2E8F0] bg-white text-[14px] text-[#525252] hover:bg-slate-50 transition-colors inline-flex items-center justify-center gap-2"
          >
            <X className="w-4 h-4" />
            Xóa bộ lọc
          </button>
        )}
      </div>

      <button
        type="button"
        onClick={onAddNew}
        className="w-full sm:w-auto h-[48px] px-5 bg-[#064343] hover:bg-[#053737] text-white text-[14px] font-normal rounded-[10px] shadow-[0px_6px_30px_0px_rgba(175,190,211,0.15)] transition-all cursor-pointer inline-flex items-center justify-center gap-2 active:scale-[0.98] whitespace-nowrap"
      >
        <Plus className="w-5 h-5" />
        <span>Thêm hội viên</span>
      </button>
    </div>
  );
}

export default MemberToolbar;
