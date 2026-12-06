import React from 'react';
import { ScheduleWeeklyDetailView } from '@/components/admin/schedules';

export const metadata = {
  title: 'Chi tiết đơn đăng ký lịch tuần | GymX Admin',
  description: 'Theo dõi và xét duyệt lịch đăng ký làm việc theo tuần của nhân viên GymX',
};

export default async function ScheduleWeeklyDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ employeeId?: string; workDate?: string; from?: string }>;
}) {
  const { id } = await params;
  const sp = await searchParams;

  return (
    <ScheduleWeeklyDetailView
      scheduleId={id}
      initialEmployeeId={sp.employeeId}
      initialWorkDate={sp.workDate}
      fromTab={sp.from}
    />
  );
}
