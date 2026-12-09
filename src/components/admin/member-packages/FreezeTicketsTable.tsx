'use client';

import React, { useEffect, useState } from 'react';
import { Link } from '@/i18n/routing';
import { useQuery } from '@tanstack/react-query';
import { PlayCircle, Search, X } from 'lucide-react';
import { adminMemberPackageService } from '@/lib/api/modules/adminMemberPackageService';
import { formatDate, formatVND } from '@/lib/utils/formatters';
import type { FreezeTicketSummaryDto } from '@/types/memberPackage';
import {
  Badge,
  DataTable,
  type ColumnDef,
  DatePicker,
  EyeViewIcon,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  TrashBinIcon,
} from '@/components/ui';
import { ViolationPagination } from '@/components/admin/violations/ViolationPagination';
import { TicketEmptyState } from './shared/TicketEmptyState';

interface FreezeTicketsTableProps {
  onSelectTicket: (ticket: FreezeTicketSummaryDto) => void;
  onReinstate?: (ticket: FreezeTicketSummaryDto) => void;
}

const STATUS_BADGE: Record<
  string,
  { label: string; variant: 'default' | 'success' | 'warning' | 'destructive' | 'teal' | 'processing' | 'planning' }
> = {
  ACTIVE: { label: 'Đang bảo lưu', variant: 'teal' },
  SCHEDULED: { label: 'Lên lịch', variant: 'processing' },
  EARLY_RESUMED: { label: 'Mở lại sớm', variant: 'planning' },
  RESUMED: { label: 'Đã mở lại', variant: 'success' },
  COMPLETED: { label: 'Đã hoàn thành', variant: 'success' },
  PENDING_PAYMENT: { label: 'Chờ thanh toán', variant: 'warning' },
  CANCELLED: { label: 'Đã hủy', variant: 'destructive' },
};

