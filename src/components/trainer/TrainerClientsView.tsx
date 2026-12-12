'use client';

import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { Search, X } from 'lucide-react';
import {
  Alert,
  Badge,
  DataTable,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  type ColumnDef,
} from '@/components/ui';
import { EyeViewIcon, TrashBinIcon } from '@/components/ui/icons';
import { ConnectionErrorState } from '@/components/shared';
import { ViolationPagination } from '@/components/admin/violations/ViolationPagination';
import { TicketEmptyState } from '@/components/admin/member-packages/shared/TicketEmptyState';
import {
  getPackageStatusBadgeConfig,
} from '@/components/admin/member-packages/detail/packageDetailHelpers';
import { trainerService } from '@/lib/api';
import { useUiStore } from '@/lib/store/uiStore';
import { formatDate } from '@/lib/utils/formatters';
import { getMediaUrl } from '@/lib/utils/media-url';
import { cn } from '@/lib/utils';
import type { TrainerClientSummary } from '@/types/trainer';
import { TrainerClientDetailSlidePanel } from './TrainerClientDetailSlidePanel';

const STATUS_FILTER_OPTIONS = [
  { value: 'ALL', label: 'Tất cả trạng thái' },
  { value: 'ACTIVE', label: 'Đang hiệu lực' },
  { value: 'LOW_SESSIONS', label: 'Sắp hết buổi' },
  { value: 'SUSPENDED', label: 'Đang bảo lưu' },
  { value: 'PENDING', label: 'Chưa kích hoạt' },
  { value: 'EXPIRED', label: 'Đã hết hạn' },
  { value: 'LOCKED', label: 'Đã khóa' },
] as const;

