'use client';

import React, { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Search, X } from 'lucide-react';
import {
  Alert,
  DataPagination,
  DataTable,
  EyeViewIcon,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  StatusDot,
  TrashBinIcon,
  type ColumnDef,
} from '@/components/ui';
import { ConnectionErrorState, EmptySearchState } from '@/components/shared';
import { consultationService } from '@/lib/api';
import { useUiStore } from '@/lib/store/uiStore';
import { cn } from '@/lib/utils';
import type { ConsultationRequestItem, ConsultationStatusCode } from '@/types/consultation';
import { ConsultationDetailSlidePanel } from './ConsultationDetailSlidePanel';

interface ConsultationsViewProps {
  portalRole: 'ADMIN' | 'RECEPTIONIST';
}

const STATUS_DISPLAY_MAP: Record<
  ConsultationStatusCode,
  { label: string; dotVariant: string }
> = {
  NEW: { label: 'Mới gửi', dotVariant: 'processing' },
  CONTACTED: { label: 'Đã liên hệ', dotVariant: 'warning' },
  CONVERTED: { label: 'Đã chuyển đổi', dotVariant: 'active' },
  CANCELLED: { label: 'Đã hủy', dotVariant: 'discontinued' },
};

function formatShortDateTime(dateStr?: string | null): string {
  if (!dateStr) return '—';
  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function ConsultationsView({ portalRole }: ConsultationsViewProps) {
  const isSidebarOpen = useUiStore((state) => state.isSidebarOpen);

  const [localSearch, setLocalSearch] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [pageIndex, setPageIndex] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [selectedItem, setSelectedItem] = useState<ConsultationRequestItem | null>(null);
  const [toast, setToast] = useState<{ type: 'success' | 'danger'; message: string } | null>(null);

  const hasActiveFilter = search.trim() !== '' || statusFilter !== 'ALL';

  const showToast = (type: 'success' | 'danger', message: string) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 4000);
  };

  const handleApplySearch = () => {
    setSearch(localSearch.trim());
    setPageIndex(1);
  };

  const handleClearFilters = () => {
    setLocalSearch('');
    setSearch('');
    setStatusFilter('ALL');
    setPageIndex(1);
  };

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['consultations-list', { search, statusFilter, pageIndex, pageSize }],
    queryFn: async () => {
      const response = await consultationService.list({
        search: search || undefined,
        status: statusFilter !== 'ALL' ? (statusFilter as ConsultationStatusCode) : undefined,
        pageIndex,
        pageSize,
      });
      return response.data;
    },
  });

  const items = data?.items ?? [];
  const totalCount = data?.totalCount ?? 0;
  const totalPages = data?.totalPages ?? 1;

  const columns = useMemo<ColumnDef<ConsultationRequestItem>[]>(
    () => [
      {
        key: 'stt',
        header: 'STT',
        width: '64px',
        align: 'center',
        render: (_, index) => (
          <span className="text-[#475569]">{(pageIndex - 1) * pageSize + index + 1}</span>
        ),
      },
      {
        key: 'requestCode',
        header: 'Mã lịch hẹn',
        width: '130px',
        render: (item) => (
          <span className="font-semibold text-[#064343]">{item.requestCode}</span>
        ),
      },
      {
        key: 'fullName',
        header: 'Họ và tên',
        truncate: true,
        render: (item) => (
          <span className="font-medium text-[#011010]">{item.fullName}</span>
        ),
      },
      {
        key: 'phoneNumber',
        header: 'Số điện thoại',
        width: '130px',
        render: (item) => (
          <span className="text-[#202939]">{item.phoneNumber}</span>
        ),
      },
      {
        key: 'interestedPackageName',
        header: 'Gói tập quan tâm',
        truncate: true,
        render: (item) => (
          <span className="text-[#475569]">{item.interestedPackageName || 'Tư vấn chung'}</span>
        ),
      },
      {
        key: 'interestedTrainerName',
        header: 'HLV quan tâm',
        truncate: true,
        render: (item) => (
          <span className="text-[#475569]">{item.interestedTrainerName || 'Chưa chọn'}</span>
        ),
      },
      {
        key: 'createdDate',
        header: 'Ngày gửi',
        width: '150px',
        render: (item) => (
          <span className="text-[#475569]">{formatShortDateTime(item.createdDate)}</span>
        ),
      },
      {
        key: 'status',
        header: 'Tình trạng',
        width: '150px',
        render: (item) => {
          const statusMeta = STATUS_DISPLAY_MAP[item.status] || STATUS_DISPLAY_MAP.NEW;
          return <StatusDot variant={statusMeta.dotVariant}>{statusMeta.label}</StatusDot>;
        },
      },
      {
        key: 'actions',
        header: 'Thao tác',
        width: '90px',
        align: 'center',
        render: (item) => (
          <div className="flex items-center justify-center">
            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                setSelectedItem(item);
              }}
              className="p-1.5 rounded-lg hover:bg-[#F0F5F5] text-[#064343] transition-colors cursor-pointer"
              title="Xem chi tiết lịch hẹn và cập nhật trạng thái"
              aria-label="Xem chi tiết lịch hẹn tư vấn"
            >
              <EyeViewIcon className="w-[18px] h-[18px]" />
            </button>
          </div>
        ),
      },
    ],
    [pageIndex, pageSize],
  );

  if (isError) {
    return (
      <div className="p-6">
        <ConnectionErrorState onRetry={() => refetch()} />
      </div>
    );
  }

  return (
    <div className="w-full flex flex-col gap-4">
      {toast && (
        <Alert
          variant={toast.type}
          size="sm"
          onClose={() => setToast(null)}
        >
          {toast.message}
        </Alert>
      )}

      <div className="bg-white rounded-[16px] border border-[#E2E8F0] p-4 min-[1680px]:p-5 space-y-4">
        <div
          className={cn(
            'flex flex-col gap-3',
            isSidebarOpen ? 'xl:flex-row xl:items-center xl:justify-between' : 'lg:flex-row lg:items-center lg:justify-between',
          )}
        >
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative w-full sm:w-[270px] min-[1680px]:w-[320px]">
              <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={localSearch}
                onChange={(event) => setLocalSearch(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') handleApplySearch();
                }}
                placeholder="Tìm theo mã, họ tên hoặc SĐT..."
                className="w-full h-[38px] min-[1680px]:h-[42px] pl-9 pr-8 rounded-[8px] border border-[#E2E8F0] text-[13px] min-[1680px]:text-[14px] text-[#202939] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#064343]"
              />
              {localSearch && (
                <button
                  type="button"
                  onClick={() => {
                    setLocalSearch('');
                    if (search) {
                      setSearch('');
                      setPageIndex(1);
                    }
                  }}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#94A3B8] hover:text-[#475569] cursor-pointer"
                  aria-label="Xóa từ khóa"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="w-[180px]">
              <Select
                value={statusFilter}
                onValueChange={(value) => {
                  setStatusFilter(value);
                  setPageIndex(1);
                }}
              >
                <SelectTrigger className="h-[38px] min-[1680px]:h-[42px] text-[13px] min-[1680px]:text-[14px]">
                  <SelectValue placeholder="Tất cả trạng thái" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">Tất cả trạng thái</SelectItem>
                  <SelectItem value="NEW">Mới gửi</SelectItem>
                  <SelectItem value="CONTACTED">Đã liên hệ</SelectItem>
                  <SelectItem value="CONVERTED">Đã chuyển đổi</SelectItem>
                  <SelectItem value="CANCELLED">Đã hủy</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {hasActiveFilter && (
              <button
                type="button"
                onClick={handleClearFilters}
                className="h-[38px] min-[1680px]:h-[42px] px-3.5 bg-white border border-[#E2E8F0] hover:bg-slate-50 text-[13px] font-normal text-[#EE464C] rounded-[8px] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <TrashBinIcon className="w-4 h-4" color="#EE464C" />
                <span>Xóa bộ lọc</span>
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-4 text-[13px] min-[1680px]:text-[14px] text-[#475569]">
            <span>
              Chưa liên hệ:{' '}
              <strong className="font-semibold text-[#011010]">{data?.newCount ?? 0}</strong>
            </span>
            <span>
              Đã liên hệ:{' '}
              <strong className="font-semibold text-[#011010]">{data?.contactedCount ?? 0}</strong>
            </span>
            <span>
              Đã chuyển đổi:{' '}
              <strong className="font-semibold text-[#064343]">{data?.convertedCount ?? 0}</strong>
            </span>
          </div>
        </div>

        <DataTable
          columns={columns}
          data={items}
          isLoading={isLoading}
          keyExtractor={(item) => item.id}
          onRowClick={(item) => setSelectedItem(item)}
          emptyState={
            <EmptySearchState
              title="Chưa có lịch hẹn tư vấn nào"
              message={
                hasActiveFilter
                  ? 'Hãy thử thay đổi từ khóa hoặc điều chỉnh bộ lọc trạng thái'
                  : 'Khi khách hàng đặt lịch trên trang chủ hoặc qua Trợ lý AI, danh sách sẽ hiển thị tại đây'
              }
              onClearFilter={hasActiveFilter ? handleClearFilters : undefined}
            />
          }
        />

        <DataPagination
          pageIndex={pageIndex}
          pageSize={pageSize}
          totalCount={totalCount}
          totalPages={Math.max(1, totalPages)}
          hasPreviousPage={data?.hasPreviousPage ?? pageIndex > 1}
          hasNextPage={data?.hasNextPage ?? pageIndex < totalPages}
          onPageChange={setPageIndex}
          onPageSizeChange={(nextSize) => {
            setPageSize(nextSize);
            setPageIndex(1);
          }}
        />
      </div>

      <ConsultationDetailSlidePanel
        isOpen={Boolean(selectedItem)}
        onClose={() => setSelectedItem(null)}
        consultation={selectedItem}
        portalRole={portalRole}
        onSuccessFeedback={(message) => showToast('success', message)}
        onErrorFeedback={(message) => showToast('danger', message)}
      />
    </div>
  );
}
