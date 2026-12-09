'use client';

import React, { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Loader2, X } from 'lucide-react';
import { Badge, SquareCheckIcon, Tabs, TrashBinIcon } from '@/components/ui';
import { memberViolationService } from '@/lib/api';
import { getErrorMessage } from '@/lib/utils/error-helper';
import {
  getMemberViolationReviewAlertMessage,
  getRecommendedMemberViolationPolicy,
  MEMBER_VIOLATION_STATUS_META,
  type MemberViolationSummaryItem,
} from '@/types/memberViolation';
import {
  MemberViolationInfoSections,
  type MemberViolationDetailTab,
} from './detail/MemberViolationInfoSections';
import {
  MemberViolationReviewDialog,
  type ReviewDialogAction,
} from './detail/MemberViolationReviewDialog';

const DETAIL_TABS: Array<{ id: MemberViolationDetailTab; label: string }> = [
  { id: 'info', label: 'Thông tin vi phạm' },
  { id: 'approval', label: 'Kết quả phê duyệt' },
];

interface MemberViolationDetailSlidePanelProps {
  isOpen: boolean;
  onClose: () => void;
  violation: MemberViolationSummaryItem | null;
  canReview?: boolean;
  onSuccessFeedback?: (msg: string) => void;
  onErrorFeedback?: (msg: string) => void;
}

