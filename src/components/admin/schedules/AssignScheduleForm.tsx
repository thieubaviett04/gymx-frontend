'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Search,
  X,
} from 'lucide-react';
import { employeeService } from '@/lib/api/modules/employeeService';
import workScheduleService from '@/lib/api/modules/workScheduleService';
import {
  Checkbox,
  Input,
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui';
import { ContractOperationShell } from '@/components/admin/member-packages/shared/ContractOperationShell';
import { showFlashToast } from '@/lib/payments';
import { cn } from '@/lib/utils';
import { getErrorMessage } from '@/lib/utils/error-helper';
import type { EmployeeSummary } from '@/types/employee';
import {
  DAY_NAMES_VI,
  formatEmployeePosition,
  type WeeklyScheduleGrid,
} from '@/types/schedule';

export interface AssignPresetSlot {
  weekStart?: string;
  date?: string;
  shiftId?: string;
  employeeId?: string;
}

interface AssignScheduleFormProps {
  initialPreset?: AssignPresetSlot | null;
  onSuccess?: (message: string) => void;
  onNotify?: (type: 'success' | 'error', message: string) => void;
}

interface MonthWeekOption {
  index: number;
  label: string;
  weekStart: string;
  weekEnd: string;
  rangeLabel: string;
  isPastWeek: boolean;
}

function toIsoDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function getTodayIso(): string {
  return toIsoDate(new Date());
}

function getMondayOfDateStr(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  const day = dt.getDay();
  const diff = dt.getDate() - day + (day === 0 ? -6 : 1);
  return toIsoDate(new Date(y, m - 1, diff));
}

function formatShortDdMm(dateStr: string): string {
  const [, m, d] = dateStr.split('-');
  return `${d}/${m}`;
}

function buildWeeksForMonth(year: number, monthIndex: number, todayIso: string): MonthWeekOption[] {
  const firstDay = new Date(year, monthIndex, 1);
  const lastDay = new Date(year, monthIndex + 1, 0);

  // Start from the Monday of the week containing the 1st of the month
  const dayOfWeek = firstDay.getDay();
  const cursor = new Date(year, monthIndex, 1 - (dayOfWeek === 0 ? 6 : dayOfWeek - 1));

  const weeks: MonthWeekOption[] = [];
  let idx = 1;
  while (cursor <= lastDay && idx <= 6) {
    const mon = new Date(cursor);
    const sun = new Date(cursor);
    sun.setDate(sun.getDate() + 6);

    const weekStart = toIsoDate(mon);
    const weekEnd = toIsoDate(sun);

    weeks.push({
      index: idx,
      label: `Tuần ${idx}`,
      weekStart,
      weekEnd,
      rangeLabel: `${formatShortDdMm(weekStart)} - ${formatShortDdMm(weekEnd)}`,
      isPastWeek: weekEnd < todayIso,
    });

    cursor.setDate(cursor.getDate() + 7);
    idx++;
  }
  return weeks;
}

function FormReadOnlyField({
  label,
  value,
  placeholder = 'Chưa chọn nhân viên',
}: {
  label: string;
  value?: string | null;
  placeholder?: string;
}) {
  const hasValue = Boolean(value && value.trim() !== '');
  return (
    <div className="flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0">
      <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939]">{label}</label>
      <div className="h-[38px] min-[1680px]:h-[42px] px-3 min-[1680px]:px-3.5 bg-slate-50 border border-slate-200 rounded-[8px] flex items-center">
        <span
          className={cn(
            'text-[13px] min-[1680px]:text-[14px] truncate',
            hasValue ? 'text-[#202939] font-normal' : 'text-slate-400 font-normal'
          )}
        >
          {hasValue ? value : placeholder}
        </span>
      </div>
    </div>
  );
}

