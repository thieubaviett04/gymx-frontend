'use client';

import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Link } from '@/i18n/routing';
import { Check, Loader2, X } from 'lucide-react';
import {
  Badge,
  Button,
  ConfirmDialog,
  InfoItem,
  PopUserPlusIcon,
  Tabs,
  TrashBinIcon,
} from '@/components/ui';
import { consultationService } from '@/lib/api';
import { getErrorMessage } from '@/lib/utils/error-helper';
import {
  CONSULTATION_STATUS_META,
  formatAppointmentDateTime,
  normalizeConsultationStatus,
  resolveConsultationSource,
  type ConsultationRequestItem,
  type ConsultationStatusCode,
} from '@/types/consultation';

interface ConsultationDetailSlidePanelProps {
  isOpen: boolean;
  onClose: () => void;
  consultation: ConsultationRequestItem | null;
  portalRole: 'ADMIN' | 'RECEPTIONIST';
  onSuccessFeedback?: (message: string) => void;
  onErrorFeedback?: (message: string) => void;
}

type ConsultationDetailTab = 'general' | 'handling';

const PENDING_TABS: Array<{ id: ConsultationDetailTab; label: string }> = [
  { id: 'general', label: 'Thông tin chung' },
];

const PROCESSED_TABS: Array<{ id: ConsultationDetailTab; label: string }> = [
  { id: 'general', label: 'Thông tin chung' },
  { id: 'handling', label: 'Thông tin xử lý' },
];

