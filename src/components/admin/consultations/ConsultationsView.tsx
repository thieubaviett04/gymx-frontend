'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Search, X } from 'lucide-react';
import {
  Alert,
  Badge,
  ConfirmDialog,
  DataPagination,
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
import { ConnectionErrorState, EmptySearchState } from '@/components/shared';
import { consultationService } from '@/lib/api';
import { getErrorMessage } from '@/lib/utils/error-helper';
import { cn } from '@/lib/utils';
import {
  CONSULTATION_STATUS_META,
  formatAppointmentDateTime,
  normalizeConsultationStatus,
  resolveConsultationSource,
  type ConsultationRequestItem,
  type ConsultationStatusCode,
} from '@/types/consultation';
import { ConsultationDetailSlidePanel } from './ConsultationDetailSlidePanel';

interface ConsultationsViewProps {
  portalRole: 'ADMIN' | 'RECEPTIONIST';
}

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
  const queryClient = useQueryClient();
  const [localSearch, setLocalSearch] = useState('');
  const [search, setSearch] = useState('');
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [pageIndex, setPageIndex] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [selectedItem, setSelectedItem] = useState<ConsultationRequestItem | null>(null);
  const [deletingItem, setDeletingItem] = useState<ConsultationRequestItem | null>(null);
  const [toast, setToast] = useState<{ type: 'success' | 'danger'; message: string } | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const hasActiveFilter = localSearch.trim() !== '' || search.trim() !== '' || statusFilter !== 'ALL';

  useEffect(() => {
    const timer = setTimeout(() => {
      const trimmed = localSearch.trim();
      if (trimmed !== search) {
        setSearch(trimmed);
        setPageIndex(1);
      }
    }, 350);
    return () => clearTimeout(timer);
  }, [localSearch, search]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const showToast = (type: 'success' | 'danger', message: string) => {
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }
    setToast({ type, message });
    toastTimerRef.current = setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, 4000);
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
  const totalPages = data?.totalPages ?? Math.ceil(totalCount / pageSize);

  const deleteMutation = useMutation({
    mutationFn: (id: string) => consultationService.delete(id),
    onSuccess: () => {
      if (items.length === 1 && pageIndex > 1) {
        setPageIndex((prev) => prev - 1);
      }
      setDeletingItem(null);
      void queryClient.invalidateQueries({ queryKey: ['consultations-list'] });
      showToast('success', 'Đã xóa lịch hẹn tư vấn.');
    },
    onError: (error: unknown) => {
      setDeletingItem(null);
      showToast('danger', getErrorMessage(error) || 'Không thể xóa lịch hẹn tư vấn.');
    },
  });

  const columns = useMemo<ColumnDef<ConsultationRequestItem>[]>(
    () => [
      {
        key: 'stt',
        header: 'STT',
        width: 'w-[4%]',
        render: (_, index) => (pageIndex - 1) * pageSize + index + 1,
      },
      {
        key: 'requestCode',
        header: 'Mã lịch hẹn',
        width: 'w-[10%]',
        truncate: true,
        render: (item) => (
          <span
            className="text-[#064343] font-normal truncate block w-full"
            title={item.requestCode}
          >
            {item.requestCode}
          </span>
        ),
      },
      {
        key: 'fullName',
        header: 'Họ & Tên',
        width: 'w-[13%]',
        truncate: true,
        render: (item) => (
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              setSelectedItem(item);
            }}
            className="text-left font-normal text-[#202939] hover:underline cursor-pointer truncate block w-full"
            title={item.fullName}
          >
            {item.fullName}
          </button>
        ),
      },
      {
        key: 'phoneNumber',
        header: 'Số điện thoại',
        width: 'w-[10%]',
        render: (item) => (
          <span className="text-[#202939] truncate block w-full" title={item.phoneNumber}>
            {item.phoneNumber}
          </span>
        ),
      },
      {
        key: 'interestedPackageName',
        header: 'Gói tập quan tâm',
        width: 'w-[14%]',
        truncate: true,
        render: (item) => (
          <span
            className="text-[#202939] truncate block w-full"
            title={item.interestedPackageName || 'Tư vấn chung'}
          >
            {item.interestedPackageName || 'Tư vấn chung'}
          </span>
        ),
      },
      {
        key: 'interestedTrainerName',
        header: 'HLV quan tâm',
        width: 'w-[11%]',
        truncate: true,
        render: (item) => (
          <span
            className="text-[#202939] truncate block w-full"
            title={item.interestedTrainerName || 'Chưa chọn'}
          >
            {item.interestedTrainerName || 'Chưa chọn'}
          </span>
        ),
      },
      {
        key: 'source',
        header: 'Nguồn',
        width: 'w-[8%]',
        truncate: true,
        render: (item) => {
          const { sourceLabel } = resolveConsultationSource(item.source, item.note);
          return (
            <span className="text-[#202939] truncate block w-full" title={sourceLabel}>
              {sourceLabel}
            </span>
          );
        },
      },
      {
        key: 'appointmentAt',
        header: 'Ngày giờ hẹn',
        width: 'w-[12%]',
        render: (item) => (
          <span
            className={cn(
              'truncate block w-full',
              item.appointmentAt ? 'text-[#064343]' : 'text-[#64748B]',
            )}
            title={
              item.appointmentAt
                ? formatAppointmentDateTime(item.appointmentAt)
                : `Gửi lúc ${formatShortDateTime(item.createdDate)}`
            }
          >
            {item.appointmentAt
              ? formatAppointmentDateTime(item.appointmentAt)
              : 'Chưa có'}
          </span>
        ),
      },
      {
        key: 'status',
        header: 'Trạng thái',
        width: 'w-[10%]',
        render: (item) => {
          const statusMeta = CONSULTATION_STATUS_META[normalizeConsultationStatus(item.status)];
          return (
            <Badge variant={statusMeta.badgeVariant} className="whitespace-nowrap">
              {statusMeta.label}
            </Badge>
          );
        },
      },
      {
        key: 'actions',
        header: 'Hành động',
        width: 'w-[8%]',
        render: (item) => {
          const isRejected = normalizeConsultationStatus(item.status) === 'REJECTED';
          return (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={(event) => {
                  event.stopPropagation();
                  setSelectedItem(item);
                }}
                className="w-[28px] h-[28px] rounded-[6px] inline-flex items-center justify-center hover:bg-[#FFB800]/15 transition-colors cursor-pointer"
                title="Xem chi tiết lịch hẹn"
                aria-label="Xem chi tiết lịch hẹn tư vấn"
              >
                <EyeViewIcon className="w-[18px] h-[18px]" color="#FFB800" />
              </button>

              {isRejected && (
                <button
                  type="button"
                  onClick={(event) => {
                    event.stopPropagation();
                    setDeletingItem(item);
                  }}
                  className="w-[28px] h-[28px] rounded-[6px] inline-flex items-center justify-center hover:bg-[#EE464C]/10 transition-colors cursor-pointer"
                  title="Xóa lịch hẹn"
                  aria-label="Xóa lịch hẹn tư vấn"
                >
                  <TrashBinIcon className="w-[18px] h-[18px]" color="#EE464C" />
                </button>
              )}
            </div>
          );
        },
      },
    ],
    [pageIndex, pageSize],
  );

  return (
    <div className="w-full flex-1 flex flex-col space-y-4 min-[1680px]:space-y-6">
      {toast && (
        <div className="fixed top-3.5 md:top-4 left-1/2 lg:left-[calc(50%+130px)] -translate-x-1/2 z-[100] max-w-[90vw] md:max-w-[620px] w-auto pointer-events-auto animate-in fade-in slide-in-from-top-3 duration-200">
          <Alert
            size="sm"
            variant={toast.type}
            onClose={() => setToast(null)}
            className="w-auto min-w-[280px] max-w-[90vw] md:max-w-[620px] shadow-[0px_8px_24px_rgba(0,0,0,0.15)] border border-[#E5E5E5] bg-white pr-3"
          >
            <p className="text-[13px] font-normal text-[#202939] leading-snug break-words">
              {toast.message}
            </p>
          </Alert>
        </div>
      )}

      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 min-[1680px]:gap-3.5">
        <div className="flex flex-wrap items-center gap-2.5 min-[1680px]:gap-3 flex-1">
          <div className="relative w-full sm:w-[320px] min-[1680px]:w-[420px] h-[40px] min-[1680px]:h-[48px]">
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
              onChange={(event) => setLocalSearch(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  setSearch(localSearch.trim());
                  setPageIndex(1);
                }
              }}
              placeholder="Tìm theo mã lịch hẹn, họ tên, SĐT..."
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
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#9EA5C0] hover:text-[#064343] p-0.5 cursor-pointer transition-colors"
                aria-label="Xóa từ khóa"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="w-full sm:w-[210px]">
            <Select
              value={statusFilter}
              onValueChange={(value) => {
                setStatusFilter(value);
                setPageIndex(1);
              }}
            >
              <SelectTrigger className="w-full h-[40px] min-[1680px]:h-[48px] px-3 min-[1680px]:px-3.5 rounded-[8px] border-[#E2E8F0] bg-white text-[13px] min-[1680px]:text-[14px] text-[#2F3D50]">
                <SelectValue placeholder="Tất cả trạng thái" />
              </SelectTrigger>
              <SelectContent className="min-w-[210px]">
                <SelectItem value="ALL">Tất cả trạng thái</SelectItem>
                <SelectItem value="PENDING">Chờ xác nhận</SelectItem>
                <SelectItem value="CONFIRMED">Đã xác nhận</SelectItem>
                <SelectItem value="REJECTED">Từ chối</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {hasActiveFilter && (
            <button
              type="button"
              onClick={handleClearFilters}
              className="h-[40px] min-[1680px]:h-[48px] px-4 min-[1680px]:px-5 min-w-[118px] min-[1680px]:min-w-[130px] bg-white border border-[#E2E8F0] active:scale-[0.98] text-[13px] min-[1680px]:text-[14px] font-normal leading-[20px] text-[#EE464C] rounded-[8px] shadow-2xs transition-transform flex items-center justify-center gap-2 cursor-pointer shrink-0"
              title="Xóa bộ lọc"
            >
              <TrashBinIcon className="w-4 h-4 min-[1680px]:w-5 min-[1680px]:h-5" color="#EE464C" />
              <span>Xóa bộ lọc</span>
            </button>
          )}
        </div>
      </div>

      <div className="bg-white rounded-[8px] p-3.5 sm:px-5 sm:py-4 min-[1680px]:p-[16px_24px] shadow-xs flex-1 flex flex-col justify-between">
        {isError ? (
          <ConnectionErrorState
            message="Không thể tải danh sách lịch hẹn tư vấn, vui lòng tải lại trang"
            onRetry={() => refetch()}
          />
        ) : (
          <>
            <div className="flex-1 flex flex-col">
              <div className="w-full overflow-x-auto">
                <DataTable
                  columns={columns}
                  data={items}
                  isLoading={isLoading}
                  keyExtractor={(item) => item.id}
                  onRowClick={(item) => setSelectedItem(item)}
                  onClearFilter={hasActiveFilter ? handleClearFilters : undefined}
                  tableClassName="w-full min-w-[820px] lg:min-w-full"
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
              </div>
            </div>

            {totalCount > 0 && (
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
            )}
          </>
        )}
      </div>

      <ConsultationDetailSlidePanel
        isOpen={Boolean(selectedItem)}
        onClose={() => setSelectedItem(null)}
        consultation={selectedItem}
        portalRole={portalRole}
        onSuccessFeedback={(message) => showToast('success', message)}
        onErrorFeedback={(message) => showToast('danger', message)}
      />

      <ConfirmDialog
        isOpen={Boolean(deletingItem)}
        size="sm"
        onClose={() => {
          if (!deleteMutation.isPending) setDeletingItem(null);
        }}
        onConfirm={() => {
          if (deletingItem) deleteMutation.mutate(deletingItem.id);
        }}
        state="delete"
        title="Xóa lịch hẹn"
        highlightText={deletingItem?.requestCode}
        description="Bạn có chắc chắn muốn xóa lịch hẹn đã từ chối này không? Hành động này không thể hoàn tác."
        confirmText="Xóa"
        cancelText="Hủy"
        isLoading={deleteMutation.isPending}
      />
    </div>
  );
}
