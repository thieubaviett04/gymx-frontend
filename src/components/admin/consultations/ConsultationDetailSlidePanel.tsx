'use client';

import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Link } from '@/i18n/routing';
import { Loader2, UserPlus, X } from 'lucide-react';
import {
  Badge,
  EditPencilIcon,
  InfoItem,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Textarea,
} from '@/components/ui';
import { consultationService } from '@/lib/api';
import { getErrorMessage } from '@/lib/utils/error-helper';
import type { ConsultationRequestItem, ConsultationStatusCode } from '@/types/consultation';

interface ConsultationDetailSlidePanelProps {
  isOpen: boolean;
  onClose: () => void;
  consultation: ConsultationRequestItem | null;
  portalRole: 'ADMIN' | 'RECEPTIONIST';
  onSuccessFeedback?: (message: string) => void;
  onErrorFeedback?: (message: string) => void;
}

const STATUS_BADGE_META: Record<
  ConsultationStatusCode,
  { label: string; badgeVariant: 'processing' | 'warning' | 'active' | 'discontinued' }
> = {
  NEW: { label: 'Mới gửi', badgeVariant: 'processing' },
  CONTACTED: { label: 'Đã liên hệ', badgeVariant: 'warning' },
  CONVERTED: { label: 'Đã chuyển đổi', badgeVariant: 'active' },
  CANCELLED: { label: 'Đã hủy', badgeVariant: 'discontinued' },
};