function formatDateTime(dateStr?: string | null): string {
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

export function ConsultationDetailSlidePanel({
  isOpen,
  onClose,
  consultation,
  portalRole,
  onSuccessFeedback,
  onErrorFeedback,
}: ConsultationDetailSlidePanelProps) {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<ConsultationDetailTab>('general');
  const [rejectConfirmOpen, setRejectConfirmOpen] = useState(false);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);

  useEffect(() => {
    setActiveTab('general');
    if (!isOpen) {
      setRejectConfirmOpen(false);
      setDeleteConfirmOpen(false);
    }
  }, [isOpen, consultation?.id]);

  useEffect(() => {
    if (!isOpen) return;
    const handleEsc = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !rejectConfirmOpen && !deleteConfirmOpen) onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isOpen, rejectConfirmOpen, deleteConfirmOpen, onClose]);

  const updateStatusMutation = useMutation({
    mutationFn: (nextStatus: ConsultationStatusCode) => {
      if (!consultation) {
        return Promise.reject(new Error('Không tìm thấy yêu cầu tư vấn'));
      }
      return consultationService.updateStatus(consultation.id, { status: nextStatus });
    },
    onSuccess: (response, nextStatus) => {
      setRejectConfirmOpen(false);
      void queryClient.invalidateQueries({ queryKey: ['consultations-list'] });
      const emailSent = Boolean(response?.data?.emailNotificationSent);
      const feedback =
        nextStatus === 'CONFIRMED'
          ? emailSent
            ? 'Đã xác nhận lịch hẹn và gửi email thông báo tới khách hàng.'
            : 'Đã xác nhận lịch hẹn tư vấn.'
          : emailSent
            ? 'Đã từ chối lịch hẹn và gửi email thông báo tới khách hàng.'
            : 'Đã từ chối lịch hẹn tư vấn.';
      onSuccessFeedback?.(feedback);
      onClose();
    },
    onError: (error: unknown) => {
      setRejectConfirmOpen(false);
      onErrorFeedback?.(getErrorMessage(error) || 'Không thể cập nhật trạng thái lịch hẹn.');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: () => {
      if (!consultation) {
        return Promise.reject(new Error('Không tìm thấy lịch hẹn tư vấn'));
      }
      return consultationService.delete(consultation.id);
    },
    onSuccess: () => {
      setDeleteConfirmOpen(false);
      void queryClient.invalidateQueries({ queryKey: ['consultations-list'] });
      onSuccessFeedback?.('Đã xóa lịch hẹn tư vấn.');
      onClose();
    },
    onError: (error: unknown) => {
      setDeleteConfirmOpen(false);
      onErrorFeedback?.(getErrorMessage(error) || 'Không thể xóa lịch hẹn tư vấn.');
    },
  });

  if (!isOpen || !consultation || typeof document === 'undefined') {
    return null;
  }

  const normalizedStatus = normalizeConsultationStatus(consultation.status);
  const badgeMeta = CONSULTATION_STATUS_META[normalizedStatus];
  const sourceInfo = resolveConsultationSource(consultation.source, consultation.note);
  const basePath = portalRole === 'RECEPTIONIST' ? '/receptionist' : '/admin';
  const queryParams = new URLSearchParams();
  queryParams.set('fullName', consultation.fullName);
  queryParams.set('phone', consultation.phoneNumber);
  if (consultation.email) {
    queryParams.set('email', consultation.email);
  }
  queryParams.set('customerSource', sourceInfo.sourceCode);
  const createMemberHref = `${basePath}/members/create?${queryParams.toString()}`;

  const isPending = normalizedStatus === 'PENDING';
  const isConfirmed = normalizedStatus === 'CONFIRMED';
  const isRejected = normalizedStatus === 'REJECTED';
  const tabs = isPending ? PENDING_TABS : PROCESSED_TABS;
  const currentTab: ConsultationDetailTab = isPending ? 'general' : activeTab;

  return createPortal(
    <>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Chi tiết lịch hẹn tư vấn"
        className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-[1px] animate-in fade-in duration-200 font-sans"
        onClick={(event) => {
          if (event.target === event.currentTarget) onClose();
        }}
      >
        <div
          onClick={(event) => event.stopPropagation()}
          className="w-full sm:w-[680px] min-[1680px]:w-[760px] max-w-full bg-white h-full shadow-[0px_25px_50px_-12px_rgba(0,0,0,0.25)] border-l border-[#E2E8F0] flex flex-col overflow-hidden animate-in slide-in-from-right duration-300"
        >
          <div className="pt-4 pb-3 min-[1680px]:pt-6 min-[1680px]:pb-4 pr-4 sm:pr-6 pl-0 flex flex-wrap items-center justify-between gap-2.5 sm:gap-4 shrink-0 bg-white border-b border-[#F1F5F9]">
            <div className="flex items-center min-h-[24px] min-[1680px]:min-h-[28px] border-l-[4px] border-[#064343] pl-4 min-[1680px]:pl-5 min-w-0">
              <h2 className="text-[17px] min-[1680px]:text-[22px] font-bold text-[#011010] leading-snug tracking-[-0.025em] truncate">
                Chi tiết lịch hẹn tư vấn
              </h2>
            </div>

            <div className="flex items-center gap-2.5 sm:gap-4 shrink-0 ml-auto">
              <div className="flex items-center gap-2">
                <span className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#64748B] hidden sm:inline">
                  Trạng thái:
                </span>
                <Badge variant={badgeMeta.badgeVariant}>{badgeMeta.label}</Badge>
              </div>

              <div className="hidden sm:block w-[1px] h-4 bg-[#E2E8F0]" />

              <button
                type="button"
                onClick={onClose}
                className="w-8 h-8 rounded-full bg-[#F5F5F5] hover:bg-[#E5E5E5] text-[#525252] flex items-center justify-center transition-colors cursor-pointer ml-1"
                aria-label="Đóng"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="px-4 sm:px-5 min-[1680px]:px-6 py-3 min-[1680px]:py-5 shrink-0 bg-white">
            <Tabs
              tabs={tabs}
              activeTab={currentTab}
              onChange={(tab) => setActiveTab(tab as ConsultationDetailTab)}
              className="gap-1.5 min-[1680px]:gap-2"
            />
          </div>

          <div className="flex-1 overflow-y-auto px-4 sm:px-5 min-[1680px]:px-6 pt-1 pb-6 min-[1680px]:pb-8 space-y-5 min-[1680px]:space-y-7">
            {currentTab === 'general' ? (
              <>
                <div className="bg-white">
                  <div className="border-b border-[#F1F5F9] pb-1.5 min-[1680px]:pb-2 mb-3.5 min-[1680px]:mb-4">
                    <h4 className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#011010] tracking-[-0.0074em] uppercase">
                      THÔNG TIN KHÁCH HÀNG
                    </h4>
                  </div>
                  <div className="px-2 sm:px-4 min-[1680px]:px-5 grid grid-cols-1 sm:grid-cols-3 gap-x-5 min-[1680px]:gap-x-8 gap-y-3.5 min-[1680px]:gap-y-5">
                    <InfoItem label="Họ và tên" value={consultation.fullName} />
                    <InfoItem label="Số điện thoại" value={consultation.phoneNumber} isHighlight />
                    <InfoItem label="Email" value={consultation.email || 'Chưa cung cấp'} />
                    <InfoItem label="Mã lịch hẹn" value={consultation.requestCode} isHighlight />
                    <InfoItem label="Nguồn đặt lịch" value={sourceInfo.sourceLabel} />
                    <InfoItem label="Thời điểm gửi" value={formatDateTime(consultation.createdDate)} />
                  </div>
                </div>

                <div className="bg-white">
                  <div className="border-b border-[#F1F5F9] pb-1.5 min-[1680px]:pb-2 mb-3.5 min-[1680px]:mb-4">
                    <h4 className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#011010] tracking-[-0.0074em] uppercase">
                      NHU CẦU QUAN TÂM
                    </h4>
                  </div>
                  <div className="px-2 sm:px-4 min-[1680px]:px-5 grid grid-cols-1 sm:grid-cols-3 gap-x-5 min-[1680px]:gap-x-8 gap-y-3.5 min-[1680px]:gap-y-5">
                    <InfoItem
                      label="Gói tập quan tâm"
                      value={consultation.interestedPackageName || 'Chưa xác định'}
                    />
                    <InfoItem
                      label="Huấn luyện viên quan tâm"
                      value={consultation.interestedTrainerName || 'Chưa chọn'}
                    />
                    <InfoItem
                      label="Ngày giờ hẹn"
                      value={formatAppointmentDateTime(consultation.appointmentAt)}
                      isHighlight
                    />
                    <InfoItem
                      label="Ghi chú từ khách hàng"
                      value={sourceInfo.cleanNote || 'Không có ghi chú thêm'}
                      className="sm:col-span-3"
                    />
                  </div>
                </div>
              </>
            ) : (
              <div className="bg-white">
                <div className="border-b border-[#F1F5F9] pb-1.5 min-[1680px]:pb-2 mb-3.5 min-[1680px]:mb-4">
                  <h4 className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#011010] tracking-[-0.0074em] uppercase">
                    THÔNG TIN XỬ LÝ
                  </h4>
                </div>
                <div className="px-2 sm:px-4 min-[1680px]:px-5 grid grid-cols-1 sm:grid-cols-3 gap-x-5 min-[1680px]:gap-x-8 gap-y-3.5 min-[1680px]:gap-y-5">
                  <InfoItem label="Kết quả xử lý" value={badgeMeta.label} isHighlight />
                  <InfoItem label="Nhân viên xử lý" value={consultation.handledByName || '—'} />
                  <InfoItem label="Thời gian xử lý" value={formatDateTime(consultation.handledAt)} />
                  {consultation.staffNote && (
                    <InfoItem
                      label="Ghi chú xử lý"
                      value={consultation.staffNote}
                      className="sm:col-span-3"
                    />
                  )}
                </div>
              </div>
            )}
          </div>

          <div className="min-h-[64px] min-[1680px]:min-h-[68px] py-2.5 min-[1680px]:py-3 px-4 sm:px-6 bg-[#F8FAFC] border-t border-[#E2E8F0] flex flex-nowrap items-center justify-end gap-2.5 min-[1680px]:gap-3 shrink-0">
            {isPending && (
              <>
                <Button
                  type="button"
                  variant="outline"
                  disabled={updateStatusMutation.isPending}
                  onClick={() => setRejectConfirmOpen(true)}
                  className="h-[36px] min-[1680px]:h-[40px] px-3.5 min-[1680px]:px-4 border border-rose-200 bg-white hover:bg-rose-50 hover:border-rose-300 text-rose-600 hover:text-rose-600 text-[12.5px] min-[1680px]:text-[13px] font-normal shadow-none gap-1.5 cursor-pointer"
                >
                  <TrashBinIcon className="w-4 h-4 shrink-0" color="currentColor" />
                  <span>Từ chối</span>
                </Button>

                <Button
                  type="button"
                  variant="secondary"
                  disabled={updateStatusMutation.isPending}
                  onClick={() => updateStatusMutation.mutate('CONFIRMED')}
                  className="h-[36px] min-[1680px]:h-[40px] px-3.5 min-[1680px]:px-4 bg-[#064343] hover:bg-[#053737] text-white text-[12.5px] min-[1680px]:text-[13px] font-normal shadow-none gap-1.5 cursor-pointer"
                >
                  {updateStatusMutation.isPending ? (
                    <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                  ) : (
                    <Check className="w-4 h-4 shrink-0" />
                  )}
                  <span>Xác nhận</span>
                </Button>
              </>
            )}

            {isConfirmed && (
              <>
                <Button
                  type="button"
                  variant="outline"
                  onClick={onClose}
                  className="h-[36px] min-[1680px]:h-[40px] px-4 border border-[#E2E8F0] bg-white hover:bg-slate-50 hover:border-[#CBD5E1] text-[#202939] text-[12.5px] min-[1680px]:text-[13px] font-normal shadow-none cursor-pointer"
                >
                  Đóng
                </Button>

                <Button
                  asChild
                  variant="secondary"
                  className="h-[36px] min-[1680px]:h-[40px] px-3.5 min-[1680px]:px-4 bg-[#064343] hover:bg-[#053737] text-white text-[12.5px] min-[1680px]:text-[13px] font-normal shadow-none gap-1.5"
                >
                  <Link href={createMemberHref} onClick={onClose}>
                    <PopUserPlusIcon className="w-[18px] h-[18px] shrink-0" color="#FFFFFF" />
                    <span>Tạo hội viên</span>
                  </Link>
                </Button>
              </>
            )}

            {isRejected && (
              <>
                <Button
                  type="button"
                  variant="outline"
                  disabled={deleteMutation.isPending}
                  onClick={() => setDeleteConfirmOpen(true)}
                  className="h-[36px] min-[1680px]:h-[40px] px-3.5 min-[1680px]:px-4 border border-rose-200 bg-white hover:bg-rose-50 hover:border-rose-300 text-rose-600 hover:text-rose-600 text-[12.5px] min-[1680px]:text-[13px] font-normal shadow-none gap-1.5 cursor-pointer"
                >
                  <TrashBinIcon className="w-4 h-4 shrink-0" color="currentColor" />
                  <span>Xóa</span>
                </Button>

                <Button
                  type="button"
                  variant="outline"
                  onClick={onClose}
                  className="h-[36px] min-[1680px]:h-[40px] px-4 border border-[#E2E8F0] bg-white hover:bg-slate-50 hover:border-[#CBD5E1] text-[#202939] text-[12.5px] min-[1680px]:text-[13px] font-normal shadow-none cursor-pointer"
                >
                  Đóng
                </Button>
              </>
            )}
          </div>
        </div>
      </div>

      <ConfirmDialog
        isOpen={rejectConfirmOpen}
        size="sm"
        onClose={() => {
          if (!updateStatusMutation.isPending) setRejectConfirmOpen(false);
        }}
        onConfirm={() => updateStatusMutation.mutate('REJECTED')}
        state="delete"
        title="Từ chối lịch hẹn"
        highlightText={consultation.requestCode}
        description="Bạn có chắc chắn muốn từ chối lịch hẹn này không?"
        confirmText="Từ chối"
        cancelText="Quay lại"
        isLoading={updateStatusMutation.isPending}
      />

      <ConfirmDialog
        isOpen={deleteConfirmOpen}
        size="sm"
        onClose={() => {
          if (!deleteMutation.isPending) setDeleteConfirmOpen(false);
        }}
        onConfirm={() => deleteMutation.mutate()}
        state="delete"
        title="Xóa lịch hẹn"
        highlightText={consultation.requestCode}
        description="Bạn có chắc chắn muốn xóa lịch hẹn đã từ chối này không? Hành động này không thể hoàn tác."
        confirmText="Xóa"
        cancelText="Hủy"
        isLoading={deleteMutation.isPending}
      />
    </>,
    document.body,
  );
}