export function FreezeTicketsTable({ onSelectTicket, onReinstate }: FreezeTicketsTableProps) {
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [status, setStatus] = useState<string>('ALL');
  const [fromDate, setFromDate] = useState<string>('');
  const [toDate, setToDate] = useState<string>('');
  const [page, setPage] = useState(1);
  const pageSize = 10;

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const { data, isLoading } = useQuery({
    queryKey: ['admin-freeze-tickets', debouncedSearch, status, fromDate, toDate, page, pageSize],
    queryFn: async () => {
      const res = await adminMemberPackageService.getFreezeTickets({
        search: debouncedSearch || undefined,
        status: status !== 'ALL' ? status : undefined,
        fromDate: fromDate || undefined,
        toDate: toDate || undefined,
        page,
        pageSize,
      });
      return (res as any)?.data ?? res;
    },
  });

  const items = data?.items ?? [];
  const totalCount = data?.totalCount ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  const hasFilters = Boolean(searchInput || status !== 'ALL' || fromDate || toDate);

  const handleResetFilters = () => {
    setSearchInput('');
    setDebouncedSearch('');
    setStatus('ALL');
    setFromDate('');
    setToDate('');
    setPage(1);
  };

  const columns: ColumnDef<FreezeTicketSummaryDto>[] = [
    {
      key: 'stt',
      header: 'STT',
      width: 'w-[4%]',
      render: (_item, idx) => (
        <span className="text-[12.5px] min-[1680px]:text-[13.5px] font-normal text-[#202939] truncate block w-full">
          {(page - 1) * pageSize + idx + 1}
        </span>
      ),
    },
    {
      key: 'ticketCode',
      header: 'Mã phiếu',
      width: 'w-[11%]',
      pr: 'pr-3',
      render: (item) => (
        <span className="text-[12.5px] min-[1680px]:text-[13.5px] font-normal text-[#202939] truncate block w-full" title={item.ticketCode}>
          {item.ticketCode}
        </span>
      ),
    },
    {
      key: 'contractNumber',
      header: 'Mã HĐ',
      width: 'w-[11%]',
      pr: 'pr-3',
      render: (item) =>
        item.memberPackageId ? (
          <Link
            href={`/admin/contracts?tab=list&contractId=${item.memberPackageId}`}
            onClick={(e) => e.stopPropagation()}
            className="text-[12.5px] min-[1680px]:text-[13.5px] font-normal text-[#064343] hover:underline truncate block w-full"
            title={item.contractNumber || item.memberPackageId}
          >
            {item.contractNumber || item.memberPackageId.slice(0, 8)}
          </Link>
        ) : (
          <span className="text-[12.5px] min-[1680px]:text-[13.5px] font-normal text-[#202939] truncate block w-full">
            {item.contractNumber || '—'}
          </span>
        ),
    },
    {
      key: 'memberName',
      header: 'Hội viên',
      width: 'w-[12%]',
      truncate: true,
      pr: 'pr-3',
      render: (item) => (
        <span className="text-[12.5px] min-[1680px]:text-[13.5px] font-normal text-[#202939] truncate block w-full" title={item.memberName}>
          {item.memberName}
        </span>
      ),
    },
    {
      key: 'freezeNumber',
      header: 'Lần bảo lưu',
      width: 'w-[8%]',
      pr: 'pr-3',
      render: (item) => (
        <span className="text-[12.5px] min-[1680px]:text-[13.5px] font-normal text-[#202939] truncate block w-full">{`Lần ${item.freezeNumber}`}</span>
      ),
    },
    {
      key: 'freezeStartDate',
      header: 'Ngày bảo lưu',
      width: 'w-[8%]',
      pr: 'pr-3',
      render: (item) => (
        <span className="text-[12.5px] min-[1680px]:text-[13.5px] font-normal text-[#202939] truncate block w-full">{formatDate(item.freezeStartDate)}</span>
      ),
    },
    {
      key: 'resumeDate',
      header: 'Tập lại dự kiến',
      width: 'w-[9%]',
      pr: 'pr-3',
      render: (item) => (
        <span className="text-[12.5px] min-[1680px]:text-[13.5px] font-normal text-[#202939] truncate block w-full">{formatDate(item.resumeDate)}</span>
      ),
    },
    {
      key: 'actualResumeDate',
      header: 'Ngày mở thực tế',
      width: 'w-[9%]',
      pr: 'pr-3',
      render: (item) => (
        <span className="text-[12.5px] min-[1680px]:text-[13.5px] font-normal text-[#202939] truncate block w-full">
          {item.actualResumeDate ? formatDate(item.actualResumeDate) : '—'}
        </span>
      ),
    },
    {
      key: 'freezeDays',
      header: 'Số ngày',
      width: 'w-[6%]',
      pr: 'pr-3',
      render: (item) => (
        <span className="text-[12.5px] min-[1680px]:text-[13.5px] font-normal text-[#202939] truncate block w-full">{`${item.freezeDays} ngày`}</span>
      ),
    },
    {
      key: 'totalAmount',
      header: 'Phí bảo lưu',
      width: 'w-[7%]',
      pr: 'pr-3',
      render: (item) => (
        <span className="text-[12.5px] min-[1680px]:text-[13.5px] font-medium text-[#202939] truncate block w-full">{formatVND(item.totalAmount)}</span>
      ),
    },
    {
      key: 'status',
      header: 'Trạng thái',
      width: 'w-[9%]',
      render: (item) => {
        const cfg = STATUS_BADGE[item.status] || { label: item.status, variant: 'default' as const };
        return (
          <Badge
            variant={cfg.variant}
            className="text-[12px] min-[1680px]:text-[13px] font-normal px-2.5 py-0.5 rounded-[6px] whitespace-nowrap"
          >
            {cfg.label}
          </Badge>
        );
      },
    },
    {
      key: 'actions',
      header: 'Thao tác',
      width: 'w-[6%]',
      headerClassName: 'text-left pl-[10px]',
      render: (item) => (
        <button
          type="button"
          onClick={() => onSelectTicket(item)}
          className="w-[28px] h-[28px] rounded-[6px] flex items-center justify-center hover:bg-[#FFB800]/15 transition-colors cursor-pointer"
          title="Xem chi tiết"
          aria-label="Xem chi tiết"
        >
          <EyeViewIcon className="w-[18px] h-[18px]" color="#FFB800" />
        </button>
      ),
    },
  ];

  return (
    <div className="bg-white rounded-[8px] border border-[#E2E8F0] px-4 sm:px-5 min-[1680px]:px-6 pt-4 min-[1680px]:pt-6 pb-4 min-[1680px]:pb-6 shadow-xs min-[1680px]:min-h-[58vh] flex flex-col space-y-4 min-[1680px]:space-y-5 relative overflow-hidden">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 min-[1680px]:gap-4">
        <div>
          <div className="relative flex items-center min-h-[24px] min-[1680px]:min-h-[28px]">
            <span className="absolute -left-4 sm:-left-5 min-[1680px]:-left-6 top-1/2 -translate-y-1/2 w-[4px] h-5 min-[1680px]:h-6 bg-[#064343] rounded-none pointer-events-none" />
            <h2 className="text-[17px] min-[1680px]:text-[20px] font-bold text-[#011010] leading-none tracking-[-0.025em]">
              Danh sách phiếu bảo lưu
            </h2>
          </div>
          <p className="text-[12.5px] min-[1680px]:text-[13px] text-[#64748B] mt-1 min-[1680px]:mt-1.5 font-normal">
            Theo dõi toàn bộ lịch sử phiếu bảo lưu và mở lại hợp đồng
          </p>
        </div>

        <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center justify-end gap-2.5 min-[1680px]:gap-3 w-full lg:w-auto">
          <div className="relative w-full sm:w-[215px] min-[1680px]:w-[260px] h-[40px] min-[1680px]:h-[48px] px-3 min-[1680px]:px-3.5 bg-slate-50 border border-slate-200 rounded-[8px] flex items-center transition-all focus-within:bg-white focus-within:border-[#064343] focus-within:ring-1 focus-within:ring-[#064343] shrink-0">
            <Search className="w-4 h-4 min-[1680px]:w-5 min-[1680px]:h-5 text-[#697586] mr-2 min-[1680px]:mr-2.5 shrink-0 pointer-events-none stroke-[2.2]" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Tìm mã phiếu, mã HĐ, hội viên..."
              className="w-full bg-transparent text-[13px] min-[1680px]:text-[14px] text-[#202939] placeholder:text-[#697586] outline-none"
            />
          </div>

        <Select
          value={status}
          onValueChange={(val) => {
            setStatus(val);
            setPage(1);
          }}
        >
          <SelectTrigger className="w-full sm:w-[165px] min-[1680px]:w-[180px] h-[40px] min-[1680px]:h-[48px] px-3 min-[1680px]:px-3.5 bg-slate-50 border border-slate-200 rounded-[8px] text-[13px] min-[1680px]:text-[14px] font-normal text-[#2F3D50] shadow-2xs hover:border-[#CBD5E1] focus:border-[#064343] focus:ring-1 focus:ring-[#064343] cursor-pointer [&>svg]:w-4 [&>svg]:h-4 [&>svg]:text-[#064343] [&>svg]:stroke-[2.2]">
            <SelectValue placeholder="Trạng thái" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">Tất cả trạng thái</SelectItem>
            <SelectItem value="ACTIVE">Đang bảo lưu</SelectItem>
            <SelectItem value="SCHEDULED">Lên lịch</SelectItem>
            <SelectItem value="EARLY_RESUMED">Mở lại sớm</SelectItem>
            <SelectItem value="RESUMED">Đã mở lại</SelectItem>
            <SelectItem value="PENDING_PAYMENT">Chờ thanh toán</SelectItem>
            <SelectItem value="CANCELLED">Đã hủy</SelectItem>
          </SelectContent>
        </Select>

          {hasFilters && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="w-full sm:w-auto h-[40px] min-[1680px]:h-[48px] px-4 min-[1680px]:px-5 min-w-[118px] min-[1680px]:min-w-[130px] bg-white border border-[#E2E8F0] active:scale-[0.98] text-[13px] min-[1680px]:text-[14px] font-normal leading-[20px] text-[#EE464C] rounded-[8px] shadow-2xs transition-transform flex items-center justify-center gap-2 cursor-pointer shrink-0"
              title="Xóa bộ lọc"
            >
              <TrashBinIcon className="w-4 h-4 min-[1680px]:w-5 min-[1680px]:h-5" color="#EE464C" />
              <span>Xóa bộ lọc</span>
            </button>
          )}
        </div>
      </div>

      <div className="w-full flex-1 flex flex-col">
        <DataTable
          columns={columns}
          data={items}
          isLoading={isLoading}
          onClearFilter={handleResetFilters}
          rowHeightClass="h-[37px] min-[1680px]:h-[43px]"
          tableClassName="w-full min-w-[760px] lg:min-w-full"
          emptyState={
            <TicketEmptyState
              title={hasFilters ? 'Không tìm thấy phiếu bảo lưu phù hợp' : 'Chưa có phiếu bảo lưu nào'}
              subtitle={
                hasFilters
                  ? 'Thử thay đổi từ khóa tìm kiếm hoặc bộ lọc trạng thái.'
                  : 'Danh sách phiếu bảo lưu hợp đồng sẽ hiển thị tại đây sau khi được tạo.'
              }
            />
          }
        />
      </div>

      <div className="mt-auto pt-2">
        <ViolationPagination
          pageIndex={page}
          pageSize={pageSize}
          totalCount={totalCount}
          totalPages={totalPages}
          hasPreviousPage={page > 1}
          hasNextPage={page < totalPages}
          onPageChange={setPage}
          onPageSizeChange={() => {}}
        />
      </div>
    </div>
  );
}

export default FreezeTicketsTable;