const TIME_SLOT_LABELS: Record<string, string> = {
  MORNING: 'Buổi sáng từ 08:00 đến 11:30',
  AFTERNOON: 'Buổi chiều từ 13:30 đến 17:00',
  EVENING: 'Buổi tối từ 17:00 đến 21:00',
  FLEXIBLE: 'Linh hoạt trong ngày',
};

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
  const [status, setStatus] = useState<ConsultationStatusCode>('NEW');
  const [staffNote, setStaffNote] = useState('');

  useEffect(() => {
    if (consultation) {
      setStatus(consultation.status);
      setStaffNote(consultation.staffNote ?? '');
    }
  }, [consultation]);

  useEffect(() => {
    if (!isOpen) return;
    const handleEsc = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isOpen, onClose]);

  const updateStatusMutation = useMutation({
    mutationFn: (payload: { status: ConsultationStatusCode; staffNote?: string }) => {
      if (!consultation) {
        return Promise.reject(new Error('Không tìm thấy yêu cầu tư vấn'));
      }
      return consultationService.updateStatus(consultation.id, payload);
    },
    onSuccess: (response) => {
      void queryClient.invalidateQueries({ queryKey: ['consultations-list'] });
      onSuccessFeedback?.(response?.message || 'Cập nhật trạng thái tư vấn thành công.');
      onClose();
    },
    onError: (error: unknown) => {
      onErrorFeedback?.(getErrorMessage(error) || 'Không thể cập nhật trạng thái tư vấn.');
    },
  });

  if (!isOpen || !consultation || typeof document === 'undefined') {
    return null;
  }

  const badgeMeta = STATUS_BADGE_META[consultation.status] || STATUS_BADGE_META.NEW;
  const basePath = portalRole === 'RECEPTIONIST' ? '/receptionist' : '/admin';
  const queryParams = new URLSearchParams();
  queryParams.set('fullName', consultation.fullName);
  queryParams.set('phone', consultation.phoneNumber);
  if (consultation.email) {
    queryParams.set('email', consultation.email);
  }
  const createMemberHref = `${basePath}/members/create?${queryParams.toString()}`;

  const handleSaveStatus = () => {
    updateStatusMutation.mutate({
      status,
      staffNote: staffNote.trim() ? staffNote.trim() : undefined,
    });
  };

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-[1px] font-sans"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="relative w-full max-w-[660px] h-full bg-white shadow-2xl border-l border-[#E2E8F0] flex flex-col">
        <div className="px-6 py-4 border-b border-[#E2E8F0] flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <h2 className="text-[18px] font-bold text-[#011010] font-heading truncate">
              Chi tiết lịch hẹn tư vấn
            </h2>
            <Badge variant={badgeMeta.badgeVariant}>{badgeMeta.label}</Badge>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#64748B] hover:text-[#011010] hover:bg-[#F1F5F9] transition-colors cursor-pointer"
            aria-label="Đóng"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          <div className="space-y-3">
            <h3 className="text-[12px] font-semibold uppercase tracking-wider text-[#64748B] border-b border-[#F1F5F9] pb-2">
              Thông tin khách hàng
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <InfoItem label="Mã lịch hẹn" value={consultation.requestCode} isHighlight />
              <InfoItem label="Thời điểm gửi" value={formatDateTime(consultation.createdDate)} />
              <InfoItem label="Họ và tên" value={consultation.fullName} />
              <InfoItem label="Số điện thoại" value={consultation.phoneNumber} isHighlight />
              <InfoItem label="Email" value={consultation.email || 'Chưa cung cấp'} className="sm:col-span-2" />
            </div>
          </div>

          <div className="space-y-3">
            <h3 className="text-[12px] font-semibold uppercase tracking-wider text-[#64748B] border-b border-[#F1F5F9] pb-2">
              Nhu cầu quan tâm
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <InfoItem
                label="Gói tập quan tâm"
                value={consultation.interestedPackageName || 'Chưa xác định gói cụ thể'}
              />
              <InfoItem
                label="Huấn luyện viên quan tâm"
                value={consultation.interestedTrainerName || 'Chưa chọn HLV cụ thể'}
              />
              <InfoItem
                label="Khung giờ liên hệ"
                value={TIME_SLOT_LABELS[consultation.preferredTimeSlot] || 'Linh hoạt trong ngày'}
                className="sm:col-span-2"
              />
              <InfoItem
                label="Ghi chú từ khách hàng"
                value={consultation.note || 'Không có ghi chú thêm'}
                className="sm:col-span-2"
              />
            </div>
          </div>

          <div className="space-y-3">
            <h3 className="text-[12px] font-semibold uppercase tracking-wider text-[#64748B] border-b border-[#F1F5F9] pb-2">
              Xử lý &amp; cập nhật trạng thái
            </h3>

            {(consultation.handledByName || consultation.handledAt) && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pb-2">
                <InfoItem label="Nhân viên xử lý gần nhất" value={consultation.handledByName || '—'} />
                <InfoItem label="Cập nhật lúc" value={formatDateTime(consultation.handledAt)} />
              </div>
            )}

            <div className="space-y-3 bg-[#F8FAFC] border border-[#E2E8F0] rounded-[12px] p-4">
              <div className="space-y-1.5">
                <label className="block text-[13px] font-medium text-[#202939]">
                  Tình trạng xử lý
                </label>
                <Select
                  value={status}
                  onValueChange={(value) => setStatus(value as ConsultationStatusCode)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Chọn trạng thái" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="NEW">Mới gửi</SelectItem>
                    <SelectItem value="CONTACTED">Đã liên hệ</SelectItem>
                    <SelectItem value="CONVERTED">Đã chuyển đổi</SelectItem>
                    <SelectItem value="CANCELLED">Đã hủy</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="consultation-staff-note" className="block text-[13px] font-medium text-[#202939]">
                  Ghi chú nội bộ của nhân viên
                </label>
                <Textarea
                  id="consultation-staff-note"
                  placeholder="Ghi lại kết quả cuộc gọi, lịch hẹn khách đến quầy hoặc lưu ý tư vấn..."
                  value={staffNote}
                  onChange={(event) => setStaffNote(event.target.value)}
                  minHeight={90}
                />
              </div>
            </div>
          </div>
        </div>

        <div className="px-6 py-4 bg-[#F8FAFC] border-t border-[#E2E8F0] flex flex-wrap items-center justify-between gap-3 shrink-0">
          {consultation.status !== 'CANCELLED' ? (
            <Link
              href={createMemberHref}
              onClick={onClose}
              className="h-[38px] px-4 rounded-[10px] border border-[#064343] text-[#064343] hover:bg-[#F0F5F5] text-[13px] font-semibold inline-flex items-center gap-1.5 transition-colors"
            >
              <UserPlus className="w-4 h-4" />
              <span>Tạo hồ sơ hội viên</span>
            </Link>
          ) : (
            <span />
          )}

          <div className="flex items-center gap-2.5 ml-auto">
            <button
              type="button"
              onClick={onClose}
              className="h-[38px] px-4 rounded-[10px] border border-[#E2E8F0] bg-white hover:bg-[#F1F5F9] text-[#475569] text-[13px] font-medium transition-colors cursor-pointer"
            >
              Đóng
            </button>
            <button
              type="button"
              onClick={handleSaveStatus}
              disabled={updateStatusMutation.isPending}
              className="h-[38px] px-4 rounded-[10px] bg-[#064343] hover:bg-[#053737] disabled:opacity-60 text-white text-[13px] font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              {updateStatusMutation.isPending ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <EditPencilIcon className="w-4 h-4" color="#FFFFFF" />
              )}
              <span>Lưu cập nhật</span>
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
