'use client';

import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Loader2, X } from 'lucide-react';
import { Link } from '@/i18n/routing';
import { employeeService, staffSelfService } from '@/lib/api';
import { showFlashToast } from '@/lib/payments';
import {
  Badge,
  DatePicker,
  Dialog,
  EditPencilIcon,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Tabs,
} from '@/components/ui';
import { TicketEmptyState } from '@/components/admin/member-packages/shared/TicketEmptyState';
import { getErrorMessage } from '@/lib/utils/error-helper';
import { formatDate, formatDateTime, formatPosition } from '@/lib/utils/formatters';
import type { EmployeeCheckinItem } from '@/types/employee';
import {
  AttendanceInfoItem,
  AttendanceMethodBadge,
  formatDurationMinutes,
  formatScheduleStatusLabel,
  formatShiftRange,
  getAttendanceStatusMeta,
} from './attendanceUtils';

interface AttendanceDetailSlidePanelProps {
  mode?: 'admin' | 'self';
  attendanceId: string | null;
  initialItem?: EmployeeCheckinItem | null;
  isOpen: boolean;
  onClose: () => void;
}

type DetailTabKey = 'overview' | 'audit';

const DETAIL_TABS: { id: DetailTabKey; label: string }[] = [
  { id: 'overview', label: 'Chi tiết chấm công' },
  { id: 'audit', label: 'Đối soát & Ca trực' },
];

const HOURS = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, '0'));
const MINUTES = Array.from({ length: 60 }, (_, i) => String(i).padStart(2, '0'));

function getVnDateAndTimeNow(): { dateStr: string; timeStr: string } {
  const vnNow = new Date(Date.now() + 7 * 60 * 60 * 1000);
  const year = vnNow.getUTCFullYear();
  const month = String(vnNow.getUTCMonth() + 1).padStart(2, '0');
  const day = String(vnNow.getUTCDate()).padStart(2, '0');
  const hour = String(vnNow.getUTCHours()).padStart(2, '0');
  const minute = String(vnNow.getUTCMinutes()).padStart(2, '0');
  return {
    dateStr: `${year}-${month}-${day}`,
    timeStr: `${hour}:${minute}`,
  };
}

