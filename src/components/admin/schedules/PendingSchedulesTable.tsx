'use client';

import React, { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Search, X } from 'lucide-react';
import workScheduleService from '@/lib/api/modules/workScheduleService';
import { formatDate, formatDateTime } from '@/lib/utils/formatters';
import {
  formatEmployeePosition,
  SCHEDULE_STATUS_LABELS,
  type PagedWeeklyScheduleRegistrationsResponse,
  type ScheduleStatus,
  type WeeklyScheduleRegistrationListItem,
} from '@/types/schedule';
import {
  Badge,
  DataTable,
  EyeViewIcon,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  TrashBinIcon,
  type ColumnDef,
} from '@/components/ui';
import { ViolationPagination } from '@/components/admin/violations/ViolationPagination';
import { TicketEmptyState } from '@/components/admin/member-packages/shared/TicketEmptyState';

export interface PendingFilterContext {
  employeeId?: string;
  employeeName: string;
  employeeCode?: string;
  workDate?: string;
  preferStatus?: ScheduleStatus | 'ALL';
  triggerKey: number;
}

interface PendingSchedulesTableProps {
  filterContext?: PendingFilterContext | null;
  onClearFilterContext?: () => void;
  onSelectItem: (item: WeeklyScheduleRegistrationListItem) => void;
}

const STATUS_FILTER_OPTIONS: { value: ScheduleStatus | 'ALL'; label: string }[] = [
  { value: 'ALL', label: 'Tất cả trạng thái' },
  { value: 'REGISTERED', label: 'Chờ duyệt' },
  { value: 'APPROVED', label: 'Đã duyệt' },
  { value: 'REJECTED', label: 'Từ chối' },
  { value: 'CANCELLED', label: 'Đã hủy' },
];

const POSITION_FILTER_OPTIONS = [
  { value: 'ALL', label: 'Tất cả chức vụ' },
  { value: 'TRAINER', label: 'PT (Huấn luyện viên)' },
  { value: 'RECEPTIONIST', label: 'Lễ tân' },
];

