'use client';

import React from 'react';
import { Search } from 'lucide-react';
import {
  Input,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui';
import { cn } from '@/lib/utils';

export interface ScheduleStats {
  pending: number;
  approved: number;
  rejected: number;
}

interface ScheduleToolbarProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  statusFilter: string;
  onStatusFilterChange: (value: string) => void;
  positionFilter: string;
  onPositionFilterChange: (value: string) => void;
  stats: ScheduleStats;
}

const ROLE_TABS = [
  { key: 'ALL', label: 'Tất cả nhân sự' },
  { key: 'TRAINER', label: 'PT (Huấn luyện viên)' },
  { key: 'RECEPTIONIST', label: 'Lễ tân' },
  { key: 'STAFF', label: 'Nhân viên' },
];

export function ScheduleToolbar({
  searchQuery,
  onSearchChange,
  statusFilter,
  onStatusFilterChange,
  positionFilter,
  onPositionFilterChange,
  stats,
}: ScheduleToolbarProps) {
  return (
    <div className="px-4 sm:px-6 py-3.5 bg-white border-b border-[#E2E8F0] space-y-2.5">
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
        {/* Quick Role Filter Pills for PT vs Lễ tân */}
        <div className="flex flex-wrap items-center gap-1.5">
          {ROLE_TABS.map((role) => {
            const active = positionFilter === role.key;
            return (
              <button
                key={role.key}
                type="button"
                onClick={() => onPositionFilterChange(role.key)}
                className={cn(
                  'h-[36px] px-3 rounded-[8px] text-[12.5px] transition-colors cursor-pointer whitespace-nowrap',
                  active
                    ? 'bg-[#064343] text-white font-normal shadow-2xs'
                    : 'bg-slate-50 text-[#475569] border border-slate-200 hover:bg-slate-100 font-medium'
                )}
              >
                {role.label}
              </button>
            );
          })}
        </div>

        {/* Search + Status + Legend */}
        <div className="flex flex-wrap items-center gap-2.5 xl:justify-end">
          <div className="relative w-full sm:w-[220px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <Input
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Tìm tên, mã NV..."
              className="h-[36px] pl-9 pr-3 text-[13px] bg-slate-50 border-slate-200 focus:bg-white focus:border-[#064343] rounded-[8px]"
            />
          </div>

          <div className="w-full sm:w-[165px]">
            <Select value={statusFilter} onValueChange={onStatusFilterChange}>
              <SelectTrigger className="h-[36px] bg-slate-50 border-slate-200 focus:border-[#064343] rounded-[8px] text-[13px]">
                <SelectValue placeholder="Trạng thái" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Tất cả trạng thái</SelectItem>
                <SelectItem value="REGISTERED">Chờ duyệt</SelectItem>
                <SelectItem value="APPROVED">Đã duyệt</SelectItem>
                <SelectItem value="REJECTED">Từ chối</SelectItem>
                <SelectItem value="COMPLETED">Hoàn thành</SelectItem>
                <SelectItem value="ABSENT">Vắng mặt</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="hidden min-[1680px]:flex items-center gap-3.5 pl-2 text-[12px] text-[#525252]">
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#D97706]" />
              Chờ duyệt ({stats.pending})
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#064343]" />
              Đã duyệt ({stats.approved})
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#DC2626]" />
              Từ chối ({stats.rejected})
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