export function TrainerClientsView() {
  const searchParams = useSearchParams();
  const isSidebarOpen = useUiStore((s) => s.isSidebarOpen);
  const initialStatusParam = (searchParams.get('status') || 'ALL').toUpperCase();
  const initialClientIdParam = searchParams.get('contractId');

  const [localSearch, setLocalSearch] = useState('');
  const [search, setSearch] = useState('');
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const [status, setStatus] = useState<string>(initialStatusParam || 'ALL');
  const [pageIndex, setPageIndex] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [selectedContractId, setSelectedContractId] = useState<string | null>(initialClientIdParam);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (localSearch !== search) {
        setSearch(localSearch);
        setPageIndex(1);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [localSearch, search]);

  const showToast = (type: 'success' | 'error', message: string) => {
    setToast({ type, message });
    setTimeout(() => {
      setToast(null);
    }, 4000);
  };

  const { data: res, isLoading, isError, refetch } = useQuery({
    queryKey: ['trainer-clients', { search, status, pageIndex, pageSize }],
    queryFn: () =>
      trainerService.getMyClients({
        search: search.trim() || undefined,
        status: status !== 'ALL' ? status : undefined,
        pageIndex,
        pageSize,
      }),
  });

  const payload = res?.data;
  const items = payload?.paged.items ?? [];
  const totalCount = payload?.paged.totalCount ?? 0;
  const totalPages = Math.max(1, payload?.paged.totalPages ?? Math.ceil(totalCount / pageSize));
  const hasActiveFilter = Boolean(localSearch.trim() || status !== 'ALL');

  const handleResetFilters = () => {
    setLocalSearch('');
    setSearch('');
    setStatus('ALL');
    setPageIndex(1);
  };

  const columns: ColumnDef<TrainerClientSummary>[] = [
    {
      key: 'stt',
      header: 'STT',
      width: 'w-[4%]',
      render: (_item, idx) => (
        <span className="text-[12.5px] min-[1680px]:text-[13.5px] font-normal text-[#202939] truncate block w-full">
          {(pageIndex - 1) * pageSize + idx + 1}
        </span>
      ),
    },
    {
      key: 'contractNumber',
      header: 'Mã hợp đồng',
      width: 'w-[12%]',
      pr: 'pr-3',
      render: (item) => (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setSelectedContractId(item.id);
          }}
          className="text-[12.5px] min-[1680px]:text-[13.5px] font-normal text-[#064343] hover:underline cursor-pointer truncate block w-full text-left"
          title={item.contractNumber}
        >
          {item.contractNumber}
        </button>
      ),
    },
    {
      key: 'memberCode',
      header: 'Mã HV',
      width: 'w-[8%]',
      pr: 'pr-3',
      render: (item) => (
        <span className="text-[12.5px] min-[1680px]:text-[13.5px] font-normal text-[#202939] truncate block w-full" title={item.memberCode}>
          {item.memberCode}
        </span>
      ),
    },
    {
      key: 'memberName',
      header: 'Học viên',
      width: 'w-[15%]',
      truncate: true,
      pr: 'pr-3',
      render: (item) => {
        const avatarSrc = item.memberAvatarUrl ? getMediaUrl(item.memberAvatarUrl) : null;
        const initial = item.memberName?.trim()?.charAt(0)?.toUpperCase() || 'H';

        return (
          <div className="flex items-center gap-[8px] min-[1680px]:gap-[10px] min-w-0">
            <div className="relative w-[26px] h-[26px] min-[1680px]:w-[28px] min-[1680px]:h-[28px] rounded-full overflow-hidden bg-slate-200 shrink-0 flex items-center justify-center">
              <span className="font-semibold text-xs text-[#064343]">{initial}</span>
              {avatarSrc && (
                <img
                  src={avatarSrc}
                  alt={item.memberName}
                  className="absolute inset-0 w-full h-full object-cover"
                  onError={(e) => {
                    (e.target as HTMLElement).style.display = 'none';
                  }}
                />
              )}
            </div>
            <button
              type="button"
              onClick={() => setSelectedContractId(item.id)}
              className="text-left font-normal text-[#202939] hover:underline cursor-pointer truncate block w-full text-[12.5px] min-[1680px]:text-[13.5px]"
              title={item.memberName}
            >
              {item.memberName}
            </button>
          </div>
        );
      },
    },
    {
      key: 'memberPhone',
      header: 'Số điện thoại',
      width: 'w-[10%]',
      pr: 'pr-3',
      render: (item) => (
        <span className="text-[12.5px] min-[1680px]:text-[13.5px] font-normal text-[#202939] truncate block w-full" title={item.memberPhone || ''}>
          {item.memberPhone || '—'}
        </span>
      ),
    },
    {
      key: 'packageName',
      header: 'Gói tập',
      width: 'w-[15%]',
      truncate: true,
      pr: 'pr-3',
      render: (item) => (
        <span className="font-normal text-[#202939] text-[12.5px] min-[1680px]:text-[13.5px] truncate block w-full" title={item.packageName}>
          {item.packageName}
        </span>
      ),
    },
    {
      key: 'sessionsProgress',
      header: 'Đã tập',
      width: 'w-[10%]',
      pr: 'pr-3',
      render: (item) => (
        <span className="text-[12.5px] min-[1680px]:text-[13.5px] font-normal text-[#202939] tabular-nums whitespace-nowrap">
          {item.usedSessions}/{item.totalSessions} buổi
        </span>
      ),
    },
    {
      key: 'remainingSessions',
      header: 'Còn lại',
      width: 'w-[8%]',
      pr: 'pr-3',
      render: (item) => (
        <span
          className={cn(
            'text-[12.5px] min-[1680px]:text-[13.5px] tabular-nums whitespace-nowrap',
            item.remainingSessions > 0 && item.remainingSessions <= 3
              ? 'font-medium text-[#D97706]'
              : 'font-normal text-[#202939]',
          )}
        >
          {item.remainingSessions} buổi
        </span>
      ),
    },
    {
      key: 'endDate',
      header: 'Hạn dùng',
      width: 'w-[8%]',
      pr: 'pr-3',
      render: (item) => (
        <span className="text-[12.5px] min-[1680px]:text-[13.5px] font-normal text-[#202939] truncate block w-full">
          {formatDate(item.endDate)}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Trạng thái',
      width: 'w-[9%]',
      pr: 'pr-2',
      render: (item) => {
        const badge = getPackageStatusBadgeConfig(item.status, item.daysRemaining, item.startDate);
        return (
          <Badge
            variant={badge.variant}
            className="text-[12px] min-[1680px]:text-[13px] font-normal px-2.5 py-0.5 rounded-[6px] whitespace-nowrap"
          >
            {badge.label}
          </Badge>
        );
      },
    },
    {
      key: 'actions',
      header: 'Thao tác',
      width: 'w-[5%]',
      headerClassName: 'text-left pl-[10px]',
      render: (item) => (
        <div className="flex items-center gap-[10px]" onClick={(e) => e.stopPropagation()}>
          <button
            type="button"
            onClick={() => setSelectedContractId(item.id)}
            title="Xem chi tiết"
            className="w-[28px] h-[28px] rounded-[6px] flex items-center justify-center hover:bg-[#FFB800]/15 transition-colors cursor-pointer"
            aria-label="Xem chi tiết"
          >
            <EyeViewIcon className="w-[18px] h-[18px]" color="#FFB800" />
          </button>
        </div>
      ),
    },
  ];

  if (isError) {
    return (
      <div className="w-full flex-1 flex flex-col">
        <ConnectionErrorState
          title="Không thể tải danh sách học viên PT"
          onRetry={() => void refetch()}
        />
      </div>
    );
  }

  return (
    <div className="w-full flex-1 flex flex-col space-y-4 min-[1680px]:space-y-6">
      {toast && (
        <div
          className={cn(
            'fixed top-3.5 md:top-4 -translate-x-1/2 z-[120] w-auto max-w-[92vw] sm:max-w-[540px] pointer-events-auto animate-in fade-in slide-in-from-top-3 duration-200',
            isSidebarOpen
              ? 'left-1/2 lg:left-[calc(50%+118px)] min-[1680px]:left-[calc(50%+130px)]'
              : 'left-1/2 lg:left-[calc(50%+34px)] min-[1680px]:left-[calc(50%+36px)]',
          )}
        >
          <Alert
            size="sm"
            variant={toast.type === 'success' ? 'success' : 'danger'}
            onClose={() => setToast(null)}
            className="w-auto shadow-[0px_8px_24px_rgba(0,0,0,0.14)] border border-[#E5E5E5] bg-white"
          >
            <p className="text-[11.5px] sm:text-[12px] min-[1680px]:text-[13px] text-[#202939] leading-snug">
              {toast.message}
            </p>
          </Alert>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2.5 min-[1680px]:gap-3">
        <div className="relative w-full sm:w-[300px] min-[1680px]:w-[380px] h-[40px] min-[1680px]:h-[48px]">
          <Search
            className={cn(
              'absolute left-[14px] top-1/2 -translate-y-1/2 w-5 h-5 transition-colors pointer-events-none stroke-[2.2]',
              isSearchFocused || localSearch ? 'text-[#064343]' : 'text-[#9EA5C0]',
            )}
          />
          <input
            type="text"
            value={localSearch}
            onFocus={() => setIsSearchFocused(true)}
            onBlur={() => setIsSearchFocused(false)}
            onChange={(e) => setLocalSearch(e.target.value)}
            placeholder="Tìm tên, SĐT, mã HV, hợp đồng..."
            className={cn(
              'w-full h-[40px] min-[1680px]:h-[48px] pl-[40px] min-[1680px]:pl-[44px] pr-9 rounded-[8px] bg-white text-[13px] min-[1680px]:text-[14px] text-[#0A0A0A] placeholder-[#9EA5C0] transition-all outline-none',
              isSearchFocused || localSearch
                ? 'border-2 border-[#064343] ring-4 ring-[#064343]/20 shadow-md font-medium'
                : 'border border-[#E2E8F0] hover:border-[#CBD5E1] shadow-2xs',
            )}
          />
          {localSearch && (
            <button
              type="button"
              onClick={() => {
                setLocalSearch('');
                setSearch('');
                setPageIndex(1);
              }}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[#9EA5C0] hover:text-[#064343] p-0.5 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="w-full sm:w-[200px]">
          <Select
            value={status}
            onValueChange={(val) => {
              setStatus(val);
              setPageIndex(1);
            }}
          >
            <SelectTrigger className="w-full h-[40px] min-[1680px]:h-[48px] px-3 min-[1680px]:px-3.5 bg-white border border-[#E2E8F0] rounded-[8px] text-[13px] min-[1680px]:text-[14px] text-[#2F3D50]">
              <SelectValue placeholder="Tất cả trạng thái" />
            </SelectTrigger>
            <SelectContent className="min-w-[200px]">
              {STATUS_FILTER_OPTIONS.map((opt) => (
                <SelectItem key={opt.value} value={opt.value}>
                  {opt.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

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

      <div className="bg-white rounded-[8px] border border-[#E2E8F0] px-4 sm:px-5 min-[1680px]:px-6 pt-4 min-[1680px]:pt-6 pb-4 min-[1680px]:pb-6 shadow-xs min-[1680px]:min-h-[58vh] flex flex-col space-y-4 min-[1680px]:space-y-6 relative overflow-hidden">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-0.5">
          <div>
            <div className="relative flex items-center min-h-[24px] min-[1680px]:min-h-[28px]">
              <span className="absolute -left-4 sm:-left-5 min-[1680px]:-left-6 top-1/2 -translate-y-1/2 w-[4px] h-5 min-[1680px]:h-6 bg-[#064343] rounded-none pointer-events-none" />
              <h2 className="text-[17px] min-[1680px]:text-[20px] font-bold text-[#011010] leading-none tracking-[-0.025em]">
                Danh sách học viên PT
              </h2>
            </div>
            <p className="text-[12.5px] min-[1680px]:text-[13px] text-[#64748B] mt-1 min-[1680px]:mt-1.5 font-normal">
              Theo dõi hợp đồng tập PT được phân công và xác nhận hoàn thành buổi tập
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-[12.5px] min-[1680px]:text-[13.5px] text-[#64748B] whitespace-nowrap">
            <span>
              Đang hiệu lực{' '}
              <strong className="font-semibold text-[#011010] tabular-nums">
                {payload?.activeContractsCount ?? 0}
              </strong>
            </span>
            <span className="text-[#CBD5E1]">|</span>
            <span>
              Sắp hết buổi{' '}
              <strong className="font-semibold text-[#011010] tabular-nums">
                {payload?.lowSessionsCount ?? 0}
              </strong>
            </span>
            <span className="text-[#CBD5E1]">|</span>
            <span>
              Đã dạy tháng này{' '}
              <strong className="font-semibold text-[#011010] tabular-nums">
                {payload?.completedSessionsThisMonth ?? 0}
              </strong>
            </span>
          </div>
        </div>

        <div className="w-full flex-1 flex flex-col">
          {!isLoading && items.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center">
              <TicketEmptyState
                title="Chưa có học viên PT nào"
                subtitle="Không tìm thấy hợp đồng PT nào thuộc quyền phụ trách của bạn."
              />
            </div>
          ) : (
            <DataTable
              data={items}
              columns={columns}
              isLoading={isLoading}
              keyExtractor={(item) => item.id}
              onRowClick={(item) => setSelectedContractId(item.id)}
              onClearFilter={handleResetFilters}
              rowHeightClass="h-[37px] min-[1680px]:h-[43px]"
              tableClassName="w-full min-w-[780px] lg:min-w-full"
            />
          )}
        </div>

        <div className="mt-auto pt-2">
          <ViolationPagination
            pageIndex={pageIndex}
            pageSize={pageSize}
            totalCount={totalCount}
            totalPages={totalPages}
            hasPreviousPage={pageIndex > 1}
            hasNextPage={pageIndex < totalPages}
            onPageChange={(p) => setPageIndex(p)}
            onPageSizeChange={(sz) => {
              setPageSize(sz);
              setPageIndex(1);
            }}
          />
        </div>
      </div>

      <TrainerClientDetailSlidePanel
        memberPackageId={selectedContractId}
        isOpen={Boolean(selectedContractId)}
        onClose={() => setSelectedContractId(null)}
        onSessionCompleted={(msg) => showToast('success', msg)}
      />
    </div>
  );
}

export default TrainerClientsView;