export function PendingSchedulesTable({
  filterContext = null,
  onClearFilterContext,
  onSelectItem,
}: PendingSchedulesTableProps) {
  const [localSearch, setLocalSearch] = useState(
    () => filterContext?.employeeCode || filterContext?.employeeName || ''
  );
  const [search, setSearch] = useState(
    () => filterContext?.employeeCode || filterContext?.employeeName || ''
  );
  const [status, setStatus] = useState<string>(
    () => filterContext?.preferStatus ?? 'ALL'
  );
  const [position, setPosition] = useState<string>('ALL');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  useEffect(() => {
    if (!filterContext) return;
    const kw = filterContext.employeeCode || filterContext.employeeName || '';
    setLocalSearch(kw);
    setSearch(kw);
    setStatus(filterContext.preferStatus ?? 'ALL');
    setPosition('ALL');
    setPage(1);
  }, [filterContext?.triggerKey]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(localSearch);
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [localSearch]);

  const queryParams = {
    search: search.trim() || undefined,
    status: status !== 'ALL' ? status : undefined,
    position: position !== 'ALL' ? position : undefined,
    page,
    pageSize,
  };

  const { data, isLoading } = useQuery({
    queryKey: ['admin-schedules-registrations', 'weekly', queryParams],
    queryFn: async () => {
      const res = await workScheduleService.weeklyRegistrations(queryParams);
      return res.data;
    },
  });

  const paged = data as PagedWeeklyScheduleRegistrationsResponse | undefined;
  const items = paged?.items ?? [];
  const totalCount = paged?.totalCount ?? 0;
  const totalPages = Math.ceil(totalCount / pageSize) || 1;

  const hasActiveFilter = Boolean(
    localSearch.trim() || status !== 'ALL' || position !== 'ALL'
  );

  const handleResetFilters = () => {
    setLocalSearch('');
    setSearch('');
    setStatus('ALL');
    setPosition('ALL');
    setPage(1);
    onClearFilterContext?.();
  };

  const getStatusBadge = (item: WeeklyScheduleRegistrationListItem) => {
    switch (item.status) {
      case 'REGISTERED':
        return (
          <Badge
            variant="upcoming"
            className="text-[12px] min-[1680px]:text-[13px] font-normal px-2.5 min-[1680px]:px-3 py-0.5 min-[1680px]:py-1 rounded-[6px] whitespace-nowrap"
          >
            {item.approvedCount > 0 || item.rejectedCount > 0
              ? `Chờ duyệt (${item.pendingCount} ca)`
              : 'Chờ duyệt'}
          </Badge>
        );
      case 'APPROVED':
        return (
          <Badge
            variant="active"
            className="text-[12px] min-[1680px]:text-[13px] font-normal px-2.5 min-[1680px]:px-3 py-0.5 min-[1680px]:py-1 rounded-[6px] whitespace-nowrap"
          >
            Đã duyệt
          </Badge>
        );
      case 'COMPLETED':
        return (
          <Badge
            variant="processing"
            className="text-[12px] min-[1680px]:text-[13px] font-normal px-2.5 min-[1680px]:px-3 py-0.5 min-[1680px]:py-1 rounded-[6px] whitespace-nowrap"
          >
            Hoàn thành
          </Badge>
        );
      case 'REJECTED':
      case 'CANCELLED':
      case 'ABSENT':
        return (
          <Badge
            variant="destructive"
            className="text-[12px] min-[1680px]:text-[13px] font-normal px-2.5 min-[1680px]:px-3 py-0.5 min-[1680px]:py-1 rounded-[6px] whitespace-nowrap"
          >
            {SCHEDULE_STATUS_LABELS[item.status]}
          </Badge>
        );
      default:
        return (
          <Badge
            variant="secondary"
            className="text-[12px] min-[1680px]:text-[13px] font-normal px-2.5 min-[1680px]:px-3 py-0.5 min-[1680px]:py-1 rounded-[6px] whitespace-nowrap"
          >
            {SCHEDULE_STATUS_LABELS[item.status] || item.status}
          </Badge>
        );
    }
  };

  const columns: ColumnDef<WeeklyScheduleRegistrationListItem>[] = [
    {
      key: 'stt',
      header: 'STT',
      width: 'w-[5%]',
      render: (_: unknown, idx: number) => (
        <span className="text-[12.5px] min-[1680px]:text-[13px] font-normal text-[#202939]">
          {(page - 1) * pageSize + idx + 1}
        </span>
      ),
    },
    {
      key: 'employeeCode',
      header: 'Mã NV',
      width: 'w-[10%]',
      pr: 'pr-3',
      render: (item) => (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onSelectItem(item);
          }}
          className="text-[12.5px] min-[1680px]:text-[13.5px] font-normal text-[#064343] hover:underline cursor-pointer truncate block w-full text-left"
          title={item.employeeCode || ''}
        >
          {item.employeeCode || '—'}
        </button>
      ),
    },
    {
      key: 'employeeName',
      header: 'Nhân viên',
      width: 'w-[18%]',
      truncate: true,
      pr: 'pr-3',
      render: (item) => (
        <div className="flex items-center gap-[8px] min-[1680px]:gap-[10px] min-w-0">
          <div className="relative w-[26px] h-[26px] min-[1680px]:w-[28px] min-[1680px]:h-[28px] rounded-full overflow-hidden bg-slate-200 shrink-0 flex items-center justify-center">
            <span className="font-semibold text-xs text-[#064343]">
              {item.employeeName?.trim()?.charAt(0)?.toUpperCase() || 'N'}
            </span>
          </div>
          <button
            type="button"
            onClick={() => onSelectItem(item)}
            className="text-left font-normal text-[#202939] hover:underline cursor-pointer truncate block w-full text-[12.5px] min-[1680px]:text-[13.5px]"
            title={item.employeeName}
          >
            {item.employeeName}
          </button>
        </div>
      ),
    },
    {
      key: 'position',
      header: 'Chức vụ',
      width: 'w-[12%]',
      pr: 'pr-3',
      render: (item) => (
        <span className="text-[12.5px] min-[1680px]:text-[13.5px] font-normal text-[#202939] truncate block w-full">
          {(item.position || '').toUpperCase() === 'TRAINER'
            ? 'PT (HLV)'
            : formatEmployeePosition(item.position)}
        </span>
      ),
    },
    {
      key: 'weekRange',
      header: 'Tuần đăng ký',
      width: 'w-[17%]',
      pr: 'pr-3',
      render: (item) => (
        <span className="text-[12.5px] min-[1680px]:text-[13.5px] font-normal text-[#202939] truncate block w-full">
          {formatDate(item.weekStart)} – {formatDate(item.weekEnd)}
        </span>
      ),
    },
    {
      key: 'totalShifts',
      header: 'Tổng số ca',
      width: 'w-[10%]',
      pr: 'pr-3',
      render: (item) => (
        <span className="text-[12.5px] min-[1680px]:text-[13.5px] font-normal text-[#202939] truncate block w-full">
          {item.totalShifts} ca
        </span>
      ),
    },
    {
      key: 'submittedAt',
      header: 'Thời gian gửi',
      width: 'w-[12%]',
      pr: 'pr-3',
      render: (item) => (
        <span className="text-[12.5px] min-[1680px]:text-[13.5px] font-normal text-[#202939] truncate block w-full">
          {item.submittedAt ? formatDateTime(item.submittedAt) : '—'}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Trạng thái',
      width: 'w-[10%]',
      className: 'whitespace-nowrap',
      render: (item) => getStatusBadge(item),
    },
    {
      key: 'actions',
      header: 'Thao tác',
      width: 'w-[6%]',
      headerClassName: 'text-center',
      render: (item) => (
        <div
          className="flex items-center justify-center"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            onClick={() => onSelectItem(item)}
            title="Xem chi tiết đơn đăng ký tuần"
            className="w-[30px] h-[30px] rounded-[6px] flex items-center justify-center hover:bg-[#FFB800]/15 transition-colors cursor-pointer"
            aria-label="Xem chi tiết"
          >
            <EyeViewIcon className="w-[18px] h-[18px]" color="#FFB800" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="bg-white rounded-[8px] border border-[#E2E8F0] px-4 sm:px-5 min-[1680px]:px-6 pt-4 min-[1680px]:pt-6 pb-4 min-[1680px]:pb-6 shadow-xs min-[1680px]:min-h-[58vh] flex flex-col space-y-4 min-[1680px]:space-y-6 relative overflow-hidden">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 min-[1680px]:gap-4 pb-0.5 min-[1680px]:pb-1">
        <div>
          <div className="relative flex items-center min-h-[24px] min-[1680px]:min-h-[28px]">
            <span className="absolute -left-4 sm:-left-5 min-[1680px]:-left-6 top-1/2 -translate-y-1/2 w-[4px] h-5 min-[1680px]:h-6 bg-[#064343] rounded-none pointer-events-none" />
            <h2 className="text-[17px] min-[1680px]:text-[20px] font-bold text-[#011010] leading-none tracking-[-0.025em]">
              Danh sách đơn đăng ký tuần
            </h2>
          </div>
          <p className="text-[12.5px] min-[1680px]:text-[13px] text-[#64748B] mt-1 min-[1680px]:mt-1.5 font-normal">
            Mỗi nhân viên gửi lịch đăng ký theo tuần — bấm xem chi tiết để duyệt hoặc từ chối từng ngày
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-2.5 min-[1680px]:gap-3 w-full lg:w-auto flex-wrap">
          <div className="relative w-full sm:w-[215px] min-[1680px]:w-[260px] h-[40px] min-[1680px]:h-[48px] px-3 min-[1680px]:px-3.5 bg-slate-50 border border-slate-200 rounded-[8px] flex items-center transition-all focus-within:bg-white focus-within:border-[#064343] focus-within:ring-1 focus-within:ring-[#064343] shrink-0">
            <Search className="w-4 h-4 min-[1680px]:w-5 min-[1680px]:h-5 text-[#697586] mr-2 min-[1680px]:mr-2.5 shrink-0 pointer-events-none stroke-[2.2]" />
            <input
              type="text"
              value={localSearch}
              onChange={(e) => setLocalSearch(e.target.value)}
              placeholder="Tìm nhân viên, mã NV..."
              className="w-full h-full bg-transparent text-[13px] min-[1680px]:text-[14px] text-[#202939] placeholder:text-[#697586] focus:outline-none"
            />
            {localSearch && (
              <button
                type="button"
                onClick={() => {
                  setLocalSearch('');
                  setSearch('');
                }}
                className="p-1 hover:bg-slate-200 rounded-full text-slate-500 cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <Select
            value={position}
            onValueChange={(val) => {
              setPosition(val);
              setPage(1);
            }}
          >
            <SelectTrigger className="w-full sm:w-[160px] min-[1680px]:w-[180px] h-[40px] min-[1680px]:h-[48px] px-3 min-[1680px]:px-3.5 bg-slate-50 border border-slate-200 rounded-[8px] text-[13px] min-[1680px]:text-[14px] text-[#202939]">
              <SelectValue placeholder="Chức vụ" />
            </SelectTrigger>
            <SelectContent>
              {POSITION_FILTER_OPTIONS.map((opt) => (
                <SelectItem key={opt.value} value={opt.value}>
                  {opt.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select
            value={status}
            onValueChange={(val) => {
              setStatus(val);
              setPage(1);
            }}
          >
            <SelectTrigger className="w-full sm:w-[155px] min-[1680px]:w-[170px] h-[40px] min-[1680px]:h-[48px] px-3 min-[1680px]:px-3.5 bg-slate-50 border border-slate-200 rounded-[8px] text-[13px] min-[1680px]:text-[14px] text-[#202939]">
              <SelectValue placeholder="Trạng thái" />
            </SelectTrigger>
            <SelectContent>
              {STATUS_FILTER_OPTIONS.map((opt) => (
                <SelectItem key={opt.value} value={opt.value}>
                  {opt.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {hasActiveFilter && (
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
      </div>

      {filterContext && (
        <div className="rounded-[8px] border border-[#064343]/20 bg-[#F0FDF9] px-3.5 min-[1680px]:px-4 py-2.5 min-[1680px]:py-3 flex flex-wrap items-center justify-between gap-2.5 min-[1680px]:gap-3">
          <div className="text-[12.5px] min-[1680px]:text-[13px] text-[#011010]">
            Đang lọc đơn đăng ký tuần của{' '}
            <strong className="text-[#064343]">{filterContext.employeeName}</strong>
            {filterContext.workDate && (
              <>
                {' '}
                · Tuần chứa ngày{' '}
                <strong className="text-[#064343]">{formatDate(filterContext.workDate)}</strong>
              </>
            )}
          </div>
          <button
            type="button"
            onClick={handleResetFilters}
            className="h-[30px] min-[1680px]:h-[34px] px-3 rounded-[7px] bg-white border border-[#CBD5E1] hover:bg-slate-50 text-[#334155] text-[12px] min-[1680px]:text-[12.5px] font-medium cursor-pointer transition-colors"
          >
            Xem tất cả đơn
          </button>
        </div>
      )}

      <div className="w-full flex-1 flex flex-col">
        {!isLoading && items.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center gap-4">
            <TicketEmptyState
              title={
                filterContext
                  ? `${filterContext.employeeName} chưa có đơn đăng ký tuần phù hợp`
                  : status === 'REGISTERED'
                  ? 'Không có đơn đăng ký tuần nào đang chờ duyệt'
                  : 'Chưa có đơn đăng ký lịch tuần nào'
              }
              subtitle="Mỗi nhân viên gửi lịch đăng ký tuần sẽ hiển thị gọn 1 dòng tại đây."
            />
          </div>
        ) : (
          <div className="max-h-[66vh] min-[1680px]:max-h-[calc(100vh-360px)] overflow-auto scroll-smooth [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar]:h-1.5 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-transparent [&:hover::-webkit-scrollbar-thumb]:bg-slate-300/90 [&::-webkit-scrollbar-track]:bg-transparent">
            <DataTable
              data={items}
              columns={columns}
              isLoading={isLoading}
              keyExtractor={(item) => `${item.employeeId}-${item.weekStart}`}
              onRowClick={(item) => onSelectItem(item)}
              onClearFilter={handleResetFilters}
              rowHeightClass="h-[37px] min-[1680px]:h-[43px]"
              tableClassName="w-full min-w-[760px] lg:min-w-full"
            />
          </div>
        )}
      </div>

      <div className="mt-auto pt-2">
        <ViolationPagination
          pageIndex={page}
          pageSize={pageSize}
          totalCount={totalCount}
          totalPages={totalPages}
          hasPreviousPage={page > 1}
          hasNextPage={page < totalPages}
          onPageChange={(p) => setPage(p)}
          onPageSizeChange={(sz) => {
            setPageSize(sz);
            setPage(1);
          }}
        />
      </div>
    </div>
  );
}

export default PendingSchedulesTable;
