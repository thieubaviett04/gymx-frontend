'use client';

import React, { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Loader2, X } from 'lucide-react';
import {
  Alert,
  Badge,
  DataTable,
  DatePicker,
  Dialog,
  EditPencilIcon,
  InfoItem,
  StatusDot,
  Tabs,
  Textarea,
  type ColumnDef,
} from '@/components/ui';
import { TicketEmptyState } from '@/components/admin/member-packages/shared/TicketEmptyState';
import {
  getPackageStatusBadgeConfig,
  getTodayLocalStr,
  isFutureStartDate,
  parseUtcYmd,
} from '@/components/admin/member-packages/detail/packageDetailHelpers';
import { trainerService } from '@/lib/api';
import { formatDate, formatDateTime } from '@/lib/utils/formatters';
import { getErrorMessage } from '@/lib/utils/error-helper';
import { MEMBER_GENDER_OPTIONS } from '@/types/member';
import type { TrainerSessionHistoryItem } from '@/types/trainer';

type ClientDetailTabKey = 'general' | 'sessions';

const CLIENT_DETAIL_TABS: { id: ClientDetailTabKey; label: string }[] = [
  { id: 'general', label: 'Thông tin chung' },
  { id: 'sessions', label: 'Lịch sử buổi tập' },
];

interface TrainerClientDetailSlidePanelProps {
  memberPackageId: string | null;
  isOpen: boolean;
  onClose: () => void;
  onSessionCompleted?: (message: string) => void;
}

function formatGenderText(gender?: string | null): string {
  if (!gender) return '—';
  const normalized = gender.trim().toUpperCase();
  const matched = MEMBER_GENDER_OPTIONS.find((item) => item.value === normalized);
  if (matched) return matched.label;
  if (normalized === 'MALE') return 'Nam';
  if (normalized === 'FEMALE') return 'Nữ';
  if (normalized === 'OTHER') return 'Khác';
  return gender;
}

