'use client';

import React, { useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import workScheduleService from '@/lib/api/modules/workScheduleService';
import {
  ScheduleToolbar,
  WeeklyScheduleBoard,
  RejectModal,
} from '@/components/admin/schedules';
import { Alert } from '@/components/ui/alert';
import { getErrorMessage } from '@/lib/utils/error-helper';

function getMondayOfCurrentWeek(): string {
  const date = new Date();
  const day = date.getDay();
  const diff = date.getDate() - day + (day === 0 ? -6 : 1);
  const monday = new Date(date.setDate(diff));
  const year = monday.getFullYear();
  const month = String(monday.getMonth() + 1).padStart(2, '0');
  const dayStr = String(monday.getDate()).padStart(2, '0');
  return `${year}-${month}-${dayStr}`;
}

export default function AdminSchedulesPage() {
  const queryClient = useQueryClient();
  const [weekStart, setWeekStart] = useState<string>(getMondayOfCurrentWeek);
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [rejectTarget, setRejectTarget] = useState<{
    scheduleId: string;
    employeeName?: string;
    shiftName?: string;
    workDate?: string;
  } | null>(null);

  const [toast, setToast] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const showToast = (type: 'success' | 'error', message: string) => {
    setToast({ type, message });
    setTimeout(() => {
      setToast(null);
    }, 4000);
  };

  const {
    data: gridData,
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ['admin-schedules-weekly', weekStart],
    queryFn: () => workScheduleService.weeklyGrid(weekStart),
  });

  const grid = gridData?.data;

  const { pendingCount, pendingIds } = useMemo(() => {
    if (!grid?.days) return { pendingCount: 0, pendingIds: [] };
    const ids: string[] = [];
    for (const day of grid.days) {
      for (const shift of day.shifts) {
        for (const reg of shift.registrations) {
          if (reg.status === 'REGISTERED') {
            ids.push(reg.scheduleId);
          }
        }
      }
    }
    return { pendingCount: ids.length, pendingIds: ids };
  }, [grid]);

  const approveMutation = useMutation({
    mutationFn: (id: string) => workScheduleService.approve(id),
    onMutate: (id) => {
      setProcessingId(id);
    },
    onSettled: () => {
      setProcessingId(null);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ['admin-schedules-weekly', weekStart],
      });
      showToast('success', 'Duyệt ca làm việc thành công.');
    },
    onError: (err: unknown) => {
      showToast('error', getErrorMessage(err));
    },
  });

  const rejectMutation = useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) =>
      workScheduleService.reject(id, reason),
    onMutate: ({ id }) => {
      setProcessingId(id);
    },
    onSettled: () => {
      setProcessingId(null);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ['admin-schedules-weekly', weekStart],
      });
      showToast('success', 'Từ chối ca làm việc thành công.');
      setRejectTarget(null);
    },
    onError: (err: unknown) => {
      showToast('error', getErrorMessage(err));
    },
  });

  const bulkApproveMutation = useMutation({
    mutationFn: (ids: string[]) => workScheduleService.bulkApprove(ids),
    onSuccess: (res) => {
      queryClient.invalidateQueries({
        queryKey: ['admin-schedules-weekly', weekStart],
      });
      const data = res.data;
      if (data) {
        const msg = `Đã duyệt ${data.approvedCount}/${data.totalRequested} ca làm việc.${
          data.failedCount > 0 ? ` (${data.failedCount} ca thất bại)` : ''
        }`;
        showToast(data.failedCount > 0 ? 'error' : 'success', msg);
      } else {
        showToast('success', 'Duyệt tất cả ca thành công.');
      }
    },
    onError: (err: unknown) => {
      showToast('error', getErrorMessage(err));
    },
  });

  const handleApprove = (scheduleId: string) => {
    approveMutation.mutate(scheduleId);
  };

  const handleOpenReject = (scheduleId: string) => {
    if (!grid?.days) {
      setRejectTarget({ scheduleId });
      return;
    }

    let foundInfo: {
      scheduleId: string;
      employeeName?: string;
      shiftName?: string;
      workDate?: string;
    } = { scheduleId };

    for (const day of grid.days) {
      for (const shift of day.shifts) {
        const target = shift.registrations.find((r) => r.scheduleId === scheduleId);
        if (target) {
          foundInfo = {
            scheduleId,
            employeeName: target.employeeName,
            shiftName: shift.shiftName,
            workDate: day.date,
          };
          break;
        }
      }
    }

    setRejectTarget(foundInfo);
  };

  const handleConfirmReject = (reason: string) => {
    if (!rejectTarget) return;
    rejectMutation.mutate({ id: rejectTarget.scheduleId, reason });
  };

  const handleBulkApprove = () => {
    if (pendingIds.length === 0) return;
    bulkApproveMutation.mutate(pendingIds);
  };

  return (
    <div className="w-full flex-1 flex flex-col space-y-6">
      {toast && (
        <div className="fixed top-4 left-1/2 lg:left-[calc(50%+130px)] -translate-x-1/2 z-[100] max-w-[90vw] md:max-w-[560px] w-auto pointer-events-auto animate-in fade-in slide-in-from-top-3 duration-200">
          <Alert
            variant={toast.type}
            title={toast.message}
            onClose={() => setToast(null)}
          />
        </div>
      )}

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#0A0A0A]">
            Lịch làm việc nhân viên
          </h1>
          <p className="text-sm text-[#525252] mt-1">
            Theo dõi, điều phối và xét duyệt lịch đăng ký ca làm việc hàng tuần của nhân viên và huấn luyện viên.
          </p>
        </div>
      </div>

      <ScheduleToolbar
        weekStart={weekStart}
        onWeekChange={(newWeek) => setWeekStart(newWeek)}
        pendingCount={pendingCount}
        onBulkApprove={handleBulkApprove}
        isBulkApproving={bulkApproveMutation.isPending}
      />

      <WeeklyScheduleBoard
        grid={grid}
        isLoading={isLoading}
        isError={isError}
        onRetry={() => refetch()}
        onApprove={handleApprove}
        onReject={handleOpenReject}
        processingId={processingId}
      />

      <RejectModal
        open={!!rejectTarget}
        onClose={() => setRejectTarget(null)}
        onConfirm={handleConfirmReject}
        isLoading={rejectMutation.isPending}
        employeeName={rejectTarget?.employeeName}
        shiftName={rejectTarget?.shiftName}
        workDate={rejectTarget?.workDate}
      />
    </div>
  );
}
