'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Loader2, UserCheck, X } from 'lucide-react';
import workScheduleService from '@/lib/api/modules/workScheduleService';
import { employeeService } from '@/lib/api/modules/employeeService';
import {
  Badge,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Textarea,
} from '@/components/ui';
import { getErrorMessage } from '@/lib/utils/error-helper';
import type { EmployeeSummary } from '@/types/employee';
import { formatEmployeePosition } from '@/types/schedule';

export interface SubstituteTarget {
  workDate: string;
  shiftId?: string;
  replacingEmployeeId?: string;
  replacingEmployeeName?: string;
}

interface SubstituteEmployeeModalProps {
  target: SubstituteTarget | null;
  onClose: () => void;
  onSuccess: (message: string) => void;
  onError: (message: string) => void;
}

function getMondayOfDateStr(dateStr: string): string {
  if (!dateStr || !dateStr.includes('-')) return '';
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  const day = dt.getDay();
  const diff = dt.getDate() - day + (day === 0 ? -6 : 1);
  const mon = new Date(y, m - 1, diff);
  return `${mon.getFullYear()}-${String(mon.getMonth() + 1).padStart(2, '0')}-${String(
    mon.getDate()
  ).padStart(2, '0')}`;
}

function formatDdMmYyyy(dateStr?: string): string {
  if (!dateStr || !dateStr.includes('-')) return dateStr || '—';
  const [y, m, d] = dateStr.split('-');
  return `${d}/${m}/${y}`;
}

