'use client';

import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Loader2, X } from 'lucide-react';
import { Link } from '@/i18n/routing';
import { employeeService } from '@/lib/api';
import { Badge, Tabs } from '@/components/ui';
import { TicketEmptyState } from '@/components/admin/member-packages/shared/TicketEmptyState';
import { formatDate, formatDateTime, formatPosition } from '@/lib/utils/formatters';
import { getMediaUrl } from '@/lib/utils/media-url';
import type { EmployeeCheckinItem } from '@/types/employee';
import {
  AttendanceInfoItem,
  AttendanceMethodBadge,
  formatAttendanceMethod,
  formatDurationMinutes,
  formatScheduleStatusLabel,
  formatShiftRange,
  getAttendanceStatusMeta,
} from './attendanceUtils';

interface AttendanceDetailSlidePanelProps {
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

export function AttendanceDetailSlidePanel({
  attendanceId,
  initialItem = null,
  isOpen,
  onClose,
}: AttendanceDetailSlidePanelProps) {
  const [activeTab, setActiveTab] = useState<DetailTabKey>('overview');

  const { data: detailRes, isLoading } = useQuery({
    queryKey: ['admin-employee-checkin-detail', attendanceId],
    queryFn: async () => {
      if (!attendanceId) return null;
      const res = await employeeService.getCheckinById(attendanceId);
      return res.data;
    },
    enabled: isOpen && Boolean(attendanceId),
  });

  if (!isOpen) return null;

  const item: EmployeeCheckinItem | null = detailRes ?? initialItem;
  const statusMeta = item ? getAttendanceStatusMeta(item) : null;

  const scheduledMinutes = item?.scheduledMinutes ?? 0;
  const actualWorkMinutes = item?.actualWorkMinutes ?? null;
  const coveragePercent =
    actualWorkMinutes !== null && scheduledMinutes > 0
      ? Math.min(100, Math.max(0, Math.round((actualWorkMinutes / scheduledMinutes) * 100)))
      : 0;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Chi tiết chấm công"
      className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-[1px] animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:w-[950px] max-w-full bg-white h-full shadow-[0px_25px_50px_-12px_rgba(0,0,0,0.25)] border-l border-[#E2E8F0] flex flex-col overflow-hidden animate-in slide-in-from-right duration-300"
      >
        <div className="pt-6 pb-4 pr-6 pl-0 flex items-center justify-between shrink-0 bg-white border-b border-[#F1F5F9]">
          <div className="flex items-center h-[28px] border-l-[4px] border-[#064343] pl-5">
            <h2 className="text-[20px] sm:text-[22px] font-bold text-[#011010] leading-none tracking-[-0.025em]">
              Chi tiết phiên chấm công
            </h2>
          </div>

          <div className="flex items-center gap-3 sm:gap-4">
            {statusMeta && (
              <div className="flex items-center gap-2">
                <span className="text-[13px] font-medium text-[#64748B] hidden sm:inline">
                  Trạng thái:
                </span>
                <Badge
                  variant={statusMeta.variant}
                  className="text-[13px] font-normal leading-[16px] px-2.5 py-[3px] rounded-[6px]"
                >
                  {statusMeta.label}
                </Badge>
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

        <div className="px-6 py-5 shrink-0 bg-white">
          <Tabs
            tabs={DETAIL_TABS}
            activeTab={activeTab}
            onChange={(tab) => setActiveTab(tab as DetailTabKey)}
            tabClassName="px-3.5 py-2 text-[13px] font-medium whitespace-nowrap"
            className="gap-2 overflow-x-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
          />
        </div>

        <div className="flex-1 overflow-y-auto px-6 pt-1 pb-8 space-y-8 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
          {isLoading && !item ? (
            <div className="flex flex-col items-center justify-center py-20 text-[#64748B]">
              <Loader2 className="w-8 h-8 animate-spin text-[#064343] mb-3" />
              <p className="text-[14px]">Đang tải chi tiết phiên chấm công...</p>
            </div>
          ) : !item ? (
            <TicketEmptyState
              title="Không tìm thấy phiên chấm công"
              subtitle="Dữ liệu chấm công không tồn tại hoặc đã bị xóa khỏi hệ thống."
            />
          ) : activeTab === 'overview' ? (
            <>
              <div className="bg-white rounded-xl">
                <div className="border-b border-[#F1F5F9] pb-2 mb-4">
                  <h4 className="text-[13px] font-semibold text-[#011010] tracking-[-0.0074em] uppercase">
                    THÔNG TIN NHÂN VIÊN
                  </h4>
                </div>
                <div className="px-5 grid grid-cols-1 sm:grid-cols-3 gap-x-8 gap-y-7 sm:gap-y-8">
                  <AttendanceInfoItem
                    label="Họ và tên"
                    value={
                      <span className="inline-flex items-center gap-2.5">
                        <span className="relative w-7 h-7 rounded-full overflow-hidden bg-[#064343] text-white shrink-0 flex items-center justify-center text-[11px] font-semibold">
                          <span>{item.employeeName?.trim()?.charAt(0)?.toUpperCase() || 'N'}</span>
                          {item.employeeAvatarUrl && (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={getMediaUrl(item.employeeAvatarUrl)}
                              alt={item.employeeName}
                              onError={(e) => {
                                (e.target as HTMLElement).style.display = 'none';
                              }}
                              className="absolute inset-0 w-full h-full object-cover"
                            />
                          )}
                        </span>
                        <span className="font-medium text-[#011010]">{item.employeeName || '—'}</span>
                      </span>
                    }
                  />
                  <AttendanceInfoItem
                    label="Mã nhân viên"
                    value={
                      item.employeeId ? (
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

              <div className="bg-white rounded-xl">
                <div className="border-b border-[#F1F5F9] pb-2 mb-4">
                  <h4 className="text-[13px] font-semibold text-[#011010] tracking-[-0.0074em] uppercase">
                    CA LÀM VIỆC &amp; PHÂN CA
                  </h4>
                </div>
                <div className="px-5 grid grid-cols-1 sm:grid-cols-3 gap-x-8 gap-y-7 sm:gap-y-8">
                  <AttendanceInfoItem label="Ngày làm việc" value={formatDate(item.workDate)} isHighlight />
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

              <div className="bg-white rounded-xl">
                <div className="border-b border-[#F1F5F9] pb-2 mb-4">
                  <h4 className="text-[13px] font-semibold text-[#011010] tracking-[-0.0074em] uppercase">
                    THỜI GIAN CHECK-IN / CHECK-OUT
                  </h4>
                </div>
                <div className="px-5 grid grid-cols-1 sm:grid-cols-3 gap-x-8 gap-y-7 sm:gap-y-8">
                  <AttendanceInfoItem
                    label="Giờ check-in thực tế"
                    value={item.checkInAt ? formatDateTime(item.checkInAt) : 'Chưa check-in'}
                    isHighlight={Boolean(item.checkInAt)}
                  />
                  <AttendanceInfoItem
                    label="Giờ check-out thực tế"
                    value={item.checkOutAt ? formatDateTime(item.checkOutAt) : 'Chưa check-out'}
                  />
                  <AttendanceInfoItem
                    label="Phương thức"
                    value={(() => {
                      const inM = item.checkInMethod;
                      const outM = item.checkOutMethod;
                      if (!inM && !outM) return '—';
                      if (!outM || inM === outM) {
                        return <AttendanceMethodBadge method={inM || outM} />;
                      }
                      if (!inM) return <AttendanceMethodBadge method={outM} />;
                      return (
                        <span className="text-[13.5px] text-[#011010]">
                          Vào: {formatAttendanceMethod(inM)} · Ra: {formatAttendanceMethod(outM)}
                        </span>
                      );
                    })()}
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
            <div className="bg-white rounded-xl">
              <div className="border-b border-[#F1F5F9] pb-2 mb-4">
                <h4 className="text-[13px] font-semibold text-[#011010] tracking-[-0.0074em] uppercase">
                  ĐỐI SOÁT CÔNG &amp; PHÊ DUYỆT CA
                </h4>
              </div>
              <div className="px-5 grid grid-cols-1 sm:grid-cols-3 gap-x-8 gap-y-7 sm:gap-y-8">
                <div className="flex flex-col gap-1.5 min-w-0">
                  <span className="text-[13px] font-medium text-[#64748B] leading-none">
                    Mức độ hoàn thành ca
                  </span>
                  <div className="flex items-center gap-2.5 pt-0.5">
                    <div className="w-[70px] bg-[#E2E8F0] h-2 rounded-full overflow-hidden shrink-0">
                      <div
                        className="h-full rounded-full bg-[#00a676] transition-all duration-300"
                        style={{ width: `${coveragePercent}%` }}
                      />
                    </div>
                    <span className="text-[13.5px] font-semibold text-[#011010] whitespace-nowrap">
                      {actualWorkMinutes !== null && scheduledMinutes > 0
                        ? `${coveragePercent}% (${formatDurationMinutes(actualWorkMinutes)})`
                        : 'Chưa đủ dữ liệu'}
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

                {(item.note || item.scheduleNote) && (
                  <div className="sm:col-span-3 pt-3 border-t border-[#F1F5F9]">
                    <AttendanceInfoItem
                      label="Ghi chú"
                      value={item.note || item.scheduleNote}
                    />
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default AttendanceDetailSlidePanel;