export function MemberViolationDetailSlidePanel({
  isOpen,
  onClose,
  violation,
  canReview = false,
  onSuccessFeedback,
  onErrorFeedback,
}: MemberViolationDetailSlidePanelProps) {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<MemberViolationDetailTab>('info');
  const [reviewDialogAction, setReviewDialogAction] = useState<ReviewDialogAction>(null);

  const handleClose = () => {
    setActiveTab('info');
    setReviewDialogAction(null);
    onClose();
  };

  const { data: detailData } = useQuery({
    queryKey: ['member-violation-detail', violation?.id],
    queryFn: async () => {
      if (!violation?.id) return null;
      const res = await memberViolationService.getMemberViolationById(violation.id);
      return res.data;
    },
    enabled: isOpen && Boolean(violation?.id),
    staleTime: 20000,
  });

  const effectiveApprovedCount =
    detailData?.approvedViolationsCount ?? violation?.approvedViolationsCount ?? 0;

  const recommendation = useMemo(
    () => getRecommendedMemberViolationPolicy(effectiveApprovedCount),
    [effectiveApprovedCount]
  );

  const reviewMutation = useMutation({
    mutationFn: (payload: { approve: boolean; suspensionDays: number | null }) =>
      memberViolationService.reviewMemberViolation(violation!.id, {
        approve: payload.approve,
        appliedPolicy: payload.approve ? recommendation.policy : undefined,
        suspensionDays: payload.approve && recommendation.policy === 'SUSPEND' ? payload.suspensionDays : null,
        reviewNote: null,
      }),
    onSuccess: (res, variables) => {
      queryClient.invalidateQueries({ queryKey: ['member-violations-list'] });
      queryClient.invalidateQueries({ queryKey: ['member-violations-pending-badge'] });
      queryClient.invalidateQueries({ queryKey: ['member-violations-members-lookup'] });
      queryClient.invalidateQueries({ queryKey: ['member-violation-detail', violation?.id] });
      queryClient.invalidateQueries({ queryKey: ['admin-member-violations'] });
      queryClient.invalidateQueries({ queryKey: ['admin-member-packages'] });
      queryClient.invalidateQueries({ queryKey: ['admin-member', violation?.memberId] });
      queryClient.invalidateQueries({ queryKey: ['admin-members'] });
      queryClient.invalidateQueries({ queryKey: ['admin-penalty-rules'] });
      queryClient.invalidateQueries({ queryKey: ['staff-active-penalty-rules'] });
      setReviewDialogAction(null);
      onSuccessFeedback?.(
        getMemberViolationReviewAlertMessage(
          variables.approve,
          res.data?.appliedPolicy ?? recommendation.policy,
          res.data?.suspensionDays ?? variables.suspensionDays
        )
      );
      handleClose();
    },
    onError: (err) => {
      setReviewDialogAction(null);
      onErrorFeedback?.(getErrorMessage(err));
    },
  });

  if (!isOpen || !violation) return null;

  const item = detailData ?? violation;
  const statusMeta = MEMBER_VIOLATION_STATUS_META[(item.status || '').toUpperCase()] ?? {
    label: item.status,
    variant: 'warning' as const,
  };
  const isPending = (item.status || '').toUpperCase() === 'PENDING';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Chi tiết vi phạm hội viên"
      className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-[1px] animate-in fade-in duration-200"
      onClick={handleClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:w-[620px] min-[1680px]:w-[700px] max-w-full bg-white h-full shadow-[0px_25px_50px_-12px_rgba(0,0,0,0.25)] border-l border-[#E2E8F0] flex flex-col overflow-hidden animate-in slide-in-from-right duration-300"
      >
        <div className="pt-4 pb-3 min-[1680px]:pt-6 min-[1680px]:pb-4 pr-4 sm:pr-6 pl-0 flex flex-wrap items-center justify-between gap-2.5 sm:gap-3 shrink-0 bg-white border-b border-[#F1F5F9]">
          <div className="flex items-center min-h-[24px] min-[1680px]:min-h-[28px] border-l-[4px] border-[#064343] pl-4 min-[1680px]:pl-5 min-w-0">
            <h2 className="text-[17px] min-[1680px]:text-[22px] font-bold text-[#011010] leading-tight tracking-[-0.025em] py-0.5">
              Chi tiết vi phạm hội viên
            </h2>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-4 shrink-0">
            <div className="flex items-center gap-2">
              <span className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#64748B] hidden sm:inline">
                Trạng thái:
              </span>
              <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
            </div>

            <div className="w-[1px] h-4 bg-[#E2E8F0]" />

            <button
              type="button"
              onClick={handleClose}
              className="w-8 h-8 rounded-full bg-[#F5F5F5] hover:bg-[#E5E5E5] text-[#525252] flex items-center justify-center transition-colors cursor-pointer ml-1"
              aria-label="Đóng"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="px-4 sm:px-5 min-[1680px]:px-6 py-3 min-[1680px]:py-4 shrink-0 bg-white border-b border-[#F1F5F9]">
          <Tabs
            tabs={DETAIL_TABS}
            activeTab={activeTab}
            onChange={(tab) => setActiveTab(tab)}
            className="gap-1.5 min-[1680px]:gap-2"
          />
        </div>

        <div className="flex-1 overflow-y-auto px-4 sm:px-5 min-[1680px]:px-6 py-4 min-[1680px]:py-5 space-y-4 min-[1680px]:space-y-6">
          <MemberViolationInfoSections
            item={item}
            isPending={isPending}
            activeTab={activeTab}
            onNavigateMember={handleClose}
          />
        </div>

        <div className="min-h-[60px] min-[1680px]:min-h-[68px] py-2.5 min-[1680px]:py-3 px-4 sm:px-6 bg-[#F8FAFC] border-t border-[#E2E8F0] flex flex-wrap items-center justify-end gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleClose}
            className="h-[36px] min-[1680px]:h-[40px] px-4 bg-white border border-[#E2E8F0] rounded-[10px] text-[12.5px] min-[1680px]:text-[13px] font-medium text-[#202939] hover:bg-slate-50 transition-colors cursor-pointer"
          >
            Đóng
          </button>

          {canReview && isPending && (
            <>
              <button
                type="button"
                disabled={reviewMutation.isPending}
                onClick={() => setReviewDialogAction('reject')}
                className="h-[36px] min-[1680px]:h-[40px] px-3.5 min-[1680px]:px-4 bg-white border border-rose-200 text-[#EE464C] hover:bg-rose-50 rounded-[10px] text-[12.5px] min-[1680px]:text-[13px] font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
              >
                <TrashBinIcon className="w-4 h-4 shrink-0" color="#EE464C" />
                <span>Từ chối</span>
              </button>

              <button
                type="button"
                disabled={reviewMutation.isPending}
                onClick={() => setReviewDialogAction('approve')}
                className="h-[36px] min-[1680px]:h-[40px] px-3.5 min-[1680px]:px-4 bg-[#064343] hover:bg-[#053737] text-white rounded-[10px] text-[12.5px] min-[1680px]:text-[13px] font-normal inline-flex items-center gap-1.5 shadow-[0px_1px_2px_rgba(0,0,0,0.05)] transition-colors cursor-pointer disabled:opacity-50"
              >
                {reviewMutation.isPending ? (
                  <Loader2 className="w-4 h-4 animate-spin text-white shrink-0" />
                ) : (
                  <SquareCheckIcon className="w-4 h-4 text-white shrink-0" />
                )}
                <span>Phê duyệt</span>
              </button>
            </>
          )}
        </div>
      </div>

      {reviewDialogAction && (
        <MemberViolationReviewDialog
          key={`${item.id}-${reviewDialogAction}`}
          action={reviewDialogAction}
          item={item}
          recommendedPolicy={recommendation.policy}
          offenseNumber={recommendation.offenseNumber}
          isSubmitting={reviewMutation.isPending}
          onClose={() => setReviewDialogAction(null)}
          onConfirmApprove={(days) => reviewMutation.mutate({ approve: true, suspensionDays: days })}
          onConfirmReject={() => reviewMutation.mutate({ approve: false, suspensionDays: null })}
        />
      )}
    </div>
  );
}
