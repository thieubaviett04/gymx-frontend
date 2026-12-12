'use client';

import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ExternalLink, Loader2, X } from 'lucide-react';
import {
  Badge,
  ConfirmDialog,
  Dialog,
  EditPencilIcon,
  InfoItem,
  Input,
  Tabs,
  TrashBinIcon,
} from '@/components/ui';
import { trainerService } from '@/lib/api';
import { getMediaUrl } from '@/lib/utils';
import { getErrorMessage } from '@/lib/utils/error-helper';
import {
  TRAINER_DOCUMENT_STATUS_META,
  type TrainerDocumentItem,
} from '@/types/trainer';

type CertificateDetailTab = 'info' | 'attachment' | 'approval';

const DETAIL_TABS: Array<{ id: CertificateDetailTab; label: string }> = [
  { id: 'info', label: 'Thông tin chứng chỉ' },
  { id: 'attachment', label: 'Tệp đính kèm' },
  { id: 'approval', label: 'Kết quả phê duyệt' },
];

interface TrainerDocumentDetailSlidePanelProps {
  mode: 'trainer' | 'admin';
  isOpen: boolean;
  onClose: () => void;
  documentItem: TrainerDocumentItem | null;
  onSuccessFeedback?: (msg: string) => void;
  onErrorFeedback?: (msg: string) => void;
}

function formatDateOnly(dateStr?: string | null): string {
  if (!dateStr) return '—';
  const clean = dateStr.includes('T') ? dateStr.split('T')[0] : dateStr;
  const parts = clean.split('-');
  if (parts.length !== 3) return dateStr;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

function formatDateTime(dateStr?: string | null): string {
  if (!dateStr) return '—';
  const parsed = new Date(dateStr);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return parsed.toLocaleString('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour12: false,
    timeZone: 'Asia/Ho_Chi_Minh',
  });
}

function isImageUrl(url?: string | null): boolean {
  if (!url) return false;
  const lower = url.toLowerCase().split('?')[0];
  return ['.jpg', '.jpeg', '.png', '.webp', '.gif'].some((ext) => lower.endsWith(ext));
}

function isPdfUrl(url?: string | null): boolean {
  if (!url) return false;
  return url.toLowerCase().split('?')[0].endsWith('.pdf');
}

