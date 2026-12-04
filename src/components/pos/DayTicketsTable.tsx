'use client';

import React, { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Search, X } from 'lucide-react';
import { adminPosService } from '@/lib/api';
import { formatDate, formatVND } from '@/lib/utils/formatters';
import type { DayTicket } from '@/types/pos';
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
import { TicketEmptyState } from '@/components/admin/member-packages/shared/TicketEmptyState';

interface DayTicketsTableProps {
  onSelectTicket: (ticket: DayTicket) => void;
}

export const DAY_TICKET_STATUS_BADGE: Record<
  string,
  { label: string; variant: 'active' | 'inactive' | 'processing' | 'destructive' | 'muted' | 'secondary' }
> = {
  ACTIVE: { label: 'Đang hiệu lực', variant: 'active' },
  USED: { label: 'Đã sử dụng', variant: 'processing' },
  PENDING_PAYMENT: { label: 'Chờ thanh toán', variant: 'inactive' },
  CANCELLED: { label: 'Đã hủy', variant: 'destructive' },
  EXPIRED: { label: 'Đã hết hạn', variant: 'muted' },
};

export function DayTicketsTable({ onSelectTicket }: DayTicketsTableProps) {
  const [localSearch, setLocalSearch] = useState('');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<string>('ALL');
  const [customerType, setCustomerType] = useState<string>('ALL');
  const [filterDate, setFilterDate] = useState<string>('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(localSearch.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [localSearch]);

  const { data, isLoading } = useQuery({
    queryKey: ['admin-pos-tickets', search, status, customerType, filterDate, page, pageSize],
    queryFn: async () => {
      const res = await adminPosService.getTickets({
        search: search || undefined,
        status: status !== 'ALL' ? status : undefined,
        customerType: customerType !== 'ALL' ? customerType : undefined,
        date: filterDate || undefined,
        page,
        pageSize,
      });
      return (res as unknown as { data?: typeof res })?.data ?? res;
    },
  });

  const items: DayTicket[] = (data as { items?: DayTicket[] })?.items ?? [];
  const totalCount: number = (data as { totalCount?: number })?.totalCount ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  const hasActiveFilter = Boolean(
    localSearch.trim() || status !== 'ALL' || customerType !== 'ALL' || filterDate
  );

  const handleResetFilters = () => {
    setLocalSearch('');
    setSearch('');
    setStatus('ALL');
    setCustomerType('ALL');
    setFilterDate('');
    setPage(1);
  };

  const columns: ColumnDef<DayTicket>[] = [
    {
      key: 'stt',
      header: 'STT',
      width: 'w-[5%]',
      render: (_item, idx) => (
        <span className="text-[13px] font-normal text-[#202939]">
          {(page - 1) * pageSize + idx + 1}
        </span>
      ),
    },
    {
      key: 'ticketCode',
      header: 'Mã vé',
      width: 'w-[14%]',
      className: 'whitespace-nowrap',
      pr: 'pr-3',
      render: (item) => (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onSelectTicket(item);
          }}
          className="text-[13px] font-normal text-[#064343] hover:underline cursor-pointer truncate block text-left"
          title={item.ticketCode}
        >
          {item.ticketCode}
        </button>
      ),
    },
    {
      key: 'customer',
      header: 'Khách hàng',
      width: 'w-[18%]',
      truncate: true,
      pr: 'pr-3',
      render: (item) => {
        const name = item.customerName || item.guestName || 'Khách vãng lai';
        return (
          <div className="flex items-center gap-[10px] min-w-0">
            <div className="relative w-[28px] h-[28px] rounded-full overflow-hidden bg-slate-200 shrink-0 flex items-center justify-center">
              <span className="font-semibold text-xs text-[#064343]">
                {name.trim().charAt(0).toUpperCase() || 'K'}
              </span>
            </div>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onSelectTicket(item);
              }}
              className="text-[13px] font-normal text-[#202939] hover:text-[#064343] hover:underline truncate cursor-pointer text-left"
              title={name}
            >
              {name}
            </button>
          </div>
        );
      },
    },
    {
      key: 'phone',
      header: 'Số điện thoại',
      width: 'w-[11%]',
      className: 'whitespace-nowrap',
      pr: 'pr-3',
      render: (item) => (
        <span className="text-[13px] font-normal text-[#202939]">
          {item.customerPhone || item.guestPhone || '—'}
        </span>
      ),
    },
    {
      key: 'ticketType',
      header: 'Loại vé',
      width: 'w-[14%]',
      truncate: true,
      pr: 'pr-3',
      render: (item) => (
        <span className="text-[13px] font-normal text-[#202939] truncate block" title={item.ticketTypeName}>
          {item.ticketTypeName || 'Vé ngày'}
          {item.isGrouped && item.quantity > 1 ? ` (${item.quantity} vé)` : ''}
        </span>
      ),
    },
    {
      key: 'ticketDate',
      header: 'Ngày hiệu lực',
      width: 'w-[10%]',
      className: 'whitespace-nowrap',
      pr: 'pr-3',
      render: (item) => (
        <span className="text-[13px] font-normal text-[#202939]">
          {formatDate(item.ticketDate)}
        </span>
      ),
    },
    {
      key: 'quantity',
      header: 'Số lượng',
      width: 'w-[7%]',
      className: 'whitespace-nowrap',
      pr: 'pr-3',
      render: (item) => (
        <span className="text-[13px] font-normal text-[#202939]">
          {item.quantity}
        </span>
      ),
    },
    {
      key: 'priceAtPurchase',
      header: 'Tổng tiền',
      width: 'w-[10%]',
      className: 'whitespace-nowrap',
      pr: 'pr-3',
      render: (item) => (
        <span className="text-[13px] font-normal text-[#202939]">
          {item.priceAtPurchase > 0 ? formatVND(item.priceAtPurchase) : 'Miễn phí'}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Trạng thái',
      width: 'w-[11%]',
      className: 'whitespace-nowrap',
      render: (item) => {
        const cfg = DAY_TICKET_STATUS_BADGE[item.status] || {
          label: item.status,
          variant: 'secondary' as const,
        };
        return (
          <Badge
            variant={cfg.variant}
            className="text-[12.5px] 2xl:text-[13px] font-normal px-3 py-1 rounded-[6px] whitespace-nowrap"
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
        <div className="flex items-center" onClick={(e) => e.stopPropagation()}>
          <button
            type="button"
            onClick={() => onSelectTicket(item)}
            className="w-[28px] h-[28px] rounded-[6px] flex items-center justify-center hover:bg-[#FFB800]/15 transition-colors cursor-pointer"
            title="Xem chi tiết vé"
            aria-label="Xem chi tiết vé"
          >
            <EyeViewIcon className="w-[18px] h-[18px]" color="#FFB800" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="bg-white rounded-[8px] border border-[#E2E8F0] p-5 sm:p-6 shadow-xs min-h-[58vh] flex flex-col space-y-5 relative overflow-hidden">
      <div className="absolute left-0 top-[20px] sm:top-[24px] w-[4px] h-6 bg-[#064343] rounded-none pointer-events-none" />

      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="text-[20px] font-bold text-[#011010] leading-none tracking-[-0.025em]">
            Danh sách vé đã bán
          </h2>
          <p className="text-[13px] text-[#64748B] mt-1.5 font-normal">
            Danh sách các vé ngày và vé tập thử đã bán trong hệ thống
          </p>
        </div>

        <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center justify-end gap-3 w-full lg:w-auto">
          <div className="relative w-full sm:w-[240px] md:w-[260px] h-[48px] px-3.5 bg-slate-50 border border-slate-200 rounded-[8px] flex items-center transition-all focus-within:bg-white focus-within:border-[#064343] focus-within:ring-1 focus-within:ring-[#064343] shrink-0">
            <Search className="w-5 h-5 text-[#697586] mr-2.5 shrink-0 pointer-events-none stroke-[2.2]" />
            <input
              type="text"
              value={localSearch}
              onChange={(e) => setLocalSearch(e.target.value)}
              placeholder="Tìm kiếm mã vé, khách hàng..."
              className="w-full bg-transparent text-[14px] text-[#202939] placeholder:text-[#697586] outline-none"
            />
            {localSearch && (
              <button
                type="button"
                onClick={() => {
                  setLocalSearch('');
                  setSearch('');
                  setPage(1);
                }}
                className="text-[#697586] hover:text-[#202939] p-0.5 cursor-pointer ml-1"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="relative w-full sm:w-[175px] shrink-0">
            <DatePicker
              value={filterDate}
              onChange={(val) => {
                setFilterDate(val);
                setPage(1);
              }}
              placeholder="Ngày hiệu lực"
              className="h-[48px]"
            />
            {filterDate && (
              <button
                type="button"
                onClick={() => {
                  setFilterDate('');
                  setPage(1);
                }}
                className="absolute right-8 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                title="Bỏ lọc ngày"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <Select
            value={customerType}
            onValueChange={(val) => {
              setCustomerType(val);
              setPage(1);
            }}
          >
            <SelectTrigger className="w-full sm:w-[170px] h-[48px] px-3.5 bg-slate-50 border border-slate-200 rounded-[8px] text-[14px] font-normal text-[#2F3D50] shadow-2xs hover:border-[#CBD5E1] focus:border-[#064343] focus:ring-1 focus:ring-[#064343] cursor-pointer [&>svg]:w-4 [&>svg]:h-4 [&>svg]:text-[#064343] [&>svg]:stroke-[2.2]">
              <SelectValue placeholder="Đối tượng" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">Tất cả đối tượng</SelectItem>
              <SelectItem value="GUEST">Khách vãng lai</SelectItem>
              <SelectItem value="MEMBER">Hội viên</SelectItem>
            </SelectContent>
          </Select>

          <Select
            value={status}
            onValueChange={(val) => {
              setStatus(val);
              setPage(1);
            }}
          >
            <SelectTrigger className="w-full sm:w-[180px] h-[48px] px-3.5 bg-slate-50 border border-slate-200 rounded-[8px] text-[14px] font-normal text-[#2F3D50] shadow-2xs hover:border-[#CBD5E1] focus:border-[#064343] focus:ring-1 focus:ring-[#064343] cursor-pointer [&>svg]:w-4 [&>svg]:h-4 [&>svg]:text-[#064343] [&>svg]:stroke-[2.2]">
              <SelectValue placeholder="Tất cả trạng thái" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">Tất cả trạng thái</SelectItem>
              <SelectItem value="ACTIVE">Đang hiệu lực</SelectItem>
              <SelectItem value="USED">Đã sử dụng</SelectItem>
              <SelectItem value="PENDING_PAYMENT">Chờ thanh toán</SelectItem>
              <SelectItem value="CANCELLED">Đã hủy</SelectItem>
            </SelectContent>
          </Select>

          {hasActiveFilter && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="h-[48px] px-5 min-w-[130px] bg-white border border-[#E2E8F0] active:scale-[0.98] text-[14px] font-normal leading-[20px] text-[#EE464C] rounded-[8px] shadow-2xs transition-transform flex items-center justify-center gap-2 cursor-pointer shrink-0"
              title="Xóa bộ lọc"
            >
              <TrashBinIcon className="w-5 h-5" color="#EE464C" />
              <span>Xóa bộ lọc</span>
            </button>
          )}
        </div>
      </div>

      <div className="w-full flex-1 flex flex-col">
        {!isLoading && items.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center">
            <TicketEmptyState
              title="Chưa có vé ngày nào"
              subtitle={
                hasActiveFilter
                  ? 'Không tìm thấy vé ngày nào phù hợp với bộ lọc hiện tại.'
                  : 'Các vé ngày đã bán sẽ hiển thị tại đây.'
              }
            />
          </div>
        ) : (
          <DataTable
            data={items}
            columns={columns}
            isLoading={isLoading}
            keyExtractor={(item) => item.id}
            onRowClick={(item) => onSelectTicket(item)}
            onClearFilter={handleResetFilters}
            rowHeightClass="h-[43px]"
            tableClassName="w-full"
          />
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

export default DayTicketsTable;
