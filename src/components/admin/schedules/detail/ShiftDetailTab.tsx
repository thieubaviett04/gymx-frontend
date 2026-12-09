'use client';

import React, { useMemo } from 'react';
import { Clock, UserPlus } from 'lucide-react';
import {
  Badge,
  DataTable,
  InfoItem,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  type ColumnDef,
} from '@/components/ui';
import { cn } from '@/lib/utils';
import { formatDateTime } from '@/lib/utils/formatters';
import {
  formatEmployeePosition,
  SCHEDULE_STATUS_LABELS,
  type ScheduleRegistration,
} from '@/types/schedule';
import type { SubstituteTarget } from '../SubstituteEmployeeModal';
import {
  formatFullDateSlash,
  formatShortDate,
  getBadgeVariant,
  type SelectedScheduleContext,
  type WeekDayScheduleRow,
} from './scheduleDetailHelpers';

interface ShiftDetailTabProps {
  activeCtx: SelectedScheduleContext;
  activeRow: WeekDayScheduleRow | null;
  scheduledWeekRows: WeekDayScheduleRow[];
  todayIso: string;
  onSelectScheduleId: (scheduleId: string) => void;
  onOpenSubstitute?: (target: SubstituteTarget) => void;
}

const CO_SHIFT_STATUS_RANK: Record<string, number> = {
  APPROVED: 0,
  COMPLETED: 0,
  REGISTERED: 1,
  REJECTED: 2,
  CANCELLED: 3,
  ABSENT: 4,
};