export function TrainerDocumentDetailSlidePanel({
  mode,
  isOpen,
  onClose,
  documentItem,
  onSuccessFeedback,
  onErrorFeedback,
}: TrainerDocumentDetailSlidePanelProps) {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<CertificateDetailTab>('info');
  const [reviewAction, setReviewAction] = useState<'approve' | 'reject' | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [rejectionError, setRejectionError] = useState('');

  const handleClose = () => {
    setActiveTab('info');
    setReviewAction(null);
    setRejectionReason('');
    setRejectionError('');
    onClose();
  };

  const { data: detailData } = useQuery({
    queryKey: ['trainer-document-detail', mode, documentItem?.id],
    queryFn: async () => {
      if (!documentItem?.id) return null;
      const res =
        mode === 'admin'
          ? await trainerService.getAdminDocumentById(documentItem.id)
          : await trainerService.getMyDocumentById(documentItem.id);
      return res.data;
    },
    enabled: isOpen && Boolean(documentItem?.id),
    staleTime: 20000,
  });

  const invalidateDocumentQueries = () => {
    queryClient.invalidateQueries({ queryKey: ['trainer-documents'] });
    queryClient.invalidateQueries({ queryKey: ['trainer-document-detail'] });
    queryClient.invalidateQueries({ queryKey: ['public-trainers'] });
  };

  const reviewMutation = useMutation({
    mutationFn: (payload: { approve: boolean; rejectionReason?: string }) =>
      trainerService.reviewDocument(documentItem!.id, payload),
    onSuccess: (_res, variables) => {
      invalidateDocumentQueries();
      setReviewAction(null);
      setRejectionReason('');
      setRejectionError('');
      onSuccessFeedback?.(
        variables.approve
          ? 'Đã phê duyệt chứng chỉ huấn luyện viên.'
          : 'Đã từ chối chứng chỉ huấn luyện viên.'
      );
      handleClose();
    },
    onError: (err) => {
      setReviewAction(null);
      onErrorFeedback?.(getErrorMessage(err));
    },
  });

  if (!isOpen || !documentItem) return null;

  const item = detailData ?? documentItem;
  const statusUpper = (item.verificationStatus || '').toUpperCase();
  const statusMeta = TRAINER_DOCUMENT_STATUS_META[statusUpper] ?? {
    label: item.verificationStatus,
    badgeVariant: 'warning' as const,
  };
  const isPending = statusUpper === 'PENDING';
  const resolvedFileUrl = item.fileUrl ? getMediaUrl(item.fileUrl) : '';

  const handleSubmitReject = () => {
    if (!rejectionReason.trim()) {
      setRejectionError('Vui lòng nhập lý do từ chối chứng chỉ.');
      return;
    }
    setRejectionError('');
    reviewMutation.mutate({ approve: false, rejectionReason: rejectionReason.trim() });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Chi tiết chứng chỉ huấn luyện viên"
      className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-[1px] animate-in fade-in duration-200"
      onClick={handleClose}
    >
      <div
        onClick={(event) => event.stopPropagation()}
        className="w-full sm:w-[660px] min-[1680px]:w-[740px] max-w-full bg-white h-full shadow-[0px_25px_50px_-12px_rgba(0,0,0,0.25)] border-l border-[#E2E8F0] flex flex-col overflow-hidden animate-in slide-in-from-right duration-300"
      >
        <div className="pt-4 pb-3 min-[1680px]:pt-6 min-[1680px]:pb-4 pr-4 sm:pr-6 pl-0 flex flex-wrap items-center justify-between gap-2.5 sm:gap-3 shrink-0 bg-white border-b border-[#F1F5F9]">
          <div className="flex items-center min-h-[24px] min-[1680px]:min-h-[28px] border-l-[4px] border-[#064343] pl-4 min-[1680px]:pl-5 min-w-0">
            <h2 className="text-[17px] min-[1680px]:text-[22px] font-bold text-[#011010] leading-tight tracking-[-0.025em] py-0.5">
              Chi tiết chứng chỉ
            </h2>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-4 shrink-0">
            <div className="flex items-center gap-2">
              <span className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#64748B] hidden sm:inline">
                Trạng thái:
              </span>
              <Badge variant={statusMeta.badgeVariant}>{statusMeta.label}</Badge>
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

        <div className="px-4 sm:px-5 min-[1680px]:px-6 py-3.5 min-[1680px]:py-5 shrink-0 bg-white">
          <Tabs
            tabs={DETAIL_TABS}
            activeTab={activeTab}
            onChange={(tab) => setActiveTab(tab)}
            className="gap-1.5 min-[1680px]:gap-2"
          />
        </div>

        <div className="flex-1 overflow-y-auto px-4 sm:px-6 min-[1680px]:px-7 pt-1 pb-5 min-[1680px]:pb-6 space-y-5 min-[1680px]:space-y-7">
          {activeTab === 'info' && (
            <>
              <div className="bg-white rounded-xl">
                <div className="border-b border-[#F1F5F9] pb-2 mb-3.5 min-[1680px]:mb-4">
                  <h4 className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#011010] tracking-[-0.0074em] uppercase">
                    THÔNG TIN HUẤN LUYỆN VIÊN
                  </h4>
                </div>
                <div className="px-2 sm:px-4 min-[1680px]:px-5 grid grid-cols-1 sm:grid-cols-3 gap-x-6 min-[1680px]:gap-x-8 gap-y-4 min-[1680px]:gap-y-5">
                  <InfoItem label="Huấn luyện viên" value={item.trainerName} />
                  <InfoItem label="Mã nhân viên" value={item.employeeCode} isHighlight />
                  <InfoItem label="Loại chứng chỉ" value={item.documentTypeLabel} />
                </div>
              </div>

              <div className="bg-white rounded-xl">
                <div className="border-b border-[#F1F5F9] pb-2 mb-3.5 min-[1680px]:mb-4">
                  <h4 className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#011010] tracking-[-0.0074em] uppercase">
                    CHI TIẾT CHỨNG CHỈ
                  </h4>
                </div>
                <div className="px-2 sm:px-4 min-[1680px]:px-5 grid grid-cols-1 sm:grid-cols-3 gap-x-6 min-[1680px]:gap-x-8 gap-y-4 min-[1680px]:gap-y-5">
                  <div className="sm:col-span-2 min-w-0">
                    <InfoItem label="Tên chứng chỉ" value={item.documentName} isHighlight />
                  </div>
                  <InfoItem label="Tổ chức cấp" value={item.issuingOrganization || '—'} />
                  <InfoItem label="Ngày cấp" value={formatDateOnly(item.issuedDate)} />
                  <InfoItem
                    label="Ngày hết hạn"
                    value={item.expiryDate ? formatDateOnly(item.expiryDate) : 'Vô thời hạn'}
                  />
                  <InfoItem label="Thời điểm gửi" value={formatDateTime(item.createdAt)} />
                </div>
              </div>
            </>
          )}

          {activeTab === 'attachment' && (
            <div className="bg-white rounded-xl space-y-4">
              <div className="border-b border-[#F1F5F9] pb-2 flex items-center justify-between gap-3">
                <h4 className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#011010] tracking-[-0.0074em] uppercase">
                  TỆP CHỨNG CHỈ ĐÍNH KÈM
                </h4>
                {resolvedFileUrl && (
                  <a
                    href={resolvedFileUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 text-[12px] min-[1680px]:text-[13px] font-medium text-[#064343] hover:underline shrink-0"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Mở tệp gốc</span>
                  </a>
                )}
              </div>

              {!resolvedFileUrl ? (
                <div className="w-full flex flex-col items-center justify-center py-8 sm:py-10 min-[1680px]:py-12">
                  <img
                    src="/images/empty-rating.svg"
                    alt="Chưa có tệp đính kèm"
                    className="w-[104px] h-[121px] object-contain mb-4"
                  />
                  <p className="text-[14px] min-[1680px]:text-[15px] text-[#202939] font-medium text-center">
                    Chưa có tệp đính kèm
                  </p>
                  <p className="text-[12px] min-[1680px]:text-[13px] text-[#64748B] text-center mt-1">
                    Hồ sơ chứng chỉ này chưa đính kèm văn bản hay hình ảnh minh chứng.
                  </p>
                </div>
              ) : isImageUrl(resolvedFileUrl) ? (
                <a
                  href={resolvedFileUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="block rounded-[12px] border border-[#E2E8F0] bg-[#F8FAFC] p-3 sm:p-4 overflow-hidden hover:border-[#064343] transition-colors"
                >
                  <img
                    src={resolvedFileUrl}
                    alt={item.documentName}
                    className="w-full max-h-[460px] object-contain mx-auto rounded-[6px]"
                  />
                </a>
              ) : isPdfUrl(resolvedFileUrl) ? (
                <div className="rounded-[12px] border border-[#E2E8F0] bg-[#F8FAFC] overflow-hidden">
                  <iframe
                    src={resolvedFileUrl}
                    title={item.documentName}
                    className="w-full h-[480px] bg-white"
                  />
                </div>
              ) : (
                <div className="p-6 rounded-[12px] border border-dashed border-[#CBD5E1] bg-[#F8FAFC] text-center">
                  <a
                    href={resolvedFileUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 text-[13.5px] font-medium text-[#064343] hover:underline"
                  >
                    <ExternalLink className="w-4 h-4" />
                    <span>Mở tệp đính kèm trong tab mới</span>
                  </a>
                </div>
              )}
            </div>
          )}

          {activeTab === 'approval' &&
            (isPending ? (
              <div className="w-full flex flex-col items-center justify-center py-8 sm:py-10 min-[1680px]:py-12">
                <img
                  src="/images/empty-rating.svg"
                  alt="Chưa có kết quả phê duyệt"
                  className="w-[104px] h-[121px] object-contain mb-4"
                />
                <p className="text-[14px] min-[1680px]:text-[15px] text-[#202939] font-medium text-center">
                  Chưa có kết quả phê duyệt
                </p>
                <p className="text-[12px] min-[1680px]:text-[13px] text-[#64748B] text-center mt-1">
                  Chứng chỉ đang chờ Quản trị viên xem xét và xác minh.
                </p>
              </div>
            ) : (
              <div className="bg-white rounded-xl">
                <div className="border-b border-[#F1F5F9] pb-2 mb-3.5 min-[1680px]:mb-4">
                  <h4 className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#011010] tracking-[-0.0074em] uppercase">
                    KẾT QUẢ PHÊ DUYỆT
                  </h4>
                </div>
                <div className="px-2 sm:px-4 min-[1680px]:px-5 grid grid-cols-1 sm:grid-cols-3 gap-x-5 min-[1680px]:gap-x-8 gap-y-4 min-[1680px]:gap-y-6">
                  <InfoItem
                    label="Kết quả"
                    value={statusMeta.label}
                    isHighlight
                    valueClassName={
                      statusUpper === 'REJECTED' ? 'text-[#EE464C]' : 'text-[#064343]'
                    }
                  />
                  <InfoItem label="Người duyệt" value={item.verifiedByName || 'Admin'} />
                  <InfoItem label="Thời điểm duyệt" value={formatDateTime(item.verifiedAt)} />
                </div>
                {item.rejectionReason && (
                  <div className="px-2 sm:px-4 min-[1680px]:px-5 mt-4 min-[1680px]:mt-5">
                    <InfoItem label="Lý do từ chối" value={item.rejectionReason} />
                  </div>
                )}
              </div>
            ))}
        </div>

        <div className="min-h-[60px] min-[1680px]:min-h-[68px] py-2.5 min-[1680px]:py-3 px-4 sm:px-6 bg-[#F8FAFC] border-t border-[#E2E8F0] flex flex-wrap items-center justify-end gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleClose}
            className="h-[36px] min-[1680px]:h-[40px] px-4 bg-white border border-[#E2E8F0] rounded-[10px] text-[12.5px] min-[1680px]:text-[13px] font-medium text-[#202939] hover:bg-slate-50 transition-colors cursor-pointer"
          >
            Đóng
          </button>

          {mode === 'admin' && isPending && (
            <>
              <button
                type="button"
                disabled={reviewMutation.isPending}
                onClick={() => setReviewAction('reject')}
                className="h-[36px] min-[1680px]:h-[40px] px-3.5 min-[1680px]:px-4 bg-white border border-rose-200 text-[#EE464C] hover:bg-rose-50 rounded-[10px] text-[12.5px] min-[1680px]:text-[13px] font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
              >
                <TrashBinIcon className="w-4 h-4 shrink-0" color="#EE464C" />
                <span>Từ chối</span>
              </button>

              <button
                type="button"
                disabled={reviewMutation.isPending}
                onClick={() => setReviewAction('approve')}
                className="h-[36px] min-[1680px]:h-[40px] px-3.5 min-[1680px]:px-4 bg-[#064343] hover:bg-[#053737] text-white rounded-[10px] text-[12.5px] min-[1680px]:text-[13px] font-normal inline-flex items-center gap-1.5 shadow-[0px_1px_2px_rgba(0,0,0,0.05)] transition-colors cursor-pointer disabled:opacity-50"
              >
                {reviewMutation.isPending ? (
                  <Loader2 className="w-4 h-4 animate-spin text-white shrink-0" />
                ) : (
                  <EditPencilIcon className="w-4 h-4 shrink-0" color="#FFFFFF" />
                )}
                <span>Phê duyệt</span>
              </button>
            </>
          )}
        </div>
      </div>

      {reviewAction === 'approve' && (
        <ConfirmDialog
          isOpen
          onClose={() => !reviewMutation.isPending && setReviewAction(null)}
          onConfirm={() => reviewMutation.mutate({ approve: true })}
          type="primary"
          size="sm"
          title="Phê duyệt chứng chỉ"
          description={
            <span>
              Xác nhận phê duyệt chứng chỉ{' '}
              <strong className="font-semibold text-[#064343]">{item.documentName}</strong> của{' '}
              <strong className="font-semibold text-[#064343]">{item.trainerName}</strong>?
            </span>
          }
          cancelText="Hủy"
          confirmText="Phê duyệt"
          isLoading={reviewMutation.isPending}
        />
      )}

      {reviewAction === 'reject' && (
        <Dialog
          isOpen
          onClose={() => !reviewMutation.isPending && setReviewAction(null)}
          size="md"
          showCloseButton={false}
          className="max-w-[460px] w-full p-0 overflow-visible shadow-[0px_8px_30px_rgba(0,0,0,0.12)] border border-[#E2E8F0] rounded-[16px] bg-white"
        >
          <div className="flex items-start justify-between gap-4 px-5 py-3.5 min-[1680px]:px-6 min-[1680px]:pt-5 min-[1680px]:pb-4 border-b border-[#F1F5F9]">
            <div>
              <h3 className="text-[16px] min-[1680px]:text-[18px] font-bold text-[#011010] leading-tight">
                Từ chối chứng chỉ
              </h3>
              <p className="text-[12px] min-[1680px]:text-[13px] text-[#64748B] mt-1">
                Phản hồi cho HLV{' '}
                <span className="font-semibold text-[#064343]">{item.trainerName}</span>
              </p>
            </div>
            <button
              type="button"
              onClick={() => setReviewAction(null)}
              disabled={reviewMutation.isPending}
              className="p-1.5 -mr-1 rounded-lg text-[#94A3B8] hover:text-[#0A0A0A] hover:bg-[#F1F5F9] transition-colors cursor-pointer disabled:opacity-50"
              aria-label="Đóng"
            >
              <X className="w-5 h-5 text-[#64748B]" />
            </button>
          </div>

          <div className="p-5 min-[1680px]:p-6 space-y-3">
            <Input
              type="text"
              maxLength={300}
              required
              placeholder="Ví dụ: Ảnh chứng chỉ bị mờ, thiếu số hiệu xác minh..."
              label="Lý do từ chối"
              labelClassName="text-[12px] min-[1680px]:text-[13px] font-medium text-[#2F3D50]"
              value={rejectionReason}
              onChange={(event) => {
                setRejectionReason(event.target.value);
                if (rejectionError) setRejectionError('');
              }}
              error={rejectionError || undefined}
              className="h-[38px] min-[1680px]:h-[42px] bg-slate-50 focus:bg-white text-[13px] min-[1680px]:text-[14px]"
            />
          </div>

          <div className="min-h-[64px] min-[1680px]:min-h-[72px] py-2.5 min-[1680px]:py-3 px-4 sm:px-5 min-[1680px]:px-6 bg-[#F8FAFC] border-t border-[#E2E8F0] flex flex-wrap items-center justify-end gap-2.5 sm:gap-3 rounded-b-[16px]">
            <button
              type="button"
              onClick={() => setReviewAction(null)}
              disabled={reviewMutation.isPending}
              className="h-[36px] min-[1680px]:h-[40px] px-4 min-[1680px]:px-5 bg-white border border-[#E2E8F0] rounded-[10px] text-[12.5px] min-[1680px]:text-[13px] font-medium text-[#202939] hover:bg-slate-50 transition-colors cursor-pointer disabled:opacity-50"
            >
              Hủy
            </button>
            <button
              type="button"
              disabled={reviewMutation.isPending}
              onClick={handleSubmitReject}
              className="h-[36px] min-[1680px]:h-[40px] px-4 min-[1680px]:px-5 bg-[#EE464C] hover:bg-[#D9383E] rounded-[10px] text-[12.5px] min-[1680px]:text-[13px] font-normal text-white inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
            >
              {reviewMutation.isPending ? (
                <Loader2 className="w-4 h-4 animate-spin text-white shrink-0" />
              ) : (
                <TrashBinIcon className="w-4 h-4 text-white shrink-0" color="#FFFFFF" />
              )}
              <span>{reviewMutation.isPending ? 'Đang xử lý...' : 'Xác nhận từ chối'}</span>
            </button>
          </div>
        </Dialog>
      )}
    </div>
  );
}
