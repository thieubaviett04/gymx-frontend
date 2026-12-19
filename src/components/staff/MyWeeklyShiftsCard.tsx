'use client';

import React, { useMemo } from 'react';
import { Link } from '@/i18n/routing';
import { Badge, Button, DataTable, type ColumnDef } from '@/components/ui';
import { FigmaCalendarIcon } from '@/components/ui/date-picker';
import { PopArrowUpRightIcon } from '@/components/ui/icons';
import { EmptyState } from '@/components/shared';
import { cn } from '@/lib/utils';

export interface WeeklyShiftSummaryItem {
  scheduleId: string;
  date: string;
  shiftName: string;
  startTime: string;
  endTime: string;
  status: string;
  isToday: boolean;
  hasAttendance?: boolean;
  checkInAt?: string | null;
  checkOutAt?: string | null;
  note?: string | null;
}

interface WeeklyScheduleDayLike {
  date: string;
  shifts?: Array<{
    shiftName: string;
    startTime: string;
    endTime: string;
    registrations?: Array<{
      scheduleId: string;
      status: string;
      hasAttendance?: boolean;
      checkInAt?: string | null;
      checkOutAt?: string | null;
      note?: string | null;
    }>;
  }>;
}

const SCHEDULE_STATUS_BADGE: Record<
  string,
  { label: string; variant: 'active' | 'inactive' | 'warning' }
> = {
  APPROVED: { label: 'Đã duyệt', variant: 'active' },
  REGISTERED: { label: 'Chờ duyệt', variant: 'warning' },
  COMPLETED: { label: 'Hoàn thành', variant: 'active' },
  REJECTED: { label: 'Từ chối', variant: 'inactive' },
  CANCELLED: { label: 'Đã hủy', variant: 'inactive' },
};

const WEEKDAY_VN = ['Chủ nhật', 'Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7'];

export function getVnTodayAndMonday() {
  const vnNow = new Date(Date.now() + 7 * 60 * 60 * 1000);
  const year = vnNow.getUTCFullYear();
  const month = String(vnNow.getUTCMonth() + 1).padStart(2, '0');
  const day = String(vnNow.getUTCDate()).padStart(2, '0');
  const todayIso = `${year}-${month}-${day}`;

  const dayOfWeek = vnNow.getUTCDay();
  const diffToMon = (7 + (dayOfWeek - 1)) % 7;
  const mon = new Date(vnNow);
  mon.setUTCDate(vnNow.getUTCDate() - diffToMon);
  const weekStart = `${mon.getUTCFullYear()}-${String(mon.getUTCMonth() + 1).padStart(2, '0')}-${String(mon.getUTCDate()).padStart(2, '0')}`;

  return { todayIso, weekStart };
}

export function extractWeeklyShifts(
  days: WeeklyScheduleDayLike[] | undefined,
  todayIso: string,
): WeeklyShiftSummaryItem[] {
  if (!days || days.length === 0) return [];
  const list: WeeklyShiftSummaryItem[] = [];

  for (const day of days) {
    for (const shift of day.shifts ?? []) {
      for (const reg of shift.registrations ?? []) {
        list.push({
          scheduleId: reg.scheduleId,
          date: day.date,
          shiftName: shift.shiftName,
          startTime: shift.startTime,
          endTime: shift.endTime,
          status: reg.status,
          isToday: day.date === todayIso,
          hasAttendance: reg.hasAttendance,
          checkInAt: reg.checkInAt,
          checkOutAt: reg.checkOutAt,
          note: reg.note,
        });
      }
    }
  }
  return list;
}

function getWeekdayLabel(iso: string) {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  return WEEKDAY_VN[dt.getDay()] ?? '';
}

function formatDateVn(iso: string) {
  const [y, m, d] = iso.split('-');
  if (!y || !m || !d) return iso;
  return `${d}/${m}/${y}`;
}

function formatClock(iso?: string | null) {
  if (!iso) return null;
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return null;
  return dt.toLocaleTimeString('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: 'Asia/Ho_Chi_Minh',
  });
}

interface MyWeeklyShiftsContentProps {
  shifts: WeeklyShiftSummaryItem[];
  isLoading: boolean;
  scheduleHref: string;
  emptyTitle?: string;
  emptyDescription?: string;
}