export function ShiftDetailTab({
  activeCtx,
  activeRow,
  scheduledWeekRows,
  todayIso,
  onSelectScheduleId,
  onOpenSubstitute,
}: ShiftDetailTabProps) {
  const { reg, shiftName, startTime, endTime, workDate, maxEmployees, approvedCount } =
    activeCtx;
  const isPastDate = workDate < todayIso;
  const isFull = approvedCount >= maxEmployees;

  const { coShiftList, approvedTrainers, approvedReceptionists, pendingInShift } =
    useMemo(() => {
      const rawList = activeRow?.shiftRegistrations?.length
        ? activeRow.shiftRegistrations
        : [reg];
      const sorted = [...rawList].sort(
        (a, b) => (CO_SHIFT_STATUS_RANK[a.status] ?? 9) - (CO_SHIFT_STATUS_RANK[b.status] ?? 9)
      );
      const trainers = sorted.filter(
        (r) =>
          (r.status === 'APPROVED' || r.status === 'COMPLETED') &&
          (r.position || '').toUpperCase() === 'TRAINER'
      ).length;
      const receptionists = sorted.filter(
        (r) =>
          (r.status === 'APPROVED' || r.status === 'COMPLETED') &&
          (r.position || '').toUpperCase() !== 'TRAINER'
      ).length;
      const pending = sorted.filter((r) => r.status === 'REGISTERED').length;
      return {
        coShiftList: sorted,
        approvedTrainers: trainers,
        approvedReceptionists: receptionists,
        pendingInShift: pending,
      };
    }, [activeRow?.shiftRegistrations, reg]);

  const capacityRatio =
    maxEmployees > 0 ? Math.min(100, Math.round((approvedCount / maxEmployees) * 100)) : 0;
  const isOverCapacity = maxEmployees > 0 && approvedCount > maxEmployees;
  const remainingSlots = Math.max(0, maxEmployees - approvedCount);

  const coShiftColumns = useMemo<ColumnDef<ScheduleRegistration>[]>(
    () => [
      {
        key: 'employee',
        header: 'Nhân viên',
        width: 'w-[34%]',
        render: (r) => (
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span
                className={cn(
                  'text-[13px] truncate',
                  r.employeeId === reg.employeeId
                    ? 'font-semibold text-[#064343]'
                    : 'font-medium text-[#011010]'
                )}
              >
                {r.employeeName}
              </span>
              {r.employeeId === reg.employeeId && (
                <span className="text-[11px] px-1.5 py-0.5 rounded bg-[#064343]/10 text-[#064343] font-medium shrink-0">
                  Đang xem
                </span>
              )}
            </div>
            {r.employeeCode && (
              <span className="text-[11.5px] text-[#64748B] block">
                {r.employeeCode}
              </span>
            )}
          </div>
        ),
      },
      {
        key: 'position',
        header: 'Vai trò trực',
        width: 'w-[22%]',
        className: 'whitespace-nowrap',
        render: (r) => (
          <span className="text-[13px] text-[#202939]">
            {(r.position || '').toUpperCase() === 'TRAINER'
              ? 'PT trực sàn'
              : formatEmployeePosition(r.position)}
          </span>
        ),
      },
      {
        key: 'status',
        header: 'Trạng thái',
        width: 'w-[20%]',
        className: 'whitespace-nowrap',
        render: (r) => (
          <Badge
            variant={getBadgeVariant(r.status)}
            className="text-[12px] font-normal px-2.5 py-0.5 rounded-[6px]"
          >
            {SCHEDULE_STATUS_LABELS[r.status] || r.status}
          </Badge>
        ),
      },
      {
        key: 'note',
        header: 'Ghi chú',
        width: 'w-[24%]',
        truncate: true,
        render: (r) => (
          <span
            className="text-[12.5px] text-[#64748B] truncate block"
            title={r.note || undefined}
          >
            {r.note || '—'}
          </span>
        ),
      },
    ],
    [reg.employeeId]
  );

  return (
    <>
      {scheduledWeekRows.length > 1 && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 bg-[#F8FAFC] border border-[#E2E8F0] rounded-[10px] px-4 py-3">
          <div className="min-w-0">
            <span className="text-[13px] font-medium text-[#011010] block">
              Ca làm việc trong tuần
            </span>
            <span className="text-[12px] text-[#64748B]">
              Chọn ngày/ca khác của {reg.employeeName} để kiểm tra nhanh
            </span>
          </div>
          <Select value={reg.scheduleId} onValueChange={onSelectScheduleId}>
            <SelectTrigger className="w-full sm:w-[310px] h-[38px] bg-white border-[#CBD5E1] text-[13px] text-[#011010] rounded-[8px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {scheduledWeekRows.map((row) => {
                if (!row.reg) return null;
                return (
                  <SelectItem
                    key={row.id}
                    value={row.reg.scheduleId}
                    className="text-[13px]"
                  >
                    {row.dayLabel} ({formatShortDate(row.workDate)}) · {row.shiftName} (
                    {row.startTime.slice(0, 5)}–{row.endTime.slice(0, 5)})
                  </SelectItem>
                );
              })}
            </SelectContent>
          </Select>
        </div>
      )}

      <div className="space-y-3 min-[1680px]:space-y-4">
        <div className="border-b border-[#F1F5F9] pb-1.5 min-[1680px]:pb-2">
          <h4 className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#011010] uppercase tracking-[-0.0074em]">
            THÔNG TIN CA ĐANG CHỌN ({shiftName} · {formatFullDateSlash(workDate)})
          </h4>
        </div>
        <div className="px-2 grid grid-cols-1 sm:grid-cols-3 gap-x-5 min-[1680px]:gap-x-6 gap-y-4 min-[1680px]:gap-y-5">
          <InfoItem label="Nhân viên" value={reg.employeeName} isHighlight />
          <InfoItem label="Ca làm việc" value={shiftName} />
          <InfoItem
            label="Khung giờ"
            value={
              <span className="inline-flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-[#64748B]" />
                <span>
                  {startTime.slice(0, 5)} – {endTime.slice(0, 5)}
                </span>
              </span>
            }
          />
          <InfoItem label="Ngày làm việc" value={formatFullDateSlash(workDate)} />
          <InfoItem
            label="Đăng ký lúc"
            value={reg.registeredAt ? formatDateTime(reg.registeredAt) : '—'}
          />
          <InfoItem
            label="Tình trạng chấm công"
            value={
              reg.hasAttendance ? (
                <span className="text-[#064343] font-semibold">
                  Đã ghi nhận chấm công
                </span>
              ) : (
                <span className="text-[#64748B] font-normal">Chưa chấm công</span>
              )
            }
          />
          {reg.approvedAt && (
            <InfoItem label="Đã duyệt lúc" value={formatDateTime(reg.approvedAt)} />
          )}
          {reg.rejectedAt && (
            <InfoItem label="Từ chối lúc" value={formatDateTime(reg.rejectedAt)} />
          )}
          <InfoItem
            label="Ghi chú"
            value={reg.note || '—'}
            className={cn(
              !reg.approvedAt && !reg.rejectedAt ? 'sm:col-span-3' : 'sm:col-span-2'
            )}
          />
          {reg.rejectionReason && (
            <InfoItem
              label="Lý do từ chối"
              value={<span className="text-[#DC2626]">{reg.rejectionReason}</span>}
              className="sm:col-span-3"
            />
          )}
        </div>
      </div>

      <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-[12px] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="text-[12.5px] min-[1680px]:text-[13px] font-semibold text-[#011010]">
              Định biên ca {shiftName}:
            </span>
            <span className="text-[13px] min-[1680px]:text-[14px] font-bold text-[#064343] tabular-nums">
              {approvedCount} / {maxEmployees > 0 ? maxEmployees : '—'} nhân sự
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Badge
              variant={
                isOverCapacity
                  ? 'discontinued'
                  : isFull
                  ? 'active'
                  : 'upcoming'
              }
              className="text-[12px] font-normal px-2.5 py-0.5 rounded-[6px]"
            >
              {isOverCapacity
                ? `Vượt định biên (${approvedCount - maxEmployees})`
                : isFull
                ? 'Đã đủ nhân sự'
                : `Còn thiếu ${remainingSlots} vị trí`}
            </Badge>
            {!isPastDate && !isFull && onOpenSubstitute && (
              <button
                type="button"
                onClick={() =>
                  onOpenSubstitute({
                    workDate,
                    shiftId: activeCtx.shiftId,
                    replacingEmployeeId: reg.employeeId,
                    replacingEmployeeName: reg.employeeName,
                  })
                }
                className="h-7 px-2.5 rounded-[6px] bg-[#064343] hover:bg-[#053737] text-white text-[12px] font-normal inline-flex items-center gap-1 cursor-pointer transition-colors"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>Chọn người thay</span>
              </button>
            )}
          </div>
        </div>

        <div className="h-2 w-full rounded-full bg-[#E2E8F0] overflow-hidden">
          <div
            className={cn(
              'h-full rounded-full transition-all duration-300',
              isOverCapacity
                ? 'bg-[#EE464C]'
                : isFull
                ? 'bg-[#00A676]'
                : 'bg-[#064343]'
            )}
            style={{ width: `${capacityRatio}%` }}
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 text-[12px]">
          <span className="px-2.5 py-1 rounded-[6px] bg-white border border-[#E2E8F0] text-[#202939] font-medium">
            Lễ tân đã duyệt: <strong className="text-[#064343]">{approvedReceptionists}</strong>
          </span>
          <span className="px-2.5 py-1 rounded-[6px] bg-white border border-[#E2E8F0] text-[#202939] font-medium">
            PT trực sàn đã duyệt: <strong className="text-[#064343]">{approvedTrainers}</strong>
          </span>
          {pendingInShift > 0 && (
            <span className="px-2.5 py-1 rounded-[6px] bg-[#FEF9C3]/70 border border-[#FDE68A] text-[#92400E] font-medium">
              Đang chờ duyệt: <strong>{pendingInShift}</strong>
            </span>
          )}
        </div>
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between border-b border-[#F1F5F9] pb-2">
          <h4 className="text-[13px] font-semibold text-[#011010] uppercase tracking-[-0.0074em]">
            NHÂN SỰ CÙNG CA ({shiftName} · {formatShortDate(workDate)})
          </h4>
          <span className="text-[12px] text-[#64748B]">
            Tổng {coShiftList.length} lượt đăng ký
          </span>
        </div>

        <DataTable<ScheduleRegistration>
          columns={coShiftColumns}
          data={coShiftList}
          keyExtractor={(r) => r.scheduleId}
          rowHeightClass="h-[37px] min-[1680px]:h-[44px]"
          tableClassName="w-full min-w-[540px] sm:min-w-full"
        />
      </div>
    </>
  );
}