export function AttendanceDetailSlidePanel({
  mode = 'admin',
  attendanceId,
  initialItem = null,
  isOpen,
  onClose,
}: AttendanceDetailSlidePanelProps) {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<DetailTabKey>('overview');

  // Manual check-out popup state
  const [isManualModalOpen, setIsManualModalOpen] = useState(false);
  const [checkOutDate, setCheckOutDate] = useState('');
  const [checkOutTime, setCheckOutTime] = useState('');
  const [manualError, setManualError] = useState<string | null>(null);
  const [isSubmittingManual, setIsSubmittingManual] = useState(false);

  const { data: detailRes, isLoading } = useQuery({
    queryKey: [
      mode === 'self' ? 'staff-my-checkin-detail' : 'admin-employee-checkin-detail',
      attendanceId,
    ],
    queryFn: async () => {
      if (!attendanceId) return null;
      const res =
        mode === 'self'
          ? await staffSelfService.getMyCheckinById(attendanceId)
          : await employeeService.getCheckinById(attendanceId);
      return res.data;
    },
    enabled: isOpen && Boolean(attendanceId),
  });

  if (!isOpen) return null;

  const item: EmployeeCheckinItem | null = detailRes ?? initialItem;
  const statusMeta = item ? getAttendanceStatusMeta(item) : null;
  const canManualCheckOut =
    mode === 'admin' && Boolean(item && item.checkInAt && !item.checkOutAt);

  const scheduledMinutes = item?.scheduledMinutes ?? 0;
  const actualWorkMinutes = item?.actualWorkMinutes ?? null;
  const coveragePercent =
    actualWorkMinutes !== null && scheduledMinutes > 0
      ? Math.min(100, Math.max(0, Math.round((actualWorkMinutes / scheduledMinutes) * 100)))
      : 0;
  const actualWorkHoursLabel =
    actualWorkMinutes !== null && actualWorkMinutes > 0
      ? (() => {
          const hours = actualWorkMinutes / 60;
          if (Number.isInteger(hours)) return `${hours}h`;
          if (actualWorkMinutes < 6) return `${actualWorkMinutes}p`;
          return `${Number(hours.toFixed(1))}h`;
        })()
      : '0h';
  const completionLabel = `${coveragePercent}% - ${actualWorkHoursLabel}`;

  const handleOpenManualModal = () => {
    if (!item) return;
    const { dateStr: todayVn, timeStr: nowTimeVn } = getVnDateAndTimeNow();
    const defaultDate = item.workDate || todayVn;
    const defaultTime =
      defaultDate === todayVn
        ? nowTimeVn
        : item.shiftEndTime
          ? item.shiftEndTime.slice(0, 5)
          : nowTimeVn;

    setCheckOutDate(defaultDate);
    setCheckOutTime(defaultTime);
    setManualError(null);
    setIsManualModalOpen(true);
  };

  const handleSubmitManualCheckOut = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!item || isSubmittingManual) return;

    if (!checkOutDate || !checkOutTime) {
      setManualError('Vui lòng chọn đầy đủ ngày và giờ check-out.');
      return;
    }

    const parsedCheckOut = new Date(`${checkOutDate}T${checkOutTime}:00+07:00`);
    if (Number.isNaN(parsedCheckOut.getTime())) {
      setManualError('Thời gian check-out không hợp lệ.');
      return;
    }

    if (item.checkInAt && parsedCheckOut.getTime() < new Date(item.checkInAt).getTime()) {
      setManualError('Giờ check-out không được sớm hơn giờ check-in.');
      return;
    }

    setIsSubmittingManual(true);
    setManualError(null);

    try {
      const res = await employeeService.manualCheckOutRecord(item.id, {
        checkOutAt: parsedCheckOut.toISOString(),
      });

      setIsManualModalOpen(false);
      showFlashToast('success', res?.data?.message || 'Đã ghi nhận check-out thủ công.');

      void queryClient.invalidateQueries({ queryKey: ['admin-employee-checkin-detail', item.id] });
      void queryClient.invalidateQueries({ queryKey: ['admin-employee-checkins-today'] });
      void queryClient.invalidateQueries({ queryKey: ['admin-employee-checkins-all'] });
      void queryClient.invalidateQueries({ queryKey: ['admin-employee-checkins'] });
      void queryClient.invalidateQueries({ queryKey: ['notifications'] });
      void queryClient.invalidateQueries({ queryKey: ['notifications-unread-count'] });
    } catch (err: unknown) {
      setManualError(getErrorMessage(err) || 'Chấm công tay thất bại. Vui lòng thử lại.');
    } finally {
      setIsSubmittingManual(false);
    }
  };

  return (
    <>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Chi tiết chấm công"
        className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-[1px] animate-in fade-in duration-200"
        onClick={onClose}
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className="w-full sm:w-[620px] min-[1680px]:w-[700px] max-w-full bg-white h-full shadow-[0px_25px_50px_-12px_rgba(0,0,0,0.25)] border-l border-[#E2E8F0] flex flex-col overflow-hidden animate-in slide-in-from-right duration-300"
        >
          <div className="relative pt-4 pb-3 min-[1680px]:pt-6 min-[1680px]:pb-4 pr-4 sm:pr-5 min-[1680px]:pr-6 pl-4 sm:pl-5 min-[1680px]:pl-6 flex flex-wrap items-center justify-between gap-2.5 sm:gap-4 shrink-0 bg-white border-b border-[#F1F5F9]">
            <div className="flex items-center min-h-[24px] min-[1680px]:min-h-[28px] min-w-0">
              <span
                aria-hidden="true"
                className="absolute left-0 top-1/2 -translate-y-1/2 w-[4px] h-5 min-[1680px]:h-6 bg-[#064343] pointer-events-none"
              />
              <h2 className="text-[17px] min-[1680px]:text-[22px] font-bold text-[#011010] leading-snug tracking-[-0.025em]">
                Chi tiết phiên chấm công
              </h2>
            </div>

            <div className="flex items-center gap-2.5 sm:gap-3 shrink-0 ml-auto">
              {statusMeta && (
                <div className="flex items-center gap-2">
                  <span className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#64748B] hidden sm:inline">
                    Trạng thái:
                  </span>
                  <Badge variant={statusMeta.variant}>
                    {statusMeta.label}
                  </Badge>
                </div>
              )}

              <div className="hidden sm:block w-[1px] h-4 bg-[#E2E8F0]" />

              <button
                type="button"
                onClick={onClose}
                className="w-8 h-8 rounded-full bg-[#F5F5F5] hover:bg-[#E5E5E5] text-[#525252] flex items-center justify-center transition-colors cursor-pointer"
                aria-label="Đóng"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="px-4 sm:px-5 min-[1680px]:px-6 pt-3.5 pb-2.5 min-[1680px]:pt-4 min-[1680px]:pb-3 shrink-0 bg-white">
            <Tabs
              tabs={DETAIL_TABS}
              activeTab={activeTab}
              onChange={(tab) => setActiveTab(tab as DetailTabKey)}
              tabClassName="px-3.5 min-[1680px]:px-4 py-1.5 min-[1680px]:py-2 text-[12.5px] min-[1680px]:text-[13px] font-medium whitespace-nowrap"
              className="gap-2 overflow-x-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
            />
          </div>

          <div className="flex-1 overflow-y-auto px-4 sm:px-5 min-[1680px]:px-6 pt-2 pb-6 min-[1680px]:pb-8 space-y-5 min-[1680px]:space-y-6 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
            {isLoading && !item ? (
              <div className="flex flex-col items-center justify-center py-16 min-[1680px]:py-20 text-[#64748B]">
                <Loader2 className="w-7 h-7 min-[1680px]:w-8 min-[1680px]:h-8 animate-spin text-[#064343] mb-3" />
                <p className="text-[13px] min-[1680px]:text-[14px]">Đang tải chi tiết phiên chấm công...</p>
              </div>
            ) : !item ? (
              <TicketEmptyState
                title="Không tìm thấy phiên chấm công"
                subtitle="Dữ liệu chấm công không tồn tại hoặc đã bị xóa khỏi hệ thống."
              />
            ) : activeTab === 'overview' ? (
              <>
                <div className="bg-white">
                  <div className="border-b border-[#F1F5F9] pb-1.5 min-[1680px]:pb-2 mb-3.5 min-[1680px]:mb-4">
                    <h4 className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#011010] tracking-[-0.0074em] uppercase">
                      THÔNG TIN NHÂN VIÊN
                    </h4>
                  </div>
                  <div className="px-2 sm:px-4 min-[1680px]:px-5 grid grid-cols-1 sm:grid-cols-3 gap-x-5 min-[1680px]:gap-x-8 gap-y-4 min-[1680px]:gap-y-6">
                    <AttendanceInfoItem
                      label="Họ và tên"
                      value={item.employeeName || '—'}
                    />
                    <AttendanceInfoItem
                      label="Mã nhân viên"
                      value={
                        mode === 'admin' && item.employeeId ? (
                          <Link
                            href={`/admin/employees/${item.employeeId}`}
                            onClick={onClose}
                            className="font-semibold text-[#064343] hover:underline"
                          >
                            {item.employeeCode || 'Xem hồ sơ'}
                          </Link>
                        ) : (
                          item.employeeCode || '—'
                        )
                      }
                      isHighlight
                    />
                    <AttendanceInfoItem
                      label="Chức vụ"
                      value={formatPosition(item.position)}
                    />
                  </div>
                </div>

                <div className="bg-white">
                  <div className="border-b border-[#F1F5F9] pb-1.5 min-[1680px]:pb-2 mb-3.5 min-[1680px]:mb-4">
                    <h4 className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#011010] tracking-[-0.0074em] uppercase">
                      CA LÀM VIỆC &amp; PHÂN CA
                    </h4>
                  </div>
                  <div className="px-2 sm:px-4 min-[1680px]:px-5 grid grid-cols-1 sm:grid-cols-3 gap-x-5 min-[1680px]:gap-x-8 gap-y-4 min-[1680px]:gap-y-6">
                    <AttendanceInfoItem label="Ngày làm việc" value={formatDate(item.workDate)} />
                    <AttendanceInfoItem
                      label="Ca làm việc"
                      value={
                        item.shiftName
                          ? `${item.shiftName}${item.shiftCode ? ` (${item.shiftCode})` : ''}`
                          : '—'
                      }
                      isHighlight
                    />
                    <AttendanceInfoItem
                      label="Khung giờ chuẩn"
                      value={formatShiftRange(item.shiftStartTime, item.shiftEndTime)}
                    />
                    <AttendanceInfoItem
                      label="Thời lượng ca chuẩn"
                      value={formatDurationMinutes(scheduledMinutes || null)}
                    />
                    <AttendanceInfoItem
                      label="Trạng thái lịch trực"
                      value={formatScheduleStatusLabel(item.scheduleStatus)}
                    />
                    <AttendanceInfoItem
                      label="Người duyệt ca"
                      value={item.approvedByName || 'Hệ thống'}
                    />
                  </div>
                </div>

                <div className="bg-white">
                  <div className="border-b border-[#F1F5F9] pb-1.5 min-[1680px]:pb-2 mb-3.5 min-[1680px]:mb-4">
                    <h4 className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#011010] tracking-[-0.0074em] uppercase">
                      THỜI GIAN CHECK-IN / CHECK-OUT
                    </h4>
                  </div>
                  <div className="px-2 sm:px-4 min-[1680px]:px-5 grid grid-cols-1 sm:grid-cols-3 gap-x-5 min-[1680px]:gap-x-8 gap-y-4 min-[1680px]:gap-y-6">
                    <AttendanceInfoItem
                      label="Giờ check-in thực tế"
                      value={item.checkInAt ? formatDateTime(item.checkInAt) : 'Chưa check-in'}
                    />
                    <AttendanceInfoItem
                      label="Giờ check-out thực tế"
                      value={item.checkOutAt ? formatDateTime(item.checkOutAt) : 'Chưa check-out'}
                    />
                    <AttendanceInfoItem
                      label="Phương thức"
                      value={
                        !item.checkInMethod && !item.checkOutMethod ? (
                          '—'
                        ) : (
                          <AttendanceMethodBadge
                            method={item.checkInMethod}
                            checkOutMethod={item.checkOutMethod}
                          />
                        )
                      }
                    />

                    <AttendanceInfoItem
                      label="Thời gian làm thực tế"
                      value={formatDurationMinutes(actualWorkMinutes)}
                      isHighlight={actualWorkMinutes !== null}
                    />
                    <AttendanceInfoItem
                      label="Đi muộn"
                      value={
                        <span className={item.lateMinutes > 0 ? 'text-[#F97316] font-semibold' : undefined}>
                          {item.lateMinutes} phút
                        </span>
                      }
                    />
                    <AttendanceInfoItem
                      label="Về sớm"
                      value={
                        <span className={item.earlyLeaveMinutes > 0 ? 'text-[#F97316] font-semibold' : undefined}>
                          {item.earlyLeaveMinutes} phút
                        </span>
                      }
                    />
                  </div>
                </div>
              </>
            ) : (
              <div className="bg-white">
                <div className="border-b border-[#F1F5F9] pb-1.5 min-[1680px]:pb-2 mb-3.5 min-[1680px]:mb-4">
                  <h4 className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#011010] tracking-[-0.0074em] uppercase">
                    ĐỐI SOÁT CÔNG &amp; PHÊ DUYỆT CA
                  </h4>
                </div>
                <div className="px-2 sm:px-4 min-[1680px]:px-5 grid grid-cols-1 sm:grid-cols-[auto_auto_auto] sm:justify-between gap-x-6 min-[1680px]:gap-x-8 gap-y-4 min-[1680px]:gap-y-6">
                  <div className="flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0">
                    <span className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#64748B] leading-none">
                      Mức độ hoàn thành ca
                    </span>
                    <div className="flex items-center gap-2 min-h-[21px] min-[1680px]:min-h-[23px] min-w-0">
                      <div className="w-[56px] min-[1680px]:w-[68px] bg-[#E2E8F0] h-2 rounded-full overflow-hidden shrink-0">
                        <div
                          className="h-full rounded-full bg-[#00a676] transition-all duration-300"
                          style={{ width: `${coveragePercent}%` }}
                        />
                      </div>
                      <span className="text-[13px] min-[1680px]:text-[14px] leading-relaxed font-semibold text-[#011010] tabular-nums whitespace-nowrap">
                        {completionLabel}
                      </span>
                    </div>
                  </div>

                  <AttendanceInfoItem
                    label="Thời gian làm thêm"
                    value={`${item.overtimeMinutes ?? 0} phút`}
                  />

                  <AttendanceInfoItem
                    label="Thời điểm duyệt lịch"
                    value={item.approvedAt ? formatDateTime(item.approvedAt) : '—'}
                  />
                </div>
              </div>
            )}
          </div>

          <div className="min-h-[64px] min-[1680px]:min-h-[72px] py-2.5 min-[1680px]:py-3 px-4 sm:px-6 bg-[#F8FAFC] border-t border-[#E2E8F0] flex flex-nowrap items-center justify-end gap-2.5 min-[1680px]:gap-3 shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="h-[36px] min-[1680px]:h-[40px] px-4 min-[1680px]:px-5 min-w-[76px] min-[1680px]:min-w-[80px] bg-white border border-[#E2E8F0] rounded-[10px] text-[12.5px] min-[1680px]:text-[13px] font-medium leading-[20px] text-[#202939] hover:bg-slate-50 transition-colors cursor-pointer flex items-center justify-center shrink-0"
            >
              <span>Đóng</span>
            </button>

            {canManualCheckOut && (
              <button
                type="button"
                onClick={handleOpenManualModal}
                className="h-[36px] min-[1680px]:h-[40px] px-4 min-[1680px]:px-5 bg-[#064343] hover:bg-[#053737] rounded-[10px] text-[12.5px] min-[1680px]:text-[13px] font-medium leading-[20px] text-white shadow-xs transition-colors cursor-pointer inline-flex items-center justify-center gap-1.5 min-[1680px]:gap-2 shrink-0"
              >
                <EditPencilIcon className="w-4 h-4" color="#FFFFFF" />
                <span>Chấm công tay</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Popup xác nhận chấm công tay — đồng bộ UI với popup xác nhận kích hoạt gói tập */}
      {isManualModalOpen && item && (
        <Dialog
          isOpen={isManualModalOpen}
          onClose={() => !isSubmittingManual && setIsManualModalOpen(false)}
          size="md"
          showCloseButton={false}
          className="max-w-[480px] w-full p-0 overflow-visible shadow-[0px_8px_30px_rgba(0,0,0,0.12)] border border-[#E2E8F0] rounded-[16px] bg-white"
        >
          <form onSubmit={handleSubmitManualCheckOut}>
            <div className="flex items-start justify-between gap-4 px-5 min-[1680px]:px-6 pt-4 min-[1680px]:pt-5 pb-3.5 min-[1680px]:pb-4 border-b border-[#F1F5F9]">
              <div>
                <h3 className="text-[16px] min-[1680px]:text-[18px] font-bold text-[#011010] leading-tight">
                  Xác nhận chấm công tay
                </h3>
                <p className="text-[12px] min-[1680px]:text-[13px] text-[#64748B] mt-1">
                  Chọn ngày và giờ check-out cho nhân viên {item.employeeName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsManualModalOpen(false)}
                disabled={isSubmittingManual}
                className="p-1.5 -mr-1 rounded-lg text-[#94A3B8] hover:text-[#0A0A0A] hover:bg-[#F1F5F9] transition-colors cursor-pointer"
                aria-label="Đóng"
              >
                <X className="w-5 h-5 text-[#64748B]" />
              </button>
            </div>

            <div className="p-5 min-[1680px]:p-6 space-y-3.5 min-[1680px]:space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 min-[1680px]:gap-4">
                <div className="space-y-1 min-[1680px]:space-y-1.5">
                  <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#2F3D50] block">
                    Ngày check-out <span className="text-red-500">*</span>
                  </label>
                  <DatePicker
                    value={checkOutDate}
                    onChange={(val) => {
                      setCheckOutDate(val);
                      if (manualError) setManualError(null);
                    }}
                    placeholder="Chọn ngày"
                  />
                </div>

                <div className="space-y-1 min-[1680px]:space-y-1.5">
                  <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#2F3D50] block">
                    Giờ check-out <span className="text-red-500">*</span>
                  </label>
                  {(() => {
                    const [selectedHour = '00', selectedMinute = '00'] = (checkOutTime || '00:00').split(':');
                    return (
                      <div className="flex items-center gap-1.5">
                        <Select
                          value={selectedHour}
                          onValueChange={(h) => {
                            setCheckOutTime(`${h}:${selectedMinute}`);
                            if (manualError) setManualError(null);
                          }}
                        >
                          <SelectTrigger className="h-[38px] min-[1680px]:h-[42px] bg-slate-50 border-[#E2E8F0] rounded-[8px] px-2.5 text-[13px] min-[1680px]:text-[14px] text-[#2F3D50] tabular-nums hover:border-[#064343] focus:bg-white">
                            <SelectValue placeholder="Giờ" />
                          </SelectTrigger>
                          <SelectContent className="z-[200] max-h-[240px] min-w-[82px]">
                            {HOURS.map((h) => (
                              <SelectItem key={h} value={h} className="tabular-nums py-2 px-3">
                                {h}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>

                        <span className="text-[#64748B] font-semibold shrink-0">:</span>

                        <Select
                          value={selectedMinute}
                          onValueChange={(m) => {
                            setCheckOutTime(`${selectedHour}:${m}`);
                            if (manualError) setManualError(null);
                          }}
                        >
                          <SelectTrigger className="h-[38px] min-[1680px]:h-[42px] bg-slate-50 border-[#E2E8F0] rounded-[8px] px-2.5 text-[13px] min-[1680px]:text-[14px] text-[#2F3D50] tabular-nums hover:border-[#064343] focus:bg-white">
                            <SelectValue placeholder="Phút" />
                          </SelectTrigger>
                          <SelectContent className="z-[200] max-h-[240px] min-w-[82px]">
                            {MINUTES.map((m) => (
                              <SelectItem key={m} value={m} className="tabular-nums py-2 px-3">
                                {m}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    );
                  })()}
                </div>
              </div>

              {manualError && (
                <p className="text-[11.5px] min-[1680px]:text-[12px] text-[#EE464C] leading-none pt-1">{manualError}</p>
              )}
            </div>

            <div className="min-h-[64px] min-[1680px]:min-h-[72px] py-2.5 min-[1680px]:py-3 px-4 sm:px-6 bg-[#F8FAFC] border-t border-[#E2E8F0] flex flex-nowrap items-center justify-end gap-2.5 min-[1680px]:gap-3 rounded-b-[16px]">
              <button
                type="button"
                onClick={() => setIsManualModalOpen(false)}
                disabled={isSubmittingManual}
                className="h-[36px] min-[1680px]:h-[40px] px-4 min-[1680px]:px-5 bg-white border border-[#E2E8F0] rounded-[10px] text-[12.5px] min-[1680px]:text-[13px] font-medium text-[#202939] hover:bg-slate-50 transition-colors cursor-pointer shrink-0"
              >
                Đóng
              </button>
              <button
                type="submit"
                disabled={isSubmittingManual}
                className="h-[36px] min-[1680px]:h-[40px] px-4 min-[1680px]:px-5 bg-[#064343] hover:bg-[#053737] rounded-[10px] text-[12.5px] min-[1680px]:text-[13px] font-normal text-white transition-colors cursor-pointer shrink-0 disabled:opacity-50"
              >
                {isSubmittingManual ? 'Đang xử lý...' : 'Xác nhận check-out'}
              </button>
            </div>
          </form>
        </Dialog>
      )}
    </>
  );
}

export default AttendanceDetailSlidePanel;