export function TrainerClientDetailSlidePanel({
  memberPackageId,
  isOpen,
  onClose,
  onSessionCompleted,
}: TrainerClientDetailSlidePanelProps) {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<ClientDetailTabKey>('general');
  const [completeModalOpen, setCompleteModalOpen] = useState(false);
  const [sessionDate, setSessionDate] = useState(getTodayLocalStr);
  const [notes, setNotes] = useState('');
  const [modalError, setModalError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setActiveTab('general');
      setCompleteModalOpen(false);
      setModalError(null);
    }
  }, [memberPackageId, isOpen]);

  useEffect(() => {
    if (completeModalOpen) {
      setSessionDate(getTodayLocalStr());
      setNotes('');
      setModalError(null);
    }
  }, [completeModalOpen]);

  const { data: detailRes, isLoading } = useQuery({
    queryKey: ['trainer-client-detail', memberPackageId],
    queryFn: async () => {
      if (!memberPackageId) return null;
      const res = await trainerService.getMyClientById(memberPackageId);
      return res.data;
    },
    enabled: isOpen && Boolean(memberPackageId),
  });

  const completeMutation = useMutation({
    mutationFn: async () => {
      if (!memberPackageId) {
        throw new Error('Không xác định được hợp đồng PT.');
      }
      return trainerService.completePtSession(memberPackageId, {
        sessionDate: sessionDate || getTodayLocalStr(),
        notes: notes.trim() || undefined,
      });
    },
    onSuccess: (res) => {
      const remaining = res.data?.remainingSessions;
      const message =
        remaining !== undefined
          ? `Đã ghi nhận buổi tập thành công. Học viên còn ${remaining} buổi.`
          : 'Đã ghi nhận buổi tập thành công.';

      void queryClient.invalidateQueries({ queryKey: ['trainer-clients'] });
      void queryClient.invalidateQueries({ queryKey: ['trainer-client-detail', memberPackageId] });
      void queryClient.invalidateQueries({ queryKey: ['trainer-overview'] });
      void queryClient.invalidateQueries({ queryKey: ['staff-my-kpis-paged'] });
      void queryClient.invalidateQueries({ queryKey: ['staff-my-kpi'] });
      void queryClient.invalidateQueries({ queryKey: ['staff-my-payslips'] });
      void queryClient.invalidateQueries({ queryKey: ['admin-member-packages'] });
      void queryClient.invalidateQueries({ queryKey: ['admin-member-package-detail', memberPackageId] });

      setCompleteModalOpen(false);
      onSessionCompleted?.(message);
    },
    onError: (err) => {
      setModalError(getErrorMessage(err));
    },
  });

  if (!isOpen || !memberPackageId) return null;

  const detail = detailRes ?? null;
  const contract = detail?.contract ?? null;
  const statusBadge = contract
    ? getPackageStatusBadgeConfig(contract.status, contract.daysRemaining, contract.startDate)
    : null;

  const todayStr = getTodayLocalStr();
  const isActiveNow = Boolean(
    contract &&
      contract.status === 'ACTIVE' &&
      !isFutureStartDate(contract.startDate) &&
      contract.endDate.slice(0, 10) >= todayStr,
  );
  const canCompleteSession = Boolean(contract && isActiveNow && contract.remainingSessions > 0);
  const disabledCompleteTitle = !contract
    ? ''
    : contract.status !== 'ACTIVE'
      ? 'Hợp đồng không ở trạng thái đang hiệu lực'
      : isFutureStartDate(contract.startDate)
        ? 'Hợp đồng chưa đến ngày bắt đầu'
        : contract.endDate.slice(0, 10) < todayStr
          ? 'Hợp đồng đã hết hạn sử dụng'
          : contract.remainingSessions <= 0
            ? 'Học viên đã hoàn thành hết số buổi trong hợp đồng'
            : 'Xác nhận hoàn thành 1 buổi';

  const progressPercent = contract && contract.totalSessions > 0
    ? Math.min(100, Math.max(0, Math.round((contract.usedSessions / contract.totalSessions) * 100)))
    : 0;

  const startUtcMs = parseUtcYmd(contract?.startDate);
  const endUtcMs = parseUtcYmd(contract?.endDate);
  const todayUtcMs = parseUtcYmd(todayStr);

  const effectiveDaysRemaining = (() => {
    if (!contract) return null;
    if (contract.status === 'CANCELLED' || contract.status === 'TRANSFERRED_OUT' || contract.status === 'LOCKED') {
      return 0;
    }
    if (contract.status === 'SUSPENDED') return contract.daysRemaining ?? 0;
    if (startUtcMs !== null && endUtcMs !== null && todayUtcMs !== null) {
      const dayMs = 1000 * 60 * 60 * 24;
      if (startUtcMs > todayUtcMs) {
        return Math.max(0, Math.round((endUtcMs - startUtcMs) / dayMs));
      }
      return Math.max(0, Math.round((endUtcMs - todayUtcMs) / dayMs));
    }
    return contract.daysRemaining ?? null;
  })();

  const totalSessionRecords = detail?.sessionHistory.length ?? 0;

  const sessionColumns: ColumnDef<TrainerSessionHistoryItem>[] = [
    {
      key: 'stt',
      header: 'STT',
      width: 'w-[5%]',
      render: (_item, idx) => (
        <span className="text-[12.5px] min-[1680px]:text-[13px] text-[#202939]">{idx + 1}</span>
      ),
    },
    {
      key: 'sessionNo',
      header: 'Buổi thứ',
      width: 'w-[9%]',
      className: 'whitespace-nowrap',
      render: (_item, idx) => (
        <span className="text-[12.5px] min-[1680px]:text-[13px] font-medium text-[#064343] tabular-nums">
          Buổi {Math.max(1, totalSessionRecords - idx)}
        </span>
      ),
    },
    {
      key: 'sessionDate',
      header: 'Ngày tập',
      width: 'w-[12%]',
      className: 'whitespace-nowrap',
      render: (item) => (
        <span className="text-[12.5px] min-[1680px]:text-[13px] text-[#011010] tabular-nums">
          {formatDate(item.sessionDate)}
        </span>
      ),
    },
    {
      key: 'completedAt',
      header: 'Thời gian xác nhận',
      width: 'w-[17%]',
      className: 'whitespace-nowrap',
      render: (item) => (
        <span className="text-[12.5px] min-[1680px]:text-[13px] text-[#64748B] tabular-nums">
          {formatDateTime(item.completedAt)}
        </span>
      ),
    },
    {
      key: 'trainerName',
      header: 'HLV thực hiện',
      width: 'w-[15%]',
      truncate: true,
      render: (item) => (
        <span className="text-[12.5px] min-[1680px]:text-[13px] text-[#202939] truncate block" title={item.trainerName}>
          {item.trainerName}
        </span>
      ),
    },
    {
      key: 'packageName',
      header: 'Gói tập',
      width: 'w-[16%]',
      truncate: true,
      render: () => (
        <span className="text-[12.5px] min-[1680px]:text-[13px] text-[#202939] truncate block" title={contract?.packageName || ''}>
          {contract?.packageName || '—'}
        </span>
      ),
    },
    {
      key: 'notes',
      header: 'Ghi chú',
      width: 'w-[14%]',
      truncate: true,
      render: (item) => (
        <span className="text-[12.5px] min-[1680px]:text-[13px] text-[#64748B] truncate block" title={item.notes || ''}>
          {item.notes || '—'}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Tình trạng',
      width: 'w-[12%]',
      className: 'whitespace-nowrap',
      render: () => <StatusDot variant="active">Hoàn thành</StatusDot>,
    },
  ];

  const handleConfirmComplete = () => {
    if (!sessionDate) {
      setModalError('Vui lòng chọn ngày hoàn thành buổi tập.');
      return;
    }
    if (sessionDate > todayStr) {
      setModalError('Ngày hoàn thành không được vượt quá ngày hôm nay.');
      return;
    }
    setModalError(null);
    completeMutation.mutate();
  };

  return (
    <>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Chi tiết học viên PT"
        className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-[1px] animate-in fade-in duration-200"
        onClick={onClose}
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className="w-full sm:w-[820px] min-[1680px]:w-[950px] max-w-full bg-white h-full shadow-[0px_25px_50px_-12px_rgba(0,0,0,0.25)] border-l border-[#E2E8F0] flex flex-col overflow-hidden animate-in slide-in-from-right duration-300"
        >
          <div className="pt-4 pb-3 min-[1680px]:pt-6 min-[1680px]:pb-4 pr-4 sm:pr-6 pl-0 flex flex-wrap items-center justify-between gap-2.5 sm:gap-4 shrink-0 bg-white border-b border-[#F1F5F9]">
            <div className="flex items-center min-h-[24px] min-[1680px]:min-h-[28px] border-l-[4px] border-[#064343] pl-4 min-[1680px]:pl-5 min-w-0">
              <h2 className="text-[17px] min-[1680px]:text-[22px] font-bold text-[#011010] leading-snug tracking-[-0.025em]">
                Chi tiết học viên PT
              </h2>
            </div>

            <div className="flex items-center gap-2.5 sm:gap-4 shrink-0 ml-auto">
              {statusBadge && (
                <div className="flex items-center gap-2">
                  <span className="text-[12.5px] min-[1680px]:text-[13px] font-medium text-[#64748B] hidden sm:inline">
                    Trạng thái:
                  </span>
                  <Badge variant={statusBadge.variant}>{statusBadge.label}</Badge>
                </div>
              )}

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

          <div className="px-4 sm:px-5 min-[1680px]:px-6 py-3 min-[1680px]:py-5 shrink-0 bg-white flex flex-wrap items-center justify-between gap-3">
            <Tabs
              tabs={CLIENT_DETAIL_TABS as unknown as { id: ClientDetailTabKey; label: string }[]}
              activeTab={activeTab}
              onChange={(tab) => setActiveTab(tab as ClientDetailTabKey)}
              className="gap-1.5 min-[1680px]:gap-2"
            />

            {activeTab === 'sessions' && detail && (
              <div className="flex items-center gap-2 text-[12.5px] min-[1680px]:text-[13px] text-[#64748B] whitespace-nowrap">
                <span>Tổng buổi đã ghi nhận</span>
                <span className="font-semibold text-[#011010] tabular-nums">
                  {detail.sessionHistory.length}
                </span>
              </div>
            )}
          </div>

          <div className="flex-1 overflow-y-auto px-4 sm:px-5 min-[1680px]:px-6 pt-1 pb-6 min-[1680px]:pb-8 space-y-5 min-[1680px]:space-y-8">
            {isLoading ? (
              <div className="flex flex-col items-center justify-center py-20 text-[#64748B]">
                <Loader2 className="w-8 h-8 animate-spin text-[#064343] mb-3" />
                <p className="text-[13px] min-[1680px]:text-[14px]">Đang tải thông tin học viên PT...</p>
              </div>
            ) : !detail || !contract ? (
              <TicketEmptyState
                illustration="clipboard"
                size="sm"
                title="Không tìm thấy hợp đồng học viên"
                subtitle="Hợp đồng không tồn tại hoặc không thuộc quyền phụ trách của bạn."
              />
            ) : activeTab === 'general' ? (
              <>
                <div className="bg-white rounded-xl">
                  <div className="border-b border-[#F1F5F9] pb-2 mb-3.5 min-[1680px]:mb-4">
                    <h4 className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#011010] tracking-[-0.0074em] uppercase">
                      THÔNG TIN HỌC VIÊN
                    </h4>
                  </div>
                  <div className="px-2 sm:px-3 min-[1680px]:px-5 grid grid-cols-1 sm:grid-cols-3 gap-x-4 min-[1680px]:gap-x-8 gap-y-4 min-[1680px]:gap-y-8">
                    <InfoItem label="Họ và tên" value={contract.memberName} />
                    <InfoItem label="Mã hội viên" value={contract.memberCode} isHighlight />
                    <InfoItem label="Số điện thoại" value={contract.memberPhone || '—'} />
                    <InfoItem
                      label="Ngày sinh"
                      value={detail.memberDateOfBirth ? formatDate(detail.memberDateOfBirth) : '—'}
                    />
                    <InfoItem label="Giới tính" value={formatGenderText(detail.memberGender)} />
                    <InfoItem label="Email" value={detail.memberEmail || '—'} />
                    {detail.memberHealthNote && (
                      <InfoItem
                        label="Lưu ý sức khỏe"
                        value={detail.memberHealthNote}
                        className="sm:col-span-3"
                      />
                    )}
                  </div>
                </div>

                <div className="bg-white rounded-xl">
                  <div className="border-b border-[#F1F5F9] pb-2 mb-3.5 min-[1680px]:mb-4">
                    <h4 className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#011010] tracking-[-0.0074em] uppercase">
                      HỢP ĐỒNG &amp; BUỔI TẬP PT
                    </h4>
                  </div>
                  <div className="px-2 sm:px-3 min-[1680px]:px-5 grid grid-cols-1 sm:grid-cols-3 gap-x-4 min-[1680px]:gap-x-8 gap-y-4 min-[1680px]:gap-y-8">
                    <InfoItem label="Tên gói tập" value={contract.packageName} isHighlight />
                    <InfoItem label="Mã hợp đồng" value={contract.contractNumber} isHighlight />
                    <InfoItem
                      label="Vai trò giảng dạy"
                      value={contract.isPrimaryTrainer ? 'Huấn luyện viên chính' : 'Huấn luyện viên phụ'}
                    />
                    <InfoItem label="Ngày bắt đầu" value={formatDate(contract.startDate)} />
                    <InfoItem label="Ngày kết thúc" value={formatDate(contract.endDate)} />
                    <div className="flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0">
                      <span className="text-[12px] min-[1680px]:text-[13px] font-normal text-[#64748B] leading-none">
                        Tiến độ buổi tập
                      </span>
                      <div className="flex items-center gap-2.5 pt-0.5">
                        <div className="w-[60px] sm:w-[70px] bg-[#E2E8F0] h-2 rounded-full overflow-hidden shrink-0">
                          <div
                            className="h-full rounded-full bg-[#00a676] transition-all duration-300"
                            style={{ width: `${progressPercent}%` }}
                          />
                        </div>
                        <span className="text-[12.5px] min-[1680px]:text-[13.5px] font-medium text-[#011010] whitespace-nowrap">
                          {contract.usedSessions}/{contract.totalSessions} Buổi
                        </span>
                      </div>
                    </div>
                    <InfoItem
                      label="Số buổi còn lại"
                      value={`${contract.remainingSessions} buổi`}
                      isHighlight
                    />
                    <InfoItem
                      label="Thời hạn còn lại"
                      value={
                        effectiveDaysRemaining !== null
                          ? contract.status === 'CANCELLED'
                            ? 'Đã hủy'
                            : contract.status === 'TRANSFERRED_OUT'
                              ? 'Đã sang nhượng'
                              : contract.status === 'SUSPENDED'
                                ? `Còn ${Math.max(0, effectiveDaysRemaining)} ngày`
                                : startUtcMs !== null && todayUtcMs !== null && startUtcMs > todayUtcMs
                                  ? `Chưa bắt đầu`
                                  : effectiveDaysRemaining > 0
                                    ? `Còn ${effectiveDaysRemaining} ngày`
                                    : 'Đã hết hạn'
                          : '—'
                      }
                    />
                    <InfoItem
                      label="Huấn luyện viên phụ trách chính"
                      value={detail.primaryTrainerName || '—'}
                    />
                    {contract.note && (
                      <InfoItem
                        label="Ghi chú hợp đồng"
                        value={contract.note}
                        className="sm:col-span-3"
                      />
                    )}
                  </div>
                </div>
              </>
            ) : detail.sessionHistory.length === 0 ? (
              <TicketEmptyState
                illustration="calendar"
                size="sm"
                title="Chưa có lịch sử buổi tập nào"
                subtitle="Nhấn nút Xác nhận buổi tập để ghi nhận buổi huấn luyện cho học viên."
              />
            ) : (
              <DataTable
                data={detail.sessionHistory}
                columns={sessionColumns}
                keyExtractor={(item) => item.id}
                rowHeightClass="h-[40px]"
                tableClassName="w-full min-w-[740px] lg:min-w-full"
              />
            )}
          </div>

          <div className="min-h-[64px] min-[1680px]:min-h-[76px] py-2.5 min-[1680px]:py-3 px-4 sm:px-6 bg-[#F8FAFC] border-t border-[#E2E8F0] flex flex-nowrap items-center justify-end gap-2 min-[1680px]:gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="h-[36px] min-[1680px]:h-[40px] px-3.5 min-[1680px]:px-5 bg-white border border-[#E2E8F0] rounded-[10px] text-[12.5px] min-[1680px]:text-[13px] font-medium leading-[20px] text-[#202939] hover:bg-slate-50 transition-colors cursor-pointer flex items-center justify-center shrink-0 whitespace-nowrap"
            >
              Đóng
            </button>

            {contract && (
              <button
                type="button"
                disabled={!canCompleteSession}
                onClick={() => setCompleteModalOpen(true)}
                title={disabledCompleteTitle}
                className="h-[36px] min-[1680px]:h-[40px] px-3.5 min-[1680px]:px-5 bg-[#064343] hover:bg-[#053737] rounded-[10px] text-[12.5px] min-[1680px]:text-[13px] font-normal leading-[20px] text-white shadow-[0px_1px_2px_rgba(0,0,0,0.05)] transition-colors cursor-pointer flex items-center justify-center gap-1.5 shrink-0 whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <EditPencilIcon className="w-4 h-4 shrink-0" color="#FFFFFF" />
                <span>Xác nhận buổi tập</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {completeModalOpen && contract && (
        <Dialog
          isOpen={completeModalOpen}
          onClose={() => !completeMutation.isPending && setCompleteModalOpen(false)}
          size="md"
          showCloseButton={false}
          className="max-w-[460px] w-full p-0 overflow-hidden shadow-[0px_8px_30px_rgba(0,0,0,0.12)] border border-[#E2E8F0] rounded-[12px] bg-white"
        >
          <div className="flex items-start justify-between gap-4 px-5 py-3.5 min-[1680px]:px-6 min-[1680px]:pt-5 min-[1680px]:pb-4 border-b border-[#F1F5F9]">
            <div>
              <h3 className="text-[16px] min-[1680px]:text-[18px] font-bold text-[#011010] leading-tight">
                Xác nhận buổi tập
              </h3>
              <p className="text-[12px] min-[1680px]:text-[13px] text-[#64748B] mt-1">
                Ghi nhận buổi tập PT cho học viên {contract.memberName}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setCompleteModalOpen(false)}
              disabled={completeMutation.isPending}
              className="p-1.5 -mr-1 rounded-lg text-[#94A3B8] hover:text-[#0A0A0A] hover:bg-[#F1F5F9] transition-colors cursor-pointer"
            >
              <X className="w-5 h-5 text-[#64748B]" />
            </button>
          </div>

          <div className="p-5 min-[1680px]:p-6 space-y-3.5 min-[1680px]:space-y-4">
            {modalError && (
              <Alert size="sm" variant="danger" className="text-[12.5px]">
                {modalError}
              </Alert>
            )}

            <div className="space-y-1.5">
              <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#2F3D50] block">
                Ngày hoàn thành <span className="text-red-500">*</span>
              </label>
              <DatePicker
                value={sessionDate}
                onChange={(val) => {
                  setSessionDate(val || getTodayLocalStr());
                  if (modalError) setModalError(null);
                }}
                className="h-[38px] min-[1680px]:h-[42px] text-[13px] min-[1680px]:text-[14px]"
                disabledDays={(date) => {
                  const y = date.getFullYear();
                  const m = String(date.getMonth() + 1).padStart(2, '0');
                  const d = String(date.getDate()).padStart(2, '0');
                  const iso = `${y}-${m}-${d}`;
                  const minIso = contract.startDate?.slice(0, 10);
                  const maxIso = contract.endDate?.slice(0, 10);
                  if (iso > todayStr) return true;
                  if (minIso && iso < minIso) return true;
                  if (maxIso && iso > maxIso) return true;
                  return false;
                }}
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#2F3D50] block">
                Ghi chú buổi tập
              </label>
              <Textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={3}
                minHeight={84}
                maxLength={500}
                placeholder="Nhập nội dung buổi tập hoặc lưu ý (không bắt buộc)..."
                className="text-[13px] min-[1680px]:text-[14px] p-3"
              />
            </div>
          </div>

          <div className="min-h-[64px] min-[1680px]:min-h-[72px] py-2.5 min-[1680px]:py-3 px-4 sm:px-5 min-[1680px]:px-6 bg-[#F8FAFC] border-t border-[#E2E8F0] flex flex-wrap items-center justify-end gap-2.5 sm:gap-3 rounded-b-[16px]">
            <button
              type="button"
              onClick={() => setCompleteModalOpen(false)}
              disabled={completeMutation.isPending}
              className="h-[36px] min-[1680px]:h-[40px] px-4 min-[1680px]:px-5 bg-white border border-[#E2E8F0] rounded-[10px] text-[12.5px] min-[1680px]:text-[13px] font-medium text-[#202939] hover:bg-slate-50 transition-colors cursor-pointer"
            >
              Đóng
            </button>
            <button
              type="button"
              disabled={completeMutation.isPending}
              onClick={handleConfirmComplete}
              className="h-[36px] min-[1680px]:h-[40px] px-4 min-[1680px]:px-5 bg-[#064343] hover:bg-[#053737] rounded-[10px] text-[12.5px] min-[1680px]:text-[13px] font-normal text-white transition-colors cursor-pointer inline-flex items-center gap-1.5 disabled:opacity-50"
            >
              {completeMutation.isPending ? (
                <Loader2 className="w-4 h-4 animate-spin text-white shrink-0" />
              ) : (
                <EditPencilIcon className="w-4 h-4 shrink-0" color="#FFFFFF" />
              )}
              <span>{completeMutation.isPending ? 'Đang xử lý...' : 'Xác nhận'}</span>
            </button>
          </div>
        </Dialog>
      )}
    </>
  );
}

export default TrainerClientDetailSlidePanel;