export function SubstituteEmployeeModal({
  target,
  onClose,
  onSuccess,
  onError,
}: SubstituteEmployeeModalProps) {
  const queryClient = useQueryClient();
  const open = Boolean(target);
  const workDate = target?.workDate || '';
  const weekStart = useMemo(() => getMondayOfDateStr(workDate), [workDate]);

  const [selectedShiftId, setSelectedShiftId] = useState<string>('');
  const [selectedEmployeeId, setSelectedEmployeeId] = useState<string>('');
  const [note, setNote] = useState<string>('');
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [open, onClose]);

  const { data: gridRes, isLoading: isLoadingGrid } = useQuery({
    queryKey: ['admin-schedules-substitute-grid', weekStart],
    queryFn: () => workScheduleService.weeklyGrid(weekStart),
    enabled: Boolean(open && weekStart),
    staleTime: 0,
    refetchOnMount: 'always',
  });

  const { data: empRes, isLoading: isLoadingEmps } = useQuery({
    queryKey: ['admin-employees-active-for-schedule'],
    queryFn: () => employeeService.list({ pageIndex: 1, pageSize: 100 }),
    enabled: open,
  });

  const dayShifts = useMemo(() => {
    const day = gridRes?.data?.days?.find((d) => d.date === workDate);
    if (!day) return [];
    return day.shifts.map((s) => {
      const approvedCount = s.registrations.filter(
        (r) => r.status === 'APPROVED' || r.status === 'COMPLETED'
      ).length;
      const busyIds = new Set(
        s.registrations
          .filter((r) => r.status !== 'REJECTED' && r.status !== 'CANCELLED')
          .map((r) => r.employeeId)
      );
      return {
        ...s,
        approvedCount,
        busyIds,
        isFull: approvedCount >= s.maxEmployees,
      };
    });
  }, [gridRes, workDate]);

  useEffect(() => {
    if (!open || !target) return;
    setSelectedEmployeeId('');
    setFormError(null);
    setNote(
      target.replacingEmployeeName
        ? `Trực thay cho ${target.replacingEmployeeName}`
        : ''
    );
  }, [open, target]);

  useEffect(() => {
    if (!open || dayShifts.length === 0) return;
    if (target?.shiftId && dayShifts.some((s) => s.shiftId === target.shiftId)) {
      setSelectedShiftId(target.shiftId);
      return;
    }
    const underCap = dayShifts.find((s) => !s.isFull);
    setSelectedShiftId((underCap ?? dayShifts[0]).shiftId);
  }, [open, target?.shiftId, dayShifts]);

  const activeEmployees: EmployeeSummary[] = useMemo(() => {
    const list =
      (empRes as { data?: { items?: EmployeeSummary[] } })?.data?.items ?? [];
    return list.filter((e) => e.employmentStatus === 'ACTIVE');
  }, [empRes]);

  const activeShift = dayShifts.find((s) => s.shiftId === selectedShiftId) ?? null;

  const employeeOptions = useMemo(() => {
    return activeEmployees
      .map((emp) => {
        const otherShiftNames = dayShifts
          .filter((s) => s.shiftId !== selectedShiftId && s.busyIds.has(emp.id))
          .map((s) => s.shiftName);
        const alreadyInSelectedShift = Boolean(activeShift?.busyIds.has(emp.id));
        const isReplacedPerson = target?.replacingEmployeeId === emp.id;

        const availabilityRank = alreadyInSelectedShift || isReplacedPerson
          ? 2
          : otherShiftNames.length === 0
          ? 0
          : 1;

        const availabilityText = isReplacedPerson
          ? 'Nhân sự đang thay thế'
          : alreadyInSelectedShift
          ? `Đã có lịch ${activeShift?.shiftName || 'ca này'}`
          : otherShiftNames.length === 0
          ? 'Rảnh cả ngày'
          : `Đang có ${otherShiftNames.join(', ')}`;

        return {
          emp,
          disabled: alreadyInSelectedShift || isReplacedPerson,
          availabilityRank,
          availabilityText,
        };
      })
      .sort((a, b) => {
        if (a.availabilityRank !== b.availabilityRank) {
          return a.availabilityRank - b.availabilityRank;
        }
        return a.emp.fullName.localeCompare(b.emp.fullName, 'vi');
      });
  }, [activeEmployees, dayShifts, selectedShiftId, activeShift, target?.replacingEmployeeId]);

  const assignMutation = useMutation({
    mutationFn: () =>
      workScheduleService.assign({
        employeeId: selectedEmployeeId,
        shiftId: selectedShiftId,
        workDate,
        note: note.trim() || undefined,
      }),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['admin-schedules-weekly'] }),
        queryClient.invalidateQueries({ queryKey: ['admin-schedules-weekly-detail'] }),
        queryClient.invalidateQueries({ queryKey: ['admin-schedules-registrations'] }),
        queryClient.invalidateQueries({ queryKey: ['admin-schedules-substitute-grid'] }),
      ]);
      const chosenEmp = activeEmployees.find((e) => e.id === selectedEmployeeId);
      onSuccess(
        `Đã phân công ${chosenEmp?.fullName || 'nhân viên'} trực thay ${
          activeShift?.shiftName || 'ca'
        } ngày ${formatDdMmYyyy(workDate)}!`
      );
      onClose();
    },
    onError: (err: unknown) => {
      const msg = getErrorMessage(err) || 'Không thể phân công nhân viên thay thế.';
      setFormError(msg);
      onError(msg);
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedShiftId) {
      setFormError('Vui lòng chọn ca cần bố trí người thay.');
      return;
    }
    if (activeShift?.isFull) {
      setFormError('Ca này đã đủ định biên nhân sự.');
      return;
    }
    if (!selectedEmployeeId) {
      setFormError('Vui lòng chọn nhân viên thay thế.');
      return;
    }
    setFormError(null);
    assignMutation.mutate();
  };

  if (!open || !target) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Chọn nhân viên trực thay ca"
      className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-[1px] animate-in fade-in duration-200"
      onClick={() => !assignMutation.isPending && onClose()}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:w-[600px] min-[1680px]:w-[680px] max-w-full bg-white h-full shadow-[0px_25px_50px_-12px_rgba(0,0,0,0.25)] border-l border-[#E2E8F0] flex flex-col overflow-hidden animate-in slide-in-from-right duration-300"
      >
        {/* Header matching SlidePanels */}
        <div className="pt-4 pb-3 min-[1680px]:pt-6 min-[1680px]:pb-4 pr-5 min-[1680px]:pr-6 pl-0 flex items-center justify-between shrink-0 bg-white border-b border-[#F1F5F9]">
          <div className="flex items-center h-[24px] min-[1680px]:h-[28px] border-l-[4px] border-[#064343] pl-4 min-[1680px]:pl-5 min-w-0">
            <h2 className="text-[17px] min-[1680px]:text-[20px] font-bold text-[#011010] leading-none tracking-[-0.025em]">
              Chọn nhân viên trực thay ca
            </h2>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <Badge variant="upcoming">
              Ngày {formatDdMmYyyy(workDate)}
            </Badge>

            <div className="w-[1px] h-4 bg-[#E2E8F0]" />

            <button
              type="button"
              onClick={onClose}
              disabled={assignMutation.isPending}
              className="w-8 h-8 rounded-full bg-[#F5F5F5] hover:bg-[#E5E5E5] text-[#525252] flex items-center justify-center transition-colors cursor-pointer"
              aria-label="Đóng"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body matching clean form layout */}
        <form onSubmit={handleSubmit} className="flex-1 flex flex-col overflow-hidden">
          <div className="flex-1 overflow-y-auto px-4 sm:px-5 min-[1680px]:px-6 py-5 min-[1680px]:py-6 space-y-5 min-[1680px]:space-y-6">
            {isLoadingGrid || isLoadingEmps ? (
              <div className="py-10 min-[1680px]:py-12 flex items-center justify-center gap-2 text-[12.5px] min-[1680px]:text-[13px] text-[#64748B]">
                <Loader2 className="w-4 h-4 animate-spin text-[#064343]" />
                <span>Đang kiểm tra định biên &amp; nhân sự rảnh trong ngày...</span>
              </div>
            ) : (
              <>
                {/* Section 1: Thông tin phân công */}
                <div className="space-y-3.5 min-[1680px]:space-y-4">
                  <div className="pb-1.5 min-[1680px]:pb-2 border-b border-[#F1F5F9]">
                    <h4 className="text-[12px] min-[1680px]:text-[12.5px] font-semibold text-[#011010] uppercase tracking-[0.02em]">
                      THÔNG TIN PHÂN CÔNG THAY CA
                    </h4>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 min-[1680px]:gap-4">
                    <div className="space-y-1 min-[1680px]:space-y-1.5">
                      <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939] block">
                        Ca làm việc cần bổ sung <span className="text-[#EE464C]">*</span>
                      </label>
                      <Select
                        value={selectedShiftId}
                        onValueChange={(val) => {
                          setSelectedShiftId(val);
                          setSelectedEmployeeId('');
                          setFormError(null);
                        }}
                      >
                        <SelectTrigger className="h-[38px] min-[1680px]:h-[42px] bg-[#F8FAFC] border-[#E2E8F0] text-[13px] min-[1680px]:text-[13.5px] rounded-[8px]">
                          <SelectValue placeholder="Chọn ca làm việc" />
                        </SelectTrigger>
                        <SelectContent>
                          {dayShifts.map((shift) => (
                            <SelectItem
                              key={shift.shiftId}
                              value={shift.shiftId}
                              className="text-[12.5px] min-[1680px]:text-[13px]"
                            >
                              {shift.shiftName} ({shift.startTime.slice(0, 5)}–
                              {shift.endTime.slice(0, 5)}) · {shift.approvedCount}/
                              {shift.maxEmployees} người
                              {shift.isFull
                                ? ' (Đã đủ)'
                                : ` (Thiếu ${shift.maxEmployees - shift.approvedCount})`}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-1 min-[1680px]:space-y-1.5">
                      <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939] block">
                        Nhân viên thay thế <span className="text-[#EE464C]">*</span>
                      </label>
                      <Select
                        value={selectedEmployeeId}
                        onValueChange={(val) => {
                          setSelectedEmployeeId(val);
                          setFormError(null);
                        }}
                        disabled={!selectedShiftId || Boolean(activeShift?.isFull)}
                      >
                        <SelectTrigger className="h-[38px] min-[1680px]:h-[42px] bg-[#F8FAFC] border-[#E2E8F0] text-[13px] min-[1680px]:text-[13.5px] rounded-[8px]">
                          <SelectValue placeholder="Chọn nhân viên còn trống ca..." />
                        </SelectTrigger>
                        <SelectContent>
                          {employeeOptions.map(({ emp, disabled, availabilityText }) => {
                            const roleLabel =
                              (emp.position || '').toUpperCase() === 'TRAINER'
                                ? 'PT'
                                : formatEmployeePosition(emp.position);
                            return (
                              <SelectItem
                                key={emp.id}
                                value={emp.id}
                                disabled={disabled}
                                className="text-[12.5px] min-[1680px]:text-[13px]"
                              >
                                {emp.fullName} ({emp.employeeCode} · {roleLabel}) —{' '}
                                {availabilityText}
                              </SelectItem>
                            );
                          })}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </div>

                {/* Section 2: Ghi chú */}
                <div className="space-y-2.5 min-[1680px]:space-y-3">
                  <div className="pb-1.5 min-[1680px]:pb-2 border-b border-[#F1F5F9]">
                    <h4 className="text-[12px] min-[1680px]:text-[12.5px] font-semibold text-[#011010] uppercase tracking-[0.02em]">
                      GHI CHÚ PHÂN CÔNG
                    </h4>
                  </div>
                  <Textarea
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    rows={4}
                    placeholder="Ví dụ: Trực thay do nhân viên báo bận đột xuất..."
                    className="min-h-[96px] min-[1680px]:min-h-[110px] bg-white border-[#E2E8F0] focus:border-[#064343] text-[13px] min-[1680px]:text-[13.5px] rounded-[8px]"
                  />
                </div>

                {formError && (
                  <p className="text-[11.5px] min-[1680px]:text-[12.5px] font-medium text-[#EE464C]">{formError}</p>
                )}
              </>
            )}
          </div>

          {/* Sticky Footer */}
          <div className="min-h-[64px] min-[1680px]:min-h-[76px] py-2.5 min-[1680px]:py-3 px-4 sm:px-6 bg-white border-t border-[#F1F5F9] flex flex-nowrap items-center justify-end gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onClose}
              disabled={assignMutation.isPending}
              className="h-[36px] min-[1680px]:h-[40px] px-4 min-[1680px]:px-5 bg-white hover:bg-slate-50 border border-[#E2E8F0] text-[#202939] text-[12.5px] min-[1680px]:text-[13px] font-medium rounded-[8px] transition-colors cursor-pointer shrink-0"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={
                assignMutation.isPending ||
                isLoadingGrid ||
                isLoadingEmps ||
                !selectedShiftId ||
                !selectedEmployeeId ||
                Boolean(activeShift?.isFull)
              }
              className="h-[36px] min-[1680px]:h-[40px] px-4 min-[1680px]:px-5 bg-[#064343] hover:bg-[#053737] disabled:bg-slate-200 disabled:text-slate-400 text-white text-[12.5px] min-[1680px]:text-[13px] font-normal rounded-[8px] transition-colors inline-flex items-center gap-1.5 cursor-pointer shrink-0 disabled:cursor-not-allowed"
            >
              {assignMutation.isPending ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <UserCheck className="w-4 h-4" />
              )}
              <span>Xác nhận phân công thay</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
