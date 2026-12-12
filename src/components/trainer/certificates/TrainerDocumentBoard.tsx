'use client';

import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Search, X } from 'lucide-react';
import {
  Alert,
  ConfirmDialog,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui';
import { TrashBinIcon } from '@/components/ui/icons';
import { ConnectionErrorState } from '@/components/shared';
import { ViolationPagination } from '@/components/admin/violations';
import { trainerService } from '@/lib/api';
import { useUiStore } from '@/lib/store/uiStore';
import { cn } from '@/lib/utils';
import { getErrorMessage } from '@/lib/utils/error-helper';
import {
  TRAINER_DOCUMENT_TYPE_OPTIONS,
  type TrainerDocumentItem,
  type TrainerPublicListItem,
} from '@/types/trainer';
import {
  TrainerDocumentConfigCard,
  type TrainerDocumentFormData,
} from './TrainerDocumentConfigCard';
import { TrainerDocumentTable } from './TrainerDocumentTable';
import { TrainerDocumentDetailSlidePanel } from './TrainerDocumentDetailSlidePanel';

interface TrainerDocumentBoardProps {
  mode: 'trainer' | 'admin';
}

const DEFAULT_FORM: TrainerDocumentFormData = {
  trainerId: '',
  documentType: '',
  documentName: '',
  issuingOrganization: '',
  issuedDate: '',
  expiryDate: '',
  fileUrl: '',
};

export function TrainerDocumentBoard({ mode }: TrainerDocumentBoardProps) {
  const queryClient = useQueryClient();
  const isSidebarOpen = useUiStore((state) => state.isSidebarOpen);

  const [formData, setFormData] = useState<TrainerDocumentFormData>(DEFAULT_FORM);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [formResetKey, setFormResetKey] = useState(0);

  const [localSearch, setLocalSearch] = useState('');
  const [search, setSearch] = useState('');
  const [trainerFilter, setTrainerFilter] = useState('ALL');
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [pageIndex, setPageIndex] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [selectedItem, setSelectedItem] = useState<TrainerDocumentItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<TrainerDocumentItem | null>(null);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const showToast = (type: 'success' | 'error', message: string) => {
    setToast({ type, message });
    setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev));
    }, 4500);
  };

  React.useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(localSearch.trim());
      setPageIndex(1);
    }, 350);
    return () => clearTimeout(timer);
  }, [localSearch]);

  const { data: trainersRes } = useQuery({
    queryKey: ['admin-public-trainers-lookup'],
    queryFn: () => trainerService.listPublic(),
    enabled: mode === 'admin',
    staleTime: 60000,
  });

  const trainers: TrainerPublicListItem[] = Array.isArray(trainersRes?.data)
    ? (trainersRes.data as TrainerPublicListItem[])
    : [];

  const {
    data: docsRes,
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: [
      'trainer-documents',
      mode,
      trainerFilter,
      search,
      typeFilter,
      statusFilter,
      pageIndex,
      pageSize,
    ],
    queryFn: () => {
      const params = {
        trainerId: mode === 'admin' && trainerFilter !== 'ALL' ? trainerFilter : undefined,
        search: search || undefined,
        documentType: typeFilter !== 'ALL' ? typeFilter : undefined,
        status: statusFilter !== 'ALL' ? statusFilter : undefined,
        pageIndex,
        pageSize,
      };
      return mode === 'admin'
        ? trainerService.getAdminDocuments(params)
        : trainerService.getMyDocuments(params);
    },
    staleTime: 20000,
  });

  const pageData = docsRes?.data;
  const items = pageData?.paged?.items ?? [];
  const totalCount = pageData?.paged?.totalCount ?? 0;
  const totalPages = Math.max(1, pageData?.paged?.totalPages ?? 1);
  const pendingCount = pageData?.pendingCount ?? 0;
  const verifiedCount = pageData?.verifiedCount ?? 0;
  const rejectedCount = pageData?.rejectedCount ?? 0;

  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: ['trainer-documents'] });
    queryClient.invalidateQueries({ queryKey: ['public-trainers'] });
  };

  const createMutation = useMutation({
    mutationFn: () => {
      const commonPayload = {
        documentType: formData.documentType,
        documentName: formData.documentName.trim(),
        issuingOrganization: formData.issuingOrganization.trim(),
        documentNumber: null,
        issuedDate: formData.issuedDate || null,
        expiryDate: formData.expiryDate || null,
        fileUrl: formData.fileUrl.trim(),
      };
      return mode === 'admin'
        ? trainerService.createAdminDocument({
            ...commonPayload,
            trainerId: formData.trainerId,
          })
        : trainerService.createMyDocument(commonPayload);
    },
    onSuccess: () => {
      setFormData(DEFAULT_FORM);
      setFormErrors({});
      setFormResetKey((key) => key + 1);
      invalidateAll();
      showToast(
        'success',
        mode === 'admin'
          ? 'Đã thêm và xác minh chứng chỉ huấn luyện viên.'
          : 'Đã gửi chứng chỉ chờ Quản trị viên phê duyệt.'
      );
    },
    onError: (err) => {
      showToast('error', getErrorMessage(err));
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (documentId: string) =>
      mode === 'admin'
        ? trainerService.deleteAdminDocument(documentId)
        : trainerService.deleteMyDocument(documentId),
    onSuccess: () => {
      setDeleteTarget(null);
      if (selectedItem?.id === deleteTarget?.id) {
        setSelectedItem(null);
      }
      invalidateAll();
      showToast('success', 'Đã xóa chứng chỉ thành công.');
    },
    onError: (err) => {
      setDeleteTarget(null);
      showToast('error', getErrorMessage(err));
    },
  });

  const handleSubmitForm = (event: React.FormEvent) => {
    event.preventDefault();
    const nextErrors: Record<string, string> = {};

    if (mode === 'admin' && !formData.trainerId) {
      nextErrors.trainerId = 'Vui lòng chọn huấn luyện viên.';
    }
    if (!formData.documentType) {
      nextErrors.documentType = 'Vui lòng chọn loại chứng chỉ.';
    }
    if (!formData.documentName.trim()) {
      nextErrors.documentName = 'Vui lòng nhập tên chứng chỉ.';
    }
    if (!formData.issuingOrganization.trim()) {
      nextErrors.issuingOrganization = 'Vui lòng nhập tổ chức cấp.';
    }
    if (!formData.fileUrl.trim()) {
      nextErrors.fileUrl = 'Vui lòng tải lên tệp chứng chỉ.';
    }
    if (
      formData.issuedDate &&
      formData.expiryDate &&
      formData.expiryDate < formData.issuedDate
    ) {
      nextErrors.expiryDate = 'Ngày hết hạn phải lớn hơn hoặc bằng ngày cấp.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setFormErrors(nextErrors);
      return;
    }

    createMutation.mutate();
  };

  const hasFilter =
    Boolean(search) ||
    typeFilter !== 'ALL' ||
    statusFilter !== 'ALL' ||
    (mode === 'admin' && trainerFilter !== 'ALL');

  const handleResetFilters = () => {
    setLocalSearch('');
    setSearch('');
    setTrainerFilter('ALL');
    setTypeFilter('ALL');
    setStatusFilter('ALL');
    setPageIndex(1);
  };

  const formatStatCount = (count: number) => (count < 10 ? `0${count}` : count);

  return (
    <div className="w-full flex-1 flex flex-col space-y-4 min-[1680px]:space-y-7">
      {toast && (
        <div
          className={cn(
            'fixed top-3.5 md:top-4 -translate-x-1/2 z-[120] w-auto max-w-[92vw] sm:max-w-[580px] min-[1680px]:max-w-[640px] pointer-events-auto animate-in fade-in slide-in-from-top-3 duration-200',
            isSidebarOpen
              ? 'left-1/2 lg:left-[calc(50%+118px)] min-[1680px]:left-[calc(50%+130px)]'
              : 'left-1/2 lg:left-[calc(50%+34px)] min-[1680px]:left-[calc(50%+36px)]'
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

      <TrainerDocumentConfigCard
        key={formResetKey}
        mode={mode}
        formData={formData}
        onChangeField={(field, value) =>
          setFormData((prev) => ({ ...prev, [field]: value }))
        }
        trainers={trainers}
        errors={formErrors}
        onClearError={(field) =>
          setFormErrors((prev) => {
            const next = { ...prev };
            delete next[field];
            return next;
          })
        }
        onClearAllErrors={() => setFormErrors({})}
        statsText={
          <div className="flex flex-wrap items-center gap-x-[18px] gap-y-2">
            <div className="flex items-center gap-2">
              <span className="text-[13px] font-medium text-[#64748B] leading-none">
                Chờ duyệt
              </span>
              <span className="text-[13px] font-semibold text-[#011010] leading-none tabular-nums">
                {formatStatCount(pendingCount)}
              </span>
            </div>
            <div className="w-[1px] h-4 bg-[#E2E8F0] shrink-0" />
            <div className="flex items-center gap-2">
              <span className="text-[13px] font-medium text-[#64748B] leading-none">
                Đã duyệt
              </span>
              <span className="text-[13px] font-semibold text-[#011010] leading-none tabular-nums">
                {formatStatCount(verifiedCount)}
              </span>
            </div>
            <div className="w-[1px] h-4 bg-[#E2E8F0] shrink-0" />
            <div className="flex items-center gap-2">
              <span className="text-[13px] font-medium text-[#64748B] leading-none">
                Từ chối
              </span>
              <span className="text-[13px] font-semibold text-[#011010] leading-none tabular-nums">
                {formatStatCount(rejectedCount)}
              </span>
            </div>
          </div>
        }
        onSubmit={handleSubmitForm}
        onReset={() => {
          setFormData(DEFAULT_FORM);
          setFormErrors({});
          setFormResetKey((key) => key + 1);
        }}
        isSubmitting={createMutation.isPending}
      />

      <div className="bg-white rounded-[8px] border border-[#E2E8F0] px-4 sm:px-5 min-[1680px]:px-6 pt-3.5 min-[1680px]:pt-5 pb-4 min-[1680px]:pb-6 shadow-xs space-y-4 min-[1680px]:space-y-6 relative overflow-hidden">
        <div className="absolute left-0 top-[16px] min-[1680px]:top-[24px] w-[4px] h-5 min-[1680px]:h-6 bg-[#064343] rounded-none" />

        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
          <div>
            <h2 className="text-[17px] min-[1680px]:text-[20px] font-bold text-[#011010] leading-none tracking-[-0.025em]">
              {mode === 'admin' ? 'Danh sách chứng chỉ PT' : 'Chứng chỉ của tôi'}
            </h2>
            <p className="text-[12.5px] min-[1680px]:text-[13px] text-[#64748B] mt-1 font-normal">
              {mode === 'admin'
                ? 'Theo dõi, xét duyệt và quản lý chứng chỉ hành nghề của đội ngũ PT'
                : 'Quản lý chứng chỉ đã nộp và theo dõi trạng thái phê duyệt công khai'}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center justify-end gap-2.5 w-full xl:w-auto">
            <div className="relative w-full sm:w-[220px] min-[1680px]:w-[250px] h-[40px] min-[1680px]:h-[48px] px-3 bg-slate-50 border border-slate-200 rounded-[8px] flex items-center focus-within:bg-white focus-within:border-[#064343] focus-within:ring-1 focus-within:ring-[#064343] shrink-0">
              <Search className="w-4 h-4 min-[1680px]:w-5 min-[1680px]:h-5 text-[#697586] mr-2 shrink-0 stroke-[2.2]" />
              <input
                type="text"
                value={localSearch}
                onChange={(event) => setLocalSearch(event.target.value)}
                placeholder={
                  mode === 'admin'
                    ? 'Tìm chứng chỉ, tên PT, số hiệu...'
                    : 'Tìm tên chứng chỉ, tổ chức cấp...'
                }
                className="w-full bg-transparent text-[13px] min-[1680px]:text-[14px] text-[#202939] placeholder:text-[#697586] outline-none"
              />
              {localSearch && (
                <button
                  type="button"
                  onClick={() => {
                    setLocalSearch('');
                    setSearch('');
                    setPageIndex(1);
                  }}
                  className="text-[#697586] hover:text-[#202939] p-0.5 cursor-pointer ml-1"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            {mode === 'admin' && (
              <Select
                value={trainerFilter}
                onValueChange={(value) => {
                  setTrainerFilter(value);
                  setPageIndex(1);
                }}
              >
                <SelectTrigger className="w-full sm:w-[175px] h-[40px] min-[1680px]:h-[48px] px-3 bg-slate-50 border border-slate-200 rounded-[8px] text-[13px] min-[1680px]:text-[14px] text-[#2F3D50]">
                  <SelectValue placeholder="Huấn luyện viên" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">Tất cả PT</SelectItem>
                  {trainers.map((trainer) => (
                    <SelectItem key={trainer.id} value={trainer.id}>
                      {trainer.fullName}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}

            <Select
              value={typeFilter}
              onValueChange={(value) => {
                setTypeFilter(value);
                setPageIndex(1);
              }}
            >
              <SelectTrigger className="w-full sm:w-[180px] h-[40px] min-[1680px]:h-[48px] px-3 bg-slate-50 border border-slate-200 rounded-[8px] text-[13px] min-[1680px]:text-[14px] text-[#2F3D50]">
                <SelectValue placeholder="Loại chứng chỉ" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Tất cả loại</SelectItem>
                {TRAINER_DOCUMENT_TYPE_OPTIONS.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select
              value={statusFilter}
              onValueChange={(value) => {
                setStatusFilter(value);
                setPageIndex(1);
              }}
            >
              <SelectTrigger className="w-full sm:w-[155px] h-[40px] min-[1680px]:h-[48px] px-3 bg-slate-50 border border-slate-200 rounded-[8px] text-[13px] min-[1680px]:text-[14px] text-[#2F3D50]">
                <SelectValue placeholder="Trạng thái" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Tất cả trạng thái</SelectItem>
                <SelectItem value="PENDING">Chờ duyệt</SelectItem>
                <SelectItem value="VERIFIED">Đã duyệt</SelectItem>
                <SelectItem value="REJECTED">Từ chối</SelectItem>
              </SelectContent>
            </Select>

            {hasFilter && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="h-[40px] min-[1680px]:h-[48px] px-3.5 bg-white border border-[#E2E8F0] active:scale-[0.98] text-[13px] font-normal text-[#EE464C] rounded-[8px] flex items-center justify-center gap-2 cursor-pointer shrink-0"
              >
                <TrashBinIcon className="w-4 h-4" color="#EE464C" />
                <span>Xóa bộ lọc</span>
              </button>
            )}
          </div>
        </div>

        {isError ? (
          <ConnectionErrorState onRetry={() => refetch()} />
        ) : (
          <>
            <TrainerDocumentTable
              mode={mode}
              items={items}
              isLoading={isLoading}
              pageIndex={pageIndex}
              pageSize={pageSize}
              hasFilter={hasFilter}
              onClearFilter={handleResetFilters}
              onView={(item) => setSelectedItem(item)}
              onDelete={(item) => setDeleteTarget(item)}
            />

            <ViolationPagination
              pageIndex={pageIndex}
              pageSize={pageSize}
              totalCount={totalCount}
              totalPages={totalPages}
              hasPreviousPage={pageIndex > 1}
              hasNextPage={pageIndex < totalPages}
              onPageChange={(nextPage) => setPageIndex(nextPage)}
              onPageSizeChange={(nextSize) => {
                setPageSize(nextSize);
                setPageIndex(1);
              }}
            />
          </>
        )}
      </div>

      <TrainerDocumentDetailSlidePanel
        key={selectedItem?.id ?? 'empty'}
        mode={mode}
        isOpen={Boolean(selectedItem)}
        onClose={() => setSelectedItem(null)}
        documentItem={selectedItem}
        onSuccessFeedback={(msg) => showToast('success', msg)}
        onErrorFeedback={(msg) => showToast('error', msg)}
      />

      {deleteTarget && (
        <ConfirmDialog
          isOpen
          onClose={() => !deleteMutation.isPending && setDeleteTarget(null)}
          onConfirm={() => deleteMutation.mutate(deleteTarget.id)}
          type="danger"
          size="sm"
          title="Xóa chứng chỉ"
          description={
            <span>
              Bạn có chắc muốn xóa chứng chỉ{' '}
              <strong className="font-semibold text-[#064343]">{deleteTarget.documentName}</strong>?
            </span>
          }
          cancelText="Hủy"
          confirmText="Xóa"
          isLoading={deleteMutation.isPending}
        />
      )}
    </div>
  );
}
