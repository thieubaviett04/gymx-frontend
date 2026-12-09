'use client';

import React, { useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { AttendanceDetailSlidePanel } from '@/components/admin/attendance/AttendanceDetailSlidePanel';
import { EmployeeAttendanceTable } from '@/components/admin/attendance/EmployeeAttendanceTable';
import type { EmployeeCheckinItem } from '@/types/employee';

export default function AdminAttendanceHistoryPage() {
  const searchParams = useSearchParams();
  const checkinIdParam = searchParams.get('checkinId');

  const [selectedRecord, setSelectedRecord] = useState<EmployeeCheckinItem | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(checkinIdParam || null);

  return (
    <div className="w-full flex-1 flex flex-col min-[1680px]:min-h-[calc(100vh-140px)] space-y-3.5 min-[1680px]:space-y-5">
      <EmployeeAttendanceTable
        onSelectRecord={(record) => {
          setSelectedRecord(record);
          setSelectedId(record.id);
        }}
      />

      <AttendanceDetailSlidePanel
        attendanceId={selectedId}
        initialItem={selectedRecord}
        isOpen={Boolean(selectedId)}
        onClose={() => {
          setSelectedId(null);
          setSelectedRecord(null);
        }}
      />
    </div>
  );
}