export function MyWeeklyShiftsContent({
  shifts,
  isLoading,
  scheduleHref,
  emptyTitle = 'Chưa có lịch trực tuần này',
  emptyDescription = 'Đăng ký ca để được duyệt lịch trực.',
}: MyWeeklyShiftsContentProps) {
  const columns = useMemo<ColumnDef<WeeklyShiftSummaryItem>[]>(
    () => [
      {
        key: 'stt',
        header: 'STT',
        width: 'w-[5%]',
        render: (_item, idx) => idx + 1,
      },
      {
        key: 'weekday',
        header: 'Thứ',
        width: 'w-[14%]',
        className: 'whitespace-nowrap',
        render: (item) => (
          <div className="inline-flex items-center gap-1.5">
            <span className="text-[13px] text-[#011010]">{getWeekdayLabel(item.date)}</span>
            {item.isToday && (
              <span className="px-1.5 py-0.5 rounded-[5px] text-[10.5px] font-medium bg-[#064343]/10 text-[#064343]">
                Hôm nay
              </span>
            )}
          </div>
        ),
      },
      {
        key: 'date',
        header: 'Ngày làm việc',
        width: 'w-[13%]',
        className: 'whitespace-nowrap tabular-nums text-[#202939]',
        render: (item) => formatDateVn(item.date),
      },
      {
        key: 'shiftName',
        header: 'Ca làm việc',
        width: 'w-[15%]',
        truncate: true,
        render: (item) => (
          <span className="text-[13px] font-medium text-[#064343]">{item.shiftName}</span>
        ),
      },
      {
        key: 'timeRange',
        header: 'Khung giờ',
        width: 'w-[14%]',
        className: 'whitespace-nowrap tabular-nums text-[#475569]',
        render: (item) => `${item.startTime.slice(0, 5)} – ${item.endTime.slice(0, 5)}`,
      },
      {
        key: 'attendance',
        header: 'Chấm công',
        width: 'w-[16%]',
        className: 'whitespace-nowrap tabular-nums',
        render: (item) => {
          const checkIn = formatClock(item.checkInAt);
          const checkOut = formatClock(item.checkOutAt);
          if (!item.hasAttendance && !checkIn) {
            return <span className="text-[12.5px] text-[#94A3B8]">Chưa chấm công</span>;
          }
          return (
            <span className="text-[12.5px] text-[#202939]">
              {checkIn ? `Vào ${checkIn}` : '—'}
              {checkOut ? ` · Ra ${checkOut}` : ''}
            </span>
          );
        },
      },
      {
        key: 'note',
        header: 'Ghi chú',
        width: 'w-[11%]',
        truncate: true,
        render: (item) => (
          <span className="text-[12.5px] text-[#64748B] truncate block" title={item.note || ''}>
            {item.note || '—'}
          </span>
        ),
      },
      {
        key: 'status',
        header: 'Trạng thái',
        width: 'w-[12%]',
        className: 'whitespace-nowrap',
        render: (item) => {
          const badge = SCHEDULE_STATUS_BADGE[item.status] ?? {
            label: item.status,
            variant: 'warning' as const,
          };
          return <Badge variant={badge.variant}>{badge.label}</Badge>;
        },
      },
    ],
    [],
  );

  return (
    <DataTable
      columns={columns}
      data={shifts}
      isLoading={isLoading}
      keyExtractor={(item) => item.scheduleId}
      tableClassName="w-full min-w-[760px] lg:min-w-full"
      rowHeightClass="h-[37px] min-[1680px]:h-[43px]"
      skeletonRowCount={4}
      emptyState={
        <EmptyState
          illustration="calendar"
          size="sm"
          title={emptyTitle}
          description={emptyDescription}
          action={
            <Button asChild variant="secondary" size="sm" className="gap-2 cursor-pointer">
              <Link href={scheduleHref}>
                <FigmaCalendarIcon
                  className="size-[17px] shrink-0"
                  frameStrokeWidth={0.35}
                />
                <span>Đăng ký ca</span>
              </Link>
            </Button>
          }
        />
      }
    />
  );
}

interface MyWeeklyShiftsCardProps extends MyWeeklyShiftsContentProps {
  title: string;
  linkLabel: string;
  className?: string;
}

export function MyWeeklyShiftsCard({
  title,
  linkLabel,
  className,
  ...contentProps
}: MyWeeklyShiftsCardProps) {
  return (
    <div
      className={cn(
        'bg-white rounded-[8px] border border-[#E2E8F0] px-4 sm:px-5 min-[1680px]:px-6 py-4 min-[1680px]:py-5 shadow-xs flex flex-col gap-4',
        className,
      )}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="relative flex items-center min-h-[24px]">
          <span className="absolute -left-4 sm:-left-5 min-[1680px]:-left-6 top-1/2 -translate-y-1/2 w-[4px] h-5 bg-[#064343] pointer-events-none" />
          <h2 className="text-[16px] min-[1680px]:text-[18px] font-bold text-[#011010] leading-none tracking-[-0.02em]">
            {title}
          </h2>
        </div>
        <Link
          href={contentProps.scheduleHref}
          title={linkLabel}
          aria-label={linkLabel}
          className="w-8 h-8 rounded-[8px] border border-[#E2E8F0] bg-white hover:border-[#064343]/35 hover:bg-[#F0F5F5]/60 text-[#064343] inline-flex items-center justify-center transition-colors shrink-0"
        >
          <PopArrowUpRightIcon size={16} className="w-4 h-4 shrink-0" />
        </Link>
      </div>

      <MyWeeklyShiftsContent {...contentProps} />
    </div>
  );
}

export default MyWeeklyShiftsCard;
