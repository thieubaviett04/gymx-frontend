'use client';

import React, { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Search, X } from 'lucide-react';
import {
  Alert,
  DatePicker,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui';
import { TrashBinIcon } from '@/components/ui/icons';
import { ConnectionErrorState, useIsDeskReceptionistAccount } from '@/components/shared';
import { ViolationPagination } from '@/components/admin/violations';
import { adminMemberService, memberViolationService } from '@/lib/api';
import { useUiStore } from '@/lib/store/uiStore';
import { cn } from '@/lib/utils';
import { getErrorMessage } from '@/lib/utils/error-helper';
import {
  getMemberViolationCreateAlertMessage,
  type CreateMemberViolationPayload,
  type MemberViolationPolicy,
  type MemberViolationSummaryItem,
} from '@/types/memberViolation';
import {
  MemberViolationConfigCard,
  type MemberViolationFormData,
} from './MemberViolationConfigCard';
import { MemberViolationTable } from './MemberViolationTable';
import { MemberViolationDetailSlidePanel } from './MemberViolationDetailSlidePanel';
import { MemberViolationReviewDialog } from './detail/MemberViolationReviewDialog';

interface MemberViolationBoardProps {
  canCreate?: boolean;
  canReview?: boolean;
  showInlineStats?: boolean;
}

function getLocalCurrentDateString(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate()
  ).padStart(2, '0')}`;
}

function getOccurredAtIso(dateStr: string): string {
  if (!dateStr) return new Date().toISOString();
  const clean = dateStr.includes('T') ? dateStr.split('T')[0] : dateStr;
  const [y, m, d] = clean.split('-').map(Number);
  if (!Number.isNaN(y) && !Number.isNaN(m) && !Number.isNaN(d)) {
    const now = new Date();
    if (y === now.getFullYear() && m === now.getMonth() + 1 && d === now.getDate()) {
      return now.toISOString();
    }
    const candidate = new Date(y, m - 1, d, 8, 0, 0);
    return candidate > now ? now.toISOString() : candidate.toISOString();
  }
  return new Date().toISOString();
}

export function MemberViolationBoard({
  canCreate = true,
  canReview = false,
  showInlineStats = true,
}: MemberViolationBoardProps) {
  const queryClient = useQueryClient();
  const isSidebarOpen = useUiStore((s) => s.isSidebarOpen);
  const isDeskAccount = useIsDeskReceptionistAccount();

  const defaultForm: MemberViolationFormData = {
    memberId: '',
    penaltyRuleId: '',
    fineAmount: 0,
    occurredAt: getLocalCurrentDateString(),
    evidenceUrl: '',
    note: '',
    recordedBy: '',
  };

  const [formData, setFormData] = useState<MemberViolationFormData>(defaultForm);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [formResetKey, setFormResetKey] = useState(0);

  const [localSearch, setLocalSearch] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [pageIndex, setPageIndex] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [selectedItem, setSelectedItem] = useState<MemberViolationSummaryItem | null>(null);
  const [pendingAdminCreate, setPendingAdminCreate] = useState<{
    payload: CreateMemberViolationPayload;
    memberName: string;
    policy: MemberViolationPolicy;
    offenseNumber: number;
  } | null>(null);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  React.useEffect(() => {
    const t = setTimeout(() => {
      if (localSearch !== search) {
        setSearch(localSearch);
        setPageIndex(1);
      }
    }, 300);
    return () => clearTimeout(t);
  }, [localSearch, search]);

  const showToast = (type: 'success' | 'error', message: string) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 4500);
  };

  const { data: membersRes } = useQuery({
    queryKey: ['member-violations-members-lookup'],
    queryFn: () => adminMemberService.list({ pageIndex: 1, pageSize: 100 }),
    enabled: canCreate,
    staleTime: 0,
    refetchOnMount: 'always',
    refetchOnWindowFocus: true,
  });

  const { data: rulesRes } = useQuery({
    queryKey: ['member-violations-rules-lookup'],
    queryFn: () => memberViolationService.getMemberPenaltyRulesLookup(),
    enabled: canCreate,
    staleTime: 0,
    refetchOnMount: 'always',
    refetchOnWindowFocus: true,
  });

  const {
    data: listRes,
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: [
      'member-violations-list',
      { search, statusFilter, fromDate, toDate, pageIndex, pageSize },
    ],
    queryFn: () =>
      memberViolationService.getMemberViolations({
        search: search.trim() || undefined,
        status: statusFilter !== 'ALL' ? statusFilter : undefined,
        fromDate: fromDate || undefined,
        toDate: toDate || undefined,
        pageIndex,
        pageSize,
      }),
  });

  const createMutation = useMutation({
    mutationFn: memberViolationService.createMemberViolation,
    onSuccess: (res, variables) => {
      queryClient.invalidateQueries({ queryKey: ['member-violations-list'] });
      queryClient.invalidateQueries({ queryKey: ['member-violations-pending-badge'] });
      queryClient.invalidateQueries({ queryKey: ['member-violations-members-lookup'] });
      queryClient.invalidateQueries({ queryKey: ['admin-member-violations'] });
      queryClient.invalidateQueries({ queryKey: ['admin-members'] });
      queryClient.invalidateQueries({ queryKey: ['admin-member', variables.memberId] });
      queryClient.invalidateQueries({ queryKey: ['admin-member-packages', variables.memberId] });
      queryClient.invalidateQueries({ queryKey: ['admin-member-packages'] });
      queryClient.invalidateQueries({ queryKey: ['admin-penalty-rules'] });
      queryClient.invalidateQueries({ queryKey: ['staff-active-penalty-rules'] });
      setPendingAdminCreate(null);
      setFormData(defaultForm);
      setFormErrors({});
      setFormResetKey((k) => k + 1);
      showToast(
        'success',
        getMemberViolationCreateAlertMessage(
          res.data?.approvedViolationsCount,
          canReview,
          res.data?.appliedPolicy,
          res.data?.suspensionDays ?? variables.suspensionDays
        )
      );
    },
    onError: (err) => {
      setPendingAdminCreate(null);
      showToast('error', getErrorMessage(err));
    },
  });

  const handleSubmitForm = (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: Record<string, string> = {};
    if (!formData.memberId) nextErrors.memberId = 'Vui lòng chọn hội viên vi phạm.';
    if (!formData.penaltyRuleId) nextErrors.penaltyRuleId = 'Vui lòng chọn quy định vi phạm.';
    if (!formData.occurredAt) nextErrors.occurredAt = 'Vui lòng chọn ngày xảy ra.';
    if (isDeskAccount && !formData.recordedBy) {
      nextErrors.recordedBy = 'Vui lòng chọn người ghi nhận.';
    }
    if (Object.keys(nextErrors).length > 0) {
      setFormErrors(nextErrors);
      return;
    }

    const basePayload: CreateMemberViolationPayload = {
      memberId: formData.memberId,
      penaltyRuleId: formData.penaltyRuleId,
      occurredAt: getOccurredAtIso(formData.occurredAt),
      evidenceUrl: formData.evidenceUrl.trim() || null,
      note: formData.note.trim() || null,
      recordedBy: formData.recordedBy || null,
    };

    if (canReview) {
      const targetMember = (membersRes?.data?.items ?? []).find((m) => m.id === formData.memberId);
      const nextPolicy = ((targetMember?.suggestedViolationPolicy || 'WARNING').toUpperCase() ||
        'WARNING') as MemberViolationPolicy;
      const nextOffenseNumber =
        targetMember?.nextViolationCount ?? (targetMember?.violationCount ?? 0) + 1;

      if (nextPolicy === 'SUSPEND' || nextPolicy === 'BAN') {
        setPendingAdminCreate({
          payload: basePayload,
          memberName: targetMember?.fullName || 'hội viên',
          policy: nextPolicy,
          offenseNumber: nextOffenseNumber,
        });
        return;
      }
    }

    createMutation.mutate(basePayload);
  };

  const pagedData = listRes?.data;
  const items = useMemo(() => pagedData?.items ?? [], [pagedData?.items]);
  const totalCount = pagedData?.totalCount ?? 0;
  const totalPages = Math.max(1, pagedData?.totalPages ?? Math.ceil(totalCount / pageSize));

  const pendingCount = useMemo(
    () => items.filter((item) => (item.status || '').toUpperCase() === 'PENDING').length,
    [items]
  );
  const approvedCount = useMemo(
    () => items.filter((item) => (item.status || '').toUpperCase() === 'APPROVED').length,
    [items]
  );

  const hasFilter = Boolean(localSearch.trim() || statusFilter !== 'ALL' || fromDate || toDate);

  const handleResetFilters = () => {
    setLocalSearch('');
    setSearch('');
    setStatusFilter('ALL');
    setFromDate('');
    setToDate('');
    setPageIndex(1);
  };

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

      {canCreate && (
        <MemberViolationConfigCard
          key={formResetKey}
          formData={formData}
          onChangeField={(field, val) => setFormData((prev) => ({ ...prev, [field]: val }))}
          members={membersRes?.data?.items ?? []}
          penaltyRules={rulesRes?.data ?? []}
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
            showInlineStats ? (
              <div className="flex flex-wrap items-center gap-x-[18px] gap-y-2">
                <div className="flex items-center gap-2">
                  <span className="text-[13px] font-medium text-[#64748B] leading-none">
                    Chờ duyệt
                  </span>
                  <span className="text-[13px] font-semibold text-[#011010] leading-none tabular-nums">
                    {pendingCount < 10 ? `0${pendingCount}` : pendingCount}
                  </span>
                </div>
                <div className="w-[1px] h-4 bg-[#E2E8F0] shrink-0" />
                <div className="flex items-center gap-2">
                  <span className="text-[13px] font-medium text-[#64748B] leading-none">
                    Đã duyệt
                  </span>
                  <span className="text-[13px] font-semibold text-[#011010] leading-none tabular-nums">
                    {approvedCount < 10 ? `0${approvedCount}` : approvedCount}
                  </span>
                </div>
                <div className="w-[1px] h-4 bg-[#E2E8F0] shrink-0" />
                <div className="flex items-center gap-2">
                  <span className="text-[13px] font-medium text-[#64748B] leading-none">
                    Tổng biên bản
                  </span>
                  <span className="text-[13px] font-semibold text-[#011010] leading-none tabular-nums">
                    {totalCount < 10 ? `0${totalCount}` : totalCount}
                  </span>
                </div>
              </div>
            ) : undefined
          }
          onSubmit={handleSubmitForm}
          onReset={() => {
            setFormData(defaultForm);
            setFormErrors({});
            setFormResetKey((k) => k + 1);
          }}
          isSubmitting={createMutation.isPending}
          submitLabel={canReview ? 'Ghi nhận vi phạm' : 'Gửi ghi nhận'}
        />
      )}

      {/* List Card */}
      <div className="bg-white rounded-[8px] border border-[#E2E8F0] px-4 sm:px-5 min-[1680px]:px-6 pt-3.5 min-[1680px]:pt-5 pb-4 min-[1680px]:pb-6 shadow-xs space-y-4 min-[1680px]:space-y-6 relative overflow-hidden">
        <div className="absolute left-0 top-[16px] min-[1680px]:top-[24px] w-[4px] h-5 min-[1680px]:h-6 bg-[#064343] rounded-none" />

        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
          <div>
            <h2 className="text-[17px] min-[1680px]:text-[20px] font-bold text-[#011010] leading-none tracking-[-0.025em]">
              Danh sách vi phạm hội viên
            </h2>
            <p className="text-[12.5px] min-[1680px]:text-[13px] text-[#64748B] mt-1 font-normal">
              {canReview
                ? 'Theo dõi và xét duyệt các biên bản vi phạm của hội viên'
                : 'Theo dõi trạng thái xử lý biên bản vi phạm của hội viên'}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center justify-end gap-2.5 w-full xl:w-auto">
            <div className="relative w-full sm:w-[210px] min-[1680px]:w-[250px] h-[40px] min-[1680px]:h-[48px] px-3 bg-slate-50 border border-slate-200 rounded-[8px] flex items-center focus-within:bg-white focus-within:border-[#064343] focus-within:ring-1 focus-within:ring-[#064343] shrink-0">
              <Search className="w-4 h-4 min-[1680px]:w-5 min-[1680px]:h-5 text-[#697586] mr-2 shrink-0 stroke-[2.2]" />
              <input
                type="text"
                value={localSearch}
                onChange={(e) => setLocalSearch(e.target.value)}
                placeholder="Tìm mã biên bản, tên/mã HV..."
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

            <div className="w-full sm:w-[146px] shrink-0">
              <DatePicker
                value={fromDate}
                onChange={(val) => {
                  setFromDate(val);
                  if (val && toDate && val > toDate) setToDate(val);
                  setPageIndex(1);
                }}
                placeholder="Từ ngày"
                className="h-[40px] min-[1680px]:h-[48px] bg-slate-50 border-slate-200 rounded-[8px] text-[13px] min-[1680px]:text-[14px]"
              />
            </div>

            <div className="w-full sm:w-[146px] shrink-0">
              <DatePicker
                value={toDate}
                onChange={(val) => {
                  setToDate(val);
                  if (val && fromDate && val < fromDate) setFromDate(val);
                  setPageIndex(1);
                }}
                placeholder="Đến ngày"
                className="h-[40px] min-[1680px]:h-[48px] bg-slate-50 border-slate-200 rounded-[8px] text-[13px] min-[1680px]:text-[14px]"
              />
            </div>

            <Select
              value={statusFilter}
              onValueChange={(val) => {
                setStatusFilter(val);
                setPageIndex(1);
              }}
            >
              <SelectTrigger className="w-full sm:w-[155px] h-[40px] min-[1680px]:h-[48px] px-3 bg-slate-50 border border-slate-200 rounded-[8px] text-[13px] min-[1680px]:text-[14px] text-[#2F3D50]">
                <SelectValue placeholder="Trạng thái" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Tất cả trạng thái</SelectItem>
                <SelectItem value="PENDING">Chờ duyệt</SelectItem>
                <SelectItem value="APPROVED">Đã duyệt</SelectItem>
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
            <MemberViolationTable
              items={items}
              isLoading={isLoading}
              pageIndex={pageIndex}
              pageSize={pageSize}
              hasFilter={hasFilter}
              onClearFilter={handleResetFilters}
              onView={(item) => setSelectedItem(item)}
            />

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
          </>
        )}
      </div>

      <MemberViolationDetailSlidePanel
        key={selectedItem?.id ?? 'empty'}
        isOpen={Boolean(selectedItem)}
        onClose={() => setSelectedItem(null)}
        violation={selectedItem}
        canReview={canReview}
        onSuccessFeedback={(msg) => showToast('success', msg)}
        onErrorFeedback={(msg) => showToast('error', msg)}
      />

      {pendingAdminCreate && (
        <MemberViolationReviewDialog
          key={`admin-create-${pendingAdminCreate.payload.memberId}-${pendingAdminCreate.policy}`}
          action="approve"
          item={{ memberName: pendingAdminCreate.memberName }}
          recommendedPolicy={pendingAdminCreate.policy}
          offenseNumber={pendingAdminCreate.offenseNumber}
          isSubmitting={createMutation.isPending}
          approveButtonLabel="Ghi nhận"
          onClose={() => setPendingAdminCreate(null)}
          onConfirmApprove={(days) =>
            createMutation.mutate({
              ...pendingAdminCreate.payload,
              suspensionDays: pendingAdminCreate.policy === 'SUSPEND' ? days : null,
            })
          }
          onConfirmReject={() => setPendingAdminCreate(null)}
        />
      )}
    </div>
  );
}

export default MemberViolationBoard;
