'use client';

import React, { useState } from 'react';
import { EmployeeAttendanceTable } from '@/components/admin/attendance/EmployeeAttendanceTable';
import { AttendanceDetailSlidePanel } from '@/components/admin/attendance/AttendanceDetailSlidePanel';
import type { EmployeeCheckinItem } from '@/types/employee';

export function MyAttendanceView() {
  const [selectedRecord, setSelectedRecord] = useState<EmployeeCheckinItem | null>(null);

  return (
    <div className="w-full flex-1 flex flex-col">
      <EmployeeAttendanceTable
        mode="self"
        title="Lịch sử chấm công"
        subtitle="Danh sách các phiên check-in, check-out cá nhân của bạn trong hệ thống"
        onSelectRecord={(record) => setSelectedRecord(record)}
      />

      <AttendanceDetailSlidePanel
        mode="self"
        attendanceId={selectedRecord?.id ?? null}
        initialItem={selectedRecord}
        isOpen={Boolean(selectedRecord)}
        onClose={() => setSelectedRecord(null)}
      />
    </div>
  );
}

export default MyAttendanceView;