export function AssignScheduleForm({
  initialPreset,
  onSuccess,
  onNotify,
}: AssignScheduleFormProps) {
  const queryClient = useQueryClient();
  const todayIso = useMemo(() => getTodayIso(), []);
  const currentMonday = useMemo(() => getMondayOfDateStr(todayIso), [todayIso]);

  const [selectedEmployee, setSelectedEmployee] = useState<EmployeeSummary | null>(null);
  const [empComboboxOpen, setEmpComboboxOpen] = useState(false);
  const [empSearch, setEmpSearch] = useState('');
  const [empError, setEmpError] = useState<string | null>(null);

  const [viewMonth, setViewMonth] = useState<{ year: number; month: number }>(() => {
    const baseDate = initialPreset?.date || initialPreset?.weekStart || todayIso;
    const [y, m] = baseDate.split('-').map(Number);
    return { year: y, month: m - 1 };
  });

  const [selectedWeekStart, setSelectedWeekStart] = useState<string>(
    () => initialPreset?.weekStart || (initialPreset?.date ? getMondayOfDateStr(initialPreset.date) : currentMonday)
  );
  const [selectedSlots, setSelectedSlots] = useState<Set<string>>(() => {
    if (initialPreset?.date && initialPreset?.shiftId) {
      return new Set([`${initialPreset.date}|${initialPreset.shiftId}`]);
    }
    return new Set();
  });
  const [slotError, setSlotError] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (initialPreset?.date || initialPreset?.weekStart) {
      const base = initialPreset.date || initialPreset.weekStart || todayIso;
      const [y, m] = base.split('-').map(Number);
      setViewMonth({ year: y, month: m - 1 });
      setSelectedWeekStart(initialPreset.weekStart || getMondayOfDateStr(base));
      if (initialPreset.date && initialPreset.shiftId) {
        setSelectedSlots(new Set([`${initialPreset.date}|${initialPreset.shiftId}`]));
      }
    }
  }, [initialPreset, todayIso]);

  const monthWeeks = useMemo(
    () => buildWeeksForMonth(viewMonth.year, viewMonth.month, todayIso),
    [viewMonth, todayIso]
  );

  const { data: employeesRes, isLoading: isLoadingEmployees } = useQuery({
    queryKey: ['admin-employees-active-for-schedule'],
    queryFn: () => employeeService.list({ pageIndex: 1, pageSize: 100 }),
  });

  const activeEmployees: EmployeeSummary[] = useMemo(() => {
    const raw = (employeesRes as { data?: { items?: EmployeeSummary[] } })?.data?.items ?? [];
    return raw.filter((e) => e.employmentStatus === 'ACTIVE');
  }, [employeesRes]);

  useEffect(() => {
    if (initialPreset?.employeeId && activeEmployees.length > 0) {
      const found = activeEmployees.find((e) => e.id === initialPreset.employeeId);
      if (found) {
        setSelectedEmployee(found);
        setEmpError(null);
      }
    }
  }, [initialPreset?.employeeId, activeEmployees]);

  const filteredEmployees = useMemo(() => {
    const kw = empSearch.trim().toLowerCase();
    if (!kw) return activeEmployees;
    return activeEmployees.filter(
      (e) =>
        e.fullName.toLowerCase().includes(kw) ||
        e.employeeCode.toLowerCase().includes(kw) ||
        (e.phoneNumber || '').toLowerCase().includes(kw)
    );
  }, [activeEmployees, empSearch]);

  const { data: gridRes, isLoading: isLoadingGrid } = useQuery({
    queryKey: ['admin-schedules-weekly', selectedWeekStart],
    queryFn: () => workScheduleService.weeklyGrid(selectedWeekStart),
    enabled: Boolean(selectedWeekStart),
  });

  const grid: WeeklyScheduleGrid | undefined = gridRes?.data;

  const distinctShifts = useMemo(() => {
    if (!grid?.days) return [];
    const map = new Map<
      string,
      { shiftId: string; shiftName: string; startTime: string; endTime: string; maxEmployees: number }
    >();
    for (const day of grid.days) {
      for (const s of day.shifts) {
        if (!map.has(s.shiftId)) {
          map.set(s.shiftId, {
            shiftId: s.shiftId,
            shiftName: s.shiftName,
            startTime: s.startTime,
            endTime: s.endTime,
            maxEmployees: s.maxEmployees,
          });
        }
      }
    }
    return Array.from(map.values());
  }, [grid]);

  const notify = (type: 'success' | 'error', msg: string) => {
    if (onNotify) onNotify(type, msg);
    else showFlashToast(type, msg);
  };

  const toggleSlot = (key: string, disabled: boolean) => {
    if (disabled) return;
    setSlotError(null);
    setSelectedSlots((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const handleShiftMonth = (delta: number) => {
    const d = new Date(viewMonth.year, viewMonth.month + delta, 1);
    const nextWeeks = buildWeeksForMonth(d.getFullYear(), d.getMonth(), todayIso);
    setViewMonth({ year: d.getFullYear(), month: d.getMonth() });
    const preferred = nextWeeks.find((w) => !w.isPastWeek) ?? nextWeeks[0];
    if (preferred) {
      setSelectedWeekStart(preferred.weekStart);
    }
  };

  const handleReset = () => {
    setSelectedEmployee(null);
    setEmpSearch('');
    setEmpError(null);
    setSelectedSlots(new Set());
    setSlotError(null);
    setNote('');
  };

  const handleSubmit = async () => {
    if (!selectedEmployee) {
      setEmpError('Vui lòng chọn nhân viên cần phân công.');
      notify('error', 'Vui lòng chọn nhân viên cần phân công.');
      return;
    }

    if (selectedSlots.size === 0) {
      setSlotError('Vui lòng chọn ít nhất 1 ca làm việc.');
      notify('error', 'Vui lòng chọn ít nhất 1 ca làm việc.');
      return;
    }

    setIsSubmitting(true);
    const slotList = Array.from(selectedSlots);
    let successCount = 0;
    let firstError = '';

    try {
      for (const slotKey of slotList) {
        const [workDate, shiftId] = slotKey.split('|');
        try {
          await workScheduleService.assign({
            employeeId: selectedEmployee.id,
            shiftId,
            workDate,
            note: note.trim() || undefined,
          });
          successCount++;
        } catch (err) {
          if (!firstError) {
            firstError = getErrorMessage(err) || 'Không thể phân công một số ca đã chọn.';
          }
        }
      }

      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['admin-schedules-weekly'] }),
        queryClient.invalidateQueries({ queryKey: ['admin-schedules-registrations'] }),
      ]);

      if (successCount === slotList.length) {
        const msg = `Phân công ${successCount} ca cho ${selectedEmployee.fullName} thành công!`;
        handleReset();
        if (onSuccess) onSuccess(msg);
        else notify('success', msg);
      } else if (successCount > 0) {
        const msg = `Đã phân công ${successCount}/${slotList.length} ca. ${firstError}`;
        notify('error', msg);
      } else {
        notify('error', firstError || 'Không thể phân công ca làm việc.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <ContractOperationShell
      title="Phân công ca làm việc"
      submitLabel="Xác nhận phân công"
      onSubmit={handleSubmit}
      onReset={handleReset}
      isSubmitting={isSubmitting}
    >
      {/* Section 1: Thông tin nhân viên (Contract Form + Figma 498:8652 Card 1 style) */}
      <section className="space-y-3.5 min-[1680px]:space-y-4">
        <div className="flex items-center gap-2 border-l-[4px] border-[#064343] pl-3">
          <h3 className="text-[13px] min-[1680px]:text-[14px] font-semibold text-[#011010] uppercase tracking-tight">
            Thông tin nhân viên
          </h3>
        </div>

        <div className="px-1 sm:px-3 min-[1680px]:px-4 grid grid-cols-1 sm:grid-cols-3 gap-x-4 min-[1680px]:gap-x-6 gap-y-3.5 min-[1680px]:gap-y-4">
          <div className="flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0">
            <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939] flex items-center gap-1">
              Chọn nhân viên <span className="text-[#EE0033]">*</span>
            </label>
            <Popover open={empComboboxOpen} onOpenChange={setEmpComboboxOpen}>
              <PopoverTrigger asChild>
                <button
                  type="button"
                  role="combobox"
                  aria-expanded={empComboboxOpen}
                  className={cn(
                    'flex h-[38px] min-[1680px]:h-[42px] w-full items-center justify-between rounded-[8px] border px-3 min-[1680px]:px-3.5 py-2 text-[13px] min-[1680px]:text-[14px] transition-colors outline-none cursor-pointer',
                    empError
                      ? 'border-[#EE464C] bg-[#FFF5F5]'
                      : empComboboxOpen
                        ? 'border-[#064343] bg-white ring-1 ring-[#064343]'
                        : 'border-slate-200 bg-slate-50 hover:border-[#064343]'
                  )}
                >
                  <span
                    className={cn(
                      'truncate',
                      selectedEmployee ? 'text-[#202939] font-normal' : 'text-slate-400'
                    )}
                  >
                    {selectedEmployee
                      ? `${selectedEmployee.fullName} (${selectedEmployee.employeeCode})`
                      : 'Chọn nhân viên phân công'}
                  </span>
                  <div className="flex items-center gap-1 shrink-0 ml-2">
                    {selectedEmployee && (
                      <span
                        role="button"
                        tabIndex={-1}
                        onPointerDown={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                        }}
                        onMouseDown={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                        }}
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          setSelectedEmployee(null);
                          setSelectedSlots(new Set());
                        }}
                        className="w-5 h-5 rounded-[6px] inline-flex items-center justify-center text-[#94A3B8] hover:bg-[#FEE2E2]/80 hover:text-[#EE0033] transition-colors cursor-pointer"
                        title="Bỏ chọn nhân viên"
                      >
                        <X className="w-3.5 h-3.5 stroke-[2.2]" />
                      </span>
                    )}
                    <ChevronDown className="w-4 h-4 text-[#064343] stroke-[2.2] shrink-0" />
                  </div>
                </button>
              </PopoverTrigger>
              <PopoverContent className="w-[var(--radix-popover-trigger-width)] p-2 bg-white border border-[#E2E8F0] rounded-[10px] shadow-lg" align="start">
                <div className="relative mb-2">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={empSearch}
                    onChange={(e) => setEmpSearch(e.target.value)}
                    placeholder="Tìm tên, mã NV, SĐT..."
                    className="w-full h-8 pl-8 pr-2.5 text-[13px] rounded-[6px] border border-slate-200 bg-slate-50 focus:bg-white focus:border-[#064343] outline-none"
                  />
                </div>
                <div className="max-h-[220px] overflow-y-auto space-y-0.5">
                  {isLoadingEmployees ? (
                    <p className="py-4 text-center text-[12px] text-slate-400">Đang tải nhân viên...</p>
                  ) : filteredEmployees.length === 0 ? (
                    <p className="py-4 text-center text-[12px] text-slate-400">Không tìm thấy nhân viên phù hợp.</p>
                  ) : (
                    filteredEmployees.map((emp) => {
                      const isSelected = selectedEmployee?.id === emp.id;
                      return (
                        <button
                          key={emp.id}
                          type="button"
                          onClick={() => {
                            setSelectedEmployee(emp);
                            setEmpError(null);
                            setEmpComboboxOpen(false);
                          }}
                          className={cn(
                            'w-full px-2.5 py-2 rounded-[6px] text-left flex items-center justify-between gap-2 text-[13px] transition-colors cursor-pointer',
                            isSelected ? 'bg-[#064343]/10 text-[#064343] font-medium' : 'hover:bg-slate-100 text-[#202939]'
                          )}
                        >
                          <div className="min-w-0">
                            <p className="truncate font-medium">{emp.fullName}</p>
                            <p className="text-[11px] text-[#64748B] truncate">
                              {emp.employeeCode} · {formatEmployeePosition(emp.position)}
                            </p>
                          </div>
                          {isSelected && <Check className="w-4 h-4 text-[#064343] shrink-0" />}
                        </button>
                      );
                    })
                  )}
                </div>
              </PopoverContent>
            </Popover>
            {empError && <p className="text-[12px] text-[#EE464C]">{empError}</p>}
          </div>

          <FormReadOnlyField label="Mã nhân viên" value={selectedEmployee?.employeeCode} />
          <FormReadOnlyField
            label="Chức vụ"
            value={selectedEmployee ? formatEmployeePosition(selectedEmployee.position) : null}
          />
        </div>
      </section>

      {/* Section 2: Chọn tuần làm việc (Figma 498:8652 Card 2 style) */}
      <section className="space-y-3.5 min-[1680px]:space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 border-l-[4px] border-[#064343] pl-3">
            <h3 className="text-[13px] min-[1680px]:text-[14px] font-semibold text-[#011010] uppercase tracking-tight">
              Chọn tuần làm việc
            </h3>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => handleShiftMonth(-1)}
              className="w-8 h-8 rounded-[8px] border border-[#E2E8F0] bg-white hover:bg-slate-50 flex items-center justify-center text-[#525252] cursor-pointer transition-colors"
              aria-label="Tháng trước"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <div className="h-8 px-4 rounded-[8px] border border-[#E2E8F0] bg-white flex items-center justify-center text-[13px] font-medium text-[#0A0A0A] min-w-[140px]">
              Tháng {viewMonth.month + 1} / {viewMonth.year}
            </div>
            <button
              type="button"
              onClick={() => handleShiftMonth(1)}
              className="w-8 h-8 rounded-[8px] border border-[#E2E8F0] bg-white hover:bg-slate-50 flex items-center justify-center text-[#525252] cursor-pointer transition-colors"
              aria-label="Tháng sau"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="px-1 sm:px-4 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {monthWeeks.map((week) => {
            const isSelected = selectedWeekStart === week.weekStart;
            return (
              <button
                key={week.weekStart}
                type="button"
                disabled={week.isPastWeek}
                onClick={() => setSelectedWeekStart(week.weekStart)}
                className={cn(
                  'p-3.5 rounded-[10px] border text-left flex items-start justify-between gap-2 transition-all',
                  week.isPastWeek
                    ? 'bg-[#F1F5F9] border-[#E2E8F0] text-slate-400 cursor-not-allowed'
                    : isSelected
                      ? 'bg-white border-[#064343] ring-1 ring-[#064343] shadow-2xs cursor-pointer'
                      : 'bg-white border-[#E2E8F0] hover:border-[#064343]/60 cursor-pointer'
                )}
              >
                <div className="min-w-0">
                  <p
                    className={cn(
                      'text-[13px] min-[1680px]:text-[14px] font-semibold leading-tight',
                      week.isPastWeek
                        ? 'text-slate-400'
                        : isSelected
                          ? 'text-[#064343]'
                          : 'text-[#0A0A0A]'
                    )}
                  >
                    {week.label}
                  </p>
                  <p className="text-[11.5px] min-[1680px]:text-[12px] text-[#64748B] mt-1">{week.rangeLabel}</p>
                </div>
                {isSelected && !week.isPastWeek && (
                  <CheckCircle2 className="w-4 h-4 text-[#064343] shrink-0 mt-0.5" />
                )}
              </button>
            );
          })}
        </div>
      </section>

      {/* Section 3: Chọn ca làm việc (Figma 498:8652 Matrix style) */}
      <section className="space-y-3.5 min-[1680px]:space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 border-l-[4px] border-[#064343] pl-3">
            <h3 className="text-[13px] min-[1680px]:text-[14px] font-semibold text-[#011010] uppercase tracking-tight">
              Chọn ca làm việc
            </h3>
          </div>
          {selectedSlots.size > 0 && (
            <span className="text-[12.5px] font-medium text-[#064343] bg-[#064343]/10 px-3 py-1 rounded-full">
              Đã chọn {selectedSlots.size} ca làm việc
            </span>
          )}
        </div>

        <div className="px-1 sm:px-4 space-y-4">
          <div className="border border-[#E2E8F0] rounded-[10px] overflow-x-auto bg-white">
            {isLoadingGrid ? (
              <div className="p-8 text-center text-[13px] text-[#64748B]">
                Đang tải lưới ca làm việc tuần...
              </div>
            ) : !grid || distinctShifts.length === 0 ? (
              <div className="p-8 text-center text-[13px] text-[#64748B]">
                Chưa có định nghĩa ca làm việc đang hoạt động.
              </div>
            ) : (
              <table className="w-full min-w-[760px] lg:min-w-full border-collapse">
                <thead>
                  <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC]">
                    <th className="w-[150px] min-[1680px]:w-[180px] py-2.5 min-[1680px]:py-3.5 px-3 min-[1680px]:px-4 text-left text-[12.5px] min-[1680px]:text-[13px] font-semibold text-[#202939] border-r border-[#E2E8F0]">
                      Ca làm
                    </th>
                    {grid.days.map((day, idx) => {
                      const isDayToday = day.date === todayIso;
                      return (
                        <th
                          key={day.date}
                          className={cn(
                            'py-3 px-2 text-center border-r last:border-r-0 border-[#E2E8F0]',
                            isDayToday && 'bg-[#064343]/5'
                          )}
                        >
                          <div
                            className={cn(
                              'text-[13px] font-semibold',
                              isDayToday ? 'text-[#064343]' : 'text-[#202939]'
                            )}
                          >
                            {DAY_NAMES_VI[idx % 7]}
                          </div>
                          <div className="text-[11.5px] font-normal text-[#64748B]">
                            {formatShortDdMm(day.date)}
                          </div>
                        </th>
                      );
                    })}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0]">
                  {distinctShifts.map((shift) => (
                    <tr key={shift.shiftId}>
                      <td className="py-3.5 px-4 border-r border-[#E2E8F0] bg-[#F8FAFC]/50 align-middle">
                        <div className="font-semibold text-[13.5px] text-[#0A0A0A]">
                          {shift.shiftName}
                        </div>
                        <div className="text-[12px] text-[#64748B] flex items-center gap-1 mt-0.5">
                          <Clock className="w-3 h-3" />
                          <span>
                            {shift.startTime.slice(0, 5)} - {shift.endTime.slice(0, 5)}
                          </span>
                        </div>
                      </td>

                      {grid.days.map((day) => {
                        const dayShift = day.shifts.find((s) => s.shiftId === shift.shiftId);
                        const regs = dayShift?.registrations || [];
                        const maxEmp = dayShift?.maxEmployees ?? shift.maxEmployees;
                        const approvedCount = regs.filter(
                          (r) => r.status === 'APPROVED' || r.status === 'COMPLETED'
                        ).length;
                        const isFull = approvedCount >= maxEmp;
                        const isPastDay = day.date < todayIso;
                        const hasExisting = selectedEmployee
                          ? regs.some(
                              (r) =>
                                r.employeeId === selectedEmployee.id &&
                                r.status !== 'CANCELLED' &&
                                r.status !== 'REJECTED'
                            )
                          : false;

                        const disabled = isPastDay || isFull || hasExisting;
                        const slotKey = `${day.date}|${shift.shiftId}`;
                        const checked = selectedSlots.has(slotKey) && !disabled;

                        return (
                          <td
                            key={slotKey}
                            onClick={() => toggleSlot(slotKey, disabled)}
                            className={cn(
                              'py-3.5 px-2 text-center border-r last:border-r-0 border-[#E2E8F0] align-middle transition-colors select-none',
                              disabled
                                ? 'bg-[#F8FAFC] cursor-not-allowed'
                                : checked
                                  ? 'bg-[#064343]/[0.06] cursor-pointer'
                                  : 'bg-white hover:bg-slate-50 cursor-pointer'
                            )}
                          >
                            <div className="flex flex-col items-center justify-center gap-1">
                              <Checkbox
                                checked={checked}
                                disabled={disabled}
                                onCheckedChange={() => toggleSlot(slotKey, disabled)}
                                onClick={(e) => e.stopPropagation()}
                                aria-label={`${shift.shiftName} ${day.date}`}
                              />
                              <span className="text-[10.5px] text-[#64748B]">
                                {isPastDay
                                  ? 'Quá hạn'
                                  : hasExisting
                                    ? 'Đã có lịch'
                                    : isFull
                                      ? `Đủ (${approvedCount}/${maxEmp})`
                                      : `${approvedCount}/${maxEmp}`}
                              </span>
                            </div>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          {slotError && <p className="text-[12px] text-[#EE464C]">{slotError}</p>}

          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pt-1">
            {/* Legend matching Figma 498:8652 */}
            <div className="flex flex-wrap items-center gap-5 text-[12px] text-[#525252]">
              <div className="flex items-center gap-2">
                <span className="w-4 h-4 rounded-[4px] border border-[#E2E8F0] bg-white inline-block" />
                <span>Chưa chọn</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-4 h-4 rounded-[4px] bg-[#064343] inline-block" />
                <span>Đã chọn</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-4 h-4 rounded-[4px] border border-[#E2E8F0] bg-[#F1F5F9] inline-block" />
                <span>Không khả dụng / Đã có lịch</span>
              </div>
            </div>

            <div className="w-full md:w-[320px]">
              <Input
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Ghi chú phân công (tùy chọn)..."
                className="h-[38px] text-[13px] bg-slate-50 border-slate-200 focus:bg-white focus:border-[#064343] rounded-[8px]"
              />
            </div>
          </div>
        </div>
      </section>
    </ContractOperationShell>
  );
}

export default AssignScheduleForm;
