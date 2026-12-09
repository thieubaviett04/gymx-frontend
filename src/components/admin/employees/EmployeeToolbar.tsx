"use client";

import React, { useState, useEffect } from "react";
import { Search, Plus, X } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui";
import { TrashBinIcon } from "@/components/ui/icons";
import { cn } from "@/lib/utils";
import { EMPLOYEE_POSITIONS, EMPLOYEE_STATUSES } from "@/types/employee";

interface EmployeeToolbarProps {
  searchValue: string;
  onSearchChange: (value: string) => void;
  selectedPosition: string;
  onPositionChange: (position: string) => void;
  selectedStatus: string;
  onStatusChange: (status: string) => void;
  onAddNew: () => void;
}

export function EmployeeToolbar({
  searchValue,
  onSearchChange,
  selectedPosition,
  onPositionChange,
  selectedStatus,
  onStatusChange,
  onAddNew,
}: EmployeeToolbarProps) {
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

  const hasFilter = !!selectedPosition || !!selectedStatus || !!localSearch;

  const handleResetFilter = () => {
    setLocalSearch("");
    onSearchChange("");
    onPositionChange("");
    onStatusChange("");
  };

  return (
    <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-3 min-[1680px]:gap-3.5 mb-3.5 min-[1680px]:mb-5">
      <div className="flex flex-wrap items-center gap-2.5 min-[1680px]:gap-3 flex-1">
        <div className="relative w-full sm:w-[320px] min-[1680px]:w-[420px] h-[40px] min-[1680px]:h-[48px]">
          <Search
            className={cn(
              "absolute left-[14px] top-1/2 -translate-y-1/2 w-5 h-5 transition-colors pointer-events-none stroke-[2.2]",
              isFocused || localSearch ? "text-[#064343]" : "text-[#9EA5C0]"
            )}
          />
          <input
            type="text"
            value={localSearch}
            onFocus={() => setIsFocused(true)}
            onBlur={() => setIsFocused(false)}
            onChange={(e) => setLocalSearch(e.target.value)}
            placeholder="Tìm theo tên, SĐT, mã NV..."
            className={cn(
              "w-full h-[40px] min-[1680px]:h-[48px] pl-[40px] min-[1680px]:pl-[44px] pr-9 rounded-[8px] bg-white text-[13px] min-[1680px]:text-[14px] text-[#0A0A0A] placeholder-[#9EA5C0] transition-all outline-none",
              isFocused || localSearch
                ? "border-2 border-[#064343] ring-4 ring-[#064343]/20 shadow-md font-medium"
                : "border border-[#E2E8F0] hover:border-[#CBD5E1] shadow-2xs"
            )}
          />
          {localSearch && (
            <button
              type="button"
              onClick={() => {
                setLocalSearch('');
                onSearchChange('');
              }}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[#9EA5C0] hover:text-[#064343] p-0.5 cursor-pointer transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="w-full sm:w-[215px]">
          <Select
            value={selectedPosition || "ALL"}
            onValueChange={(val) => onPositionChange(val === "ALL" ? "" : val)}
          >
            <SelectTrigger className="w-full h-[40px] min-[1680px]:h-[48px] px-3 min-[1680px]:px-3.5 rounded-[8px] border-[#E2E8F0] text-[13px] min-[1680px]:text-[14px] text-[#2F3D50]">
              <SelectValue placeholder="Tất cả vai trò" />
            </SelectTrigger>
            <SelectContent className="min-w-[245px]">
              <SelectItem value="ALL">Tất cả vai trò</SelectItem>
              {EMPLOYEE_POSITIONS.map((pos) => (
                <SelectItem key={pos.value} value={pos.value}>
                  {pos.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="w-full sm:w-[195px]">
          <Select
            value={selectedStatus || "ALL"}
            onValueChange={(val) => onStatusChange(val === "ALL" ? "" : val)}
          >
            <SelectTrigger className="w-full h-[40px] min-[1680px]:h-[48px] px-3 min-[1680px]:px-3.5 rounded-[8px] border-[#E2E8F0] text-[13px] min-[1680px]:text-[14px] text-[#2F3D50]">
              <SelectValue placeholder="Tất cả trạng thái" />
            </SelectTrigger>
            <SelectContent className="min-w-[195px]">
              <SelectItem value="ALL">Tất cả trạng thái</SelectItem>
              {EMPLOYEE_STATUSES.map((st) => (
                <SelectItem key={st.value} value={st.value}>
                  {st.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {hasFilter && (
          <button
            type="button"
            onClick={handleResetFilter}
            className="h-[40px] min-[1680px]:h-[48px] px-4 min-[1680px]:px-5 min-w-[118px] min-[1680px]:min-w-[130px] bg-white border border-[#E2E8F0] active:scale-[0.98] text-[13px] min-[1680px]:text-[14px] font-normal leading-[20px] text-[#EE464C] rounded-[8px] shadow-2xs transition-transform flex items-center justify-center gap-2 cursor-pointer shrink-0"
            title="Xóa bộ lọc"
          >
            <TrashBinIcon className="w-4 h-4 min-[1680px]:w-5 min-[1680px]:h-5" color="#EE464C" />
            <span>Xóa bộ lọc</span>
          </button>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-3 shrink-0 self-end lg:self-auto">
        <button
          type="button"
          onClick={onAddNew}
          className="h-[40px] min-[1680px]:h-[48px] px-4 min-[1680px]:px-6 min-w-[148px] min-[1680px]:min-w-[165px] bg-[#064343] text-white font-normal text-[13px] min-[1680px]:text-[14px] leading-[20px] tracking-[0.01em] rounded-[10px] inline-flex flex-row items-center justify-center gap-2 whitespace-nowrap cursor-pointer shrink-0 active:scale-[0.98]"
        >
          <Plus className="w-4 h-4 min-[1680px]:w-5 min-[1680px]:h-5 text-white stroke-[2]" />
          <span>Thêm nhân viên</span>
        </button>
      </div>
    </div>
  );
}

export default EmployeeToolbar;
