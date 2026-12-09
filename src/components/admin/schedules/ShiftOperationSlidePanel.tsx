'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Loader2, Search, X } from 'lucide-react';
import workScheduleService from '@/lib/api/modules/workScheduleService';
import { employeeService } from '@/lib/api/modules/employeeService';
import {
  Badge,
  Checkbox,
  DataTable,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  TrashBinIcon,
  type ColumnDef,
} from '@/components/ui';
import { EmptySearchState } from '@/components/shared';
import { ViolationPagination } from '@/components/admin/violations/ViolationPagination';
import { getErrorMessage } from '@/lib/utils/error-helper';
import type { EmployeeSummary } from '@/types/employee';
import { formatEmployeePosition, type WeeklyScheduleGrid } from '@/types/schedule';

export interface ShiftCellOperationTarget {
  mode: 'assign' | 'replace';
  workDate: string;
  shiftId: string;
  shiftName: string;
  startTime: string;
  endTime: string;
  maxEmployees: number;
}

interface ShiftOperationSlidePanelProps {
  target: ShiftCellOperationTarget | null;
  grid: WeeklyScheduleGrid | null | undefined;
  onClose: () => void;
  onSuccess: (message: string) => void;
  onError: (message: string) => void;
}

interface CandidateRow {
  emp: EmployeeSummary;
  isCompletelyFree: boolean;
  otherShifts: string[];
}

function formatFullDateSlash(dateStr?: string): string {
  if (!dateStr || !dateStr.includes('-')) return dateStr || '—';
  const parts = dateStr.split('-');
  if (parts.length !== 3) return dateStr;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

export function ShiftOperationSlidePanel({
  target,
  grid,
  onClose,
  onSuccess,
  onError,
}: ShiftOperationSlidePanelProps) {
  const queryClient = useQueryClient();
  const open = Boolean(target);

  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<string>('ALL');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [selectedAddIds, setSelectedAddIds] = useState<string[]>([]);
  const [replacingScheduleId, setReplacingScheduleId] = useState<string>('');
  const [replacementEmpId, setReplacementEmpId] = useState<string>('');
  const [formError, setFormError] = useState<string | null>(null);

  const { data: empRes, isLoading: isLoadingEmps } = useQuery({
    queryKey: ['admin-employees-active-for-schedule'],
    queryFn: () => employeeService.list({ pageIndex: 1, pageSize: 100 }),
    enabled: open,
  });

  useEffect(() => {
    if (!open) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [open, onClose]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim().toLowerCase());
      setPage(1);
    }, 250);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const { currentShift, activeInShift, busyByEmployeeId } = useMemo(() => {
    if (!target || !grid?.days) {
      return {
        currentShift: null,
        activeInShift: [],
        busyByEmployeeId: new Map<string, string[]>(),
      };
    }

    const day = grid.days.find((d) => d.date === target.workDate);
    const shifts = day?.shifts ?? [];
    const curShift = shifts.find((s) => s.shiftId === target.shiftId) ?? null;

    const busyMap = new Map<string, string[]>();
    for (const sh of shifts) {
      for (const r of sh.registrations) {
        if (r.status !== 'REJECTED' && r.status !== 'CANCELLED') {
          const prev = busyMap.get(r.employeeId) ?? [];
          prev.push(sh.shiftName);
          busyMap.set(r.employeeId, prev);
        }
      }
    }

    const inShift = (curShift?.registrations ?? []).filter(
      (r) => r.status === 'APPROVED' || r.status === 'COMPLETED' || r.status === 'REGISTERED'
    );

    return {
      currentShift: curShift,
      activeInShift: inShift,
      busyByEmployeeId: busyMap,
    };
  }, [target, grid]);

  const approvedCount = activeInShift.filter(
    (r) => r.status === 'APPROVED' || r.status === 'COMPLETED'
  ).length;
  const maxEmployees = target?.maxEmployees ?? currentShift?.maxEmployees ?? 0;
  const remainingSlots = Math.max(0, maxEmployees - approvedCount);

  useEffect(() => {
    if (!open || !target) return;
    setSearchInput('');
    setDebouncedSearch('');
    setRoleFilter('ALL');
    setPage(1);
    setSelectedAddIds([]);
    setReplacementEmpId('');
    setFormError(null);

    if (target.mode === 'replace') {
      const firstReplaceable = activeInShift.find(
        (r) => !r.hasAttendance && (r.status === 'APPROVED' || r.status === 'REGISTERED')
      );
      setReplacingScheduleId(firstReplaceable?.scheduleId || '');
    } else {
      setReplacingScheduleId('');
    }
  }, [open, target?.mode, target?.workDate, target?.shiftId]);

  const replacingTargetItem = activeInShift.find(
    (r) => r.scheduleId === replacingScheduleId
  );

  const activeEmployees: EmployeeSummary[] = useMemo(() => {
    const list =
      (empRes as { data?: { items?: EmployeeSummary[] } })?.data?.items ?? [];
    return list.filter((e) => e.employmentStatus === 'ACTIVE');
  }, [empRes]);

  const filteredCandidates: CandidateRow[] = useMemo(() => {
    if (!target) return [];
    const inCurrentShiftIds = new Set(activeInShift.map((r) => r.employeeId));

    return activeEmployees
      .filter((emp) => {
        if (inCurrentShiftIds.has(emp.id)) return false;
        if (roleFilter !== 'ALL' && emp.position.toUpperCase() !== roleFilter) {
          return false;
        }
        if (debouncedSearch) {
          const matchName = emp.fullName.toLowerCase().includes(debouncedSearch);
          const matchCode = (emp.employeeCode || '').toLowerCase().includes(debouncedSearch);
          const matchPhone = (emp.phoneNumber || '').toLowerCase().includes(debouncedSearch);
          if (!matchName && !matchCode && !matchPhone) return false;
        }
        return true;
      })
      .map((emp) => {
        const otherShifts = (busyByEmployeeId.get(emp.id) ?? []).filter(
          (name) => name !== target.shiftName
        );
        return {
          emp,
          isCompletelyFree: otherShifts.length === 0,
          otherShifts,
        };
      })
      .sort((a, b) => {
        if (a.isCompletelyFree !== b.isCompletelyFree) {
          return a.isCompletelyFree ? -1 : 1;
        }
        return a.emp.fullName.localeCompare(b.emp.fullName, 'vi');
      });
  }, [
    target,
    activeInShift,
    activeEmployees,
    debouncedSearch,
    roleFilter,
    busyByEmployeeId,
  ]);

  const totalCount = filteredCandidates.length;
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  const pagedRows = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filteredCandidates.slice(start, start + pageSize);
  }, [filteredCandidates, page, pageSize]);

  const invalidateAll = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: ['admin-schedules-weekly'] }),
      queryClient.invalidateQueries({ queryKey: ['admin-schedules-weekly-detail'] }),
      queryClient.invalidateQueries({ queryKey: ['admin-schedules-registrations'] }),
    ]);

  const assignMutation = useMutation({
    mutationFn: async () => {
      if (!target) return { ok: 0, fail: 0, firstErr: '' };
      let ok = 0;
      let fail = 0;
      let firstErr = '';
      for (const empId of selectedAddIds) {
        try {
          await workScheduleService.assign({
            employeeId: empId,
            shiftId: target.shiftId,
            workDate: target.workDate,
          });
          ok++;
        } catch (err) {
          fail++;
          if (!firstErr) firstErr = getErrorMessage(err) || '';
        }
      }
      if (ok === 0 && firstErr) throw new Error(firstErr);
      return { ok, fail, firstErr };
    },
    onSuccess: async ({ ok, fail, firstErr }) => {
      await invalidateAll();
      if (fail > 0) {
        onError(`Đã thêm ${ok} nhân viên (${fail} lỗi: ${firstErr})`);
      } else {
        onSuccess(
          `Đã phân công ${ok} nhân viên vào ${target?.shiftName || 'ca'} (${formatFullDateSlash(
            target?.workDate
          )})!`
        );
      }
      onClose();
    },
    onError: (err: unknown) => {
      const msg = getErrorMessage(err) || 'Không thể phân công nhân viên vào ca.';
      setFormError(msg);
      onError(msg);
    },
  });

  const replaceMutation = useMutation({
    mutationFn: async () => {
      return workScheduleService.replace(replacingScheduleId, {
        newEmployeeId: replacementEmpId,
        note: replacingTargetItem
          ? `Trực thay cho ${replacingTargetItem.employeeName}`
          : undefined,
      });
    },
    onSuccess: async () => {
      await invalidateAll();
      const newEmp = activeEmployees.find((e) => e.id === replacementEmpId);
      onSuccess(
        `Đã đổi ${replacingTargetItem?.employeeName || 'nhân sự'} → ${newEmp?.fullName || 'nhân viên mới'
        } cho ${target?.shiftName} ngày ${formatFullDateSlash(target?.workDate)}!`
      );
      onClose();
    },
    onError: (err: unknown) => {
      const msg = getErrorMessage(err) || 'Không thể đổi nhân sự cho ca làm này.';
      setFormError(msg);
      onError(msg);
    },
  });

  if (!open || !target) return null;

  const isSubmitting = assignMutation.isPending || replaceMutation.isPending;

  const handleToggleRow = (empId: string) => {
    setFormError(null);
    if (target.mode === 'assign') {
      setSelectedAddIds((prev) => {
        if (prev.includes(empId)) {
          return prev.filter((id) => id !== empId);
        }
        if (remainingSlots > 0 && prev.length >= remainingSlots) {
          setFormError(`Ca này chỉ còn thiếu tối đa ${remainingSlots} vị trí.`);
          return prev;
        }
        return [...prev, empId];
      });
    } else {
      setReplacementEmpId((prev) => (prev === empId ? '' : empId));
    }
  };

  const handleConfirm = () => {
    setFormError(null);
    if (target.mode === 'assign') {
      if (selectedAddIds.length === 0) {
        setFormError('Vui lòng chọn ít nhất 1 nhân viên trống ca để phân công.');
        return;
      }
      assignMutation.mutate();
    } else {
      if (!replacingScheduleId) {
        setFormError('Vui lòng chọn nhân viên cần thay ra.');
        return;
      }
      if (!replacementEmpId) {
        setFormError('Vui lòng chọn nhân viên thay thế.');
        return;
      }
      replaceMutation.mutate();
    }
  };

  const handleClearFilters = () => {
    setSearchInput('');
    setDebouncedSearch('');
    setRoleFilter('ALL');
    setPage(1);
  };

  const hasActiveFilter = searchInput.trim() !== '' || roleFilter !== 'ALL';

  const columns: ColumnDef<CandidateRow>[] = [
    {
      key: 'select',
      header: (
        <div className="flex items-center justify-center">
          <Checkbox checked={false} disabled aria-label="Chọn nhân viên" />
        </div>
      ),
      align: 'center',
      width: 'w-[5%]',
      className: 'w-[5%] text-center',
      render: (row) => {
        const isSelected =
          target.mode === 'assign'
            ? selectedAddIds.includes(row.emp.id)
            : replacementEmpId === row.emp.id;
        return (
          <div
            className="flex items-center justify-center h-[43px]"
            onClick={(e) => e.stopPropagation()}
          >
            <Checkbox
              checked={isSelected}
              onCheckedChange={() => handleToggleRow(row.emp.id)}
              aria-label={`Chọn nhân viên ${row.emp.fullName}`}
            />
          </div>
        );
      },
    },
    {
      key: 'employeeCode',
      header: 'Mã NV',
      width: 'w-[14%]',
      className: 'w-[14%] whitespace-nowrap',
      render: (row) => (
        <div
          onClick={() => handleToggleRow(row.emp.id)}
          className="h-[43px] flex items-center text-[13px] font-medium text-[#064343] whitespace-nowrap cursor-pointer"
        >
          {row.emp.employeeCode || '—'}
        </div>
      ),
    },
    {
      key: 'fullName',
      header: 'Tên nhân viên',
      width: 'w-[25%]',
      className: 'w-[25%] whitespace-nowrap',
      render: (row) => (
        <div
          onClick={() => handleToggleRow(row.emp.id)}
          className="h-[43px] flex items-center text-[13px] font-normal text-[#202939] whitespace-nowrap truncate max-w-[220px] cursor-pointer"
          title={row.emp.fullName}
        >
          {row.emp.fullName}
        </div>
      ),
    },
    {
      key: 'position',
      header: 'Chức vụ',
      width: 'w-[16%]',
      className: 'w-[16%] whitespace-nowrap',
      render: (row) => (
        <div
          onClick={() => handleToggleRow(row.emp.id)}
          className="h-[43px] flex items-center text-[13px] font-normal text-[#202939] whitespace-nowrap cursor-pointer"
        >
          {row.emp.position.toUpperCase() === 'TRAINER'
            ? 'PT (HLV)'
            : formatEmployeePosition(row.emp.position)}
        </div>
      ),
    },
    {
      key: 'phoneNumber',
      header: 'Số điện thoại',
      width: 'w-[16%]',
      className: 'w-[16%] whitespace-nowrap',
      render: (row) => (
        <div
          onClick={() => handleToggleRow(row.emp.id)}
          className="h-[43px] flex items-center text-[13px] font-normal text-[#202939] whitespace-nowrap cursor-pointer"
        >
          {row.emp.phoneNumber || '—'}
        </div>
      ),
    },
    {
      key: 'availability',
      header: 'Lịch trong ngày',
      width: 'w-[24%]',
      className: 'w-[24%] whitespace-nowrap',
      render: (row) => (
        <div
          onClick={() => handleToggleRow(row.emp.id)}
          className="h-[43px] flex items-center cursor-pointer"
        >
          <Badge
            variant={row.isCompletelyFree ? 'active' : 'upcoming'}
            className="text-[12.5px] font-normal px-3 py-1 rounded-[6px] whitespace-nowrap"
          >
            {row.isCompletelyFree
              ? 'Sẵn sàng'
              : `Bận ${row.otherShifts.join(', ')}`}
          </Badge>
        </div>
      ),
    },
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Danh sách nhân viên trống ca"
      onClick={() => !isSubmitting && onClose()}
      className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-[1px]"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:w-[820px] min-[1680px]:w-[950px] max-w-full bg-white h-full border-l border-[#E2E8F0] shadow-2xl flex flex-col animate-in slide-in-from-right duration-200"
      >
        {/* Header matching ContractSearchCombobox */}
        <div className="px-4 sm:px-5 min-[1680px]:px-6 py-3 min-[1680px]:py-4 border-b border-[#F1F5F9] flex flex-wrap items-center justify-between gap-2.5 min-[1680px]:gap-3 relative">
          <div className="flex items-center gap-3 min-w-0">
            <div className="absolute left-0 top-1/2 -translate-y-1/2 w-[4px] h-5 min-[1680px]:h-6 bg-[#064343]" />
            <div>
              <h3 className="text-[16px] min-[1680px]:text-[18px] font-bold text-[#011010] leading-none tracking-[-0.02em]">
                {target.mode === 'assign'
                  ? 'Danh sách nhân viên trống ca'
                  : 'Chọn nhân viên thay thế ca'}
              </h3>
              <p className="text-[12px] min-[1680px]:text-[12.5px] text-[#64748B] mt-1">
                {target.shiftName} · {target.startTime.slice(0, 5)}–{target.endTime.slice(0, 5)} · Ngày{' '}
                {formatFullDateSlash(target.workDate)} ·{' '}
                {target.mode === 'assign'
                  ? `Còn thiếu ${remainingSlots} vị trí`
                  : 'Chọn 1 nhân viên thay thế'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 min-[1680px]:gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="h-[34px] min-[1680px]:h-[38px] px-4 min-[1680px]:px-5 bg-white border border-[#CDD5DF] text-[#525252] text-[12.5px] min-[1680px]:text-[13px] font-medium rounded-[8px] hover:bg-slate-50 transition-colors cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="button"
              onClick={handleConfirm}
              disabled={isSubmitting}
              className="h-[34px] min-[1680px]:h-[38px] px-4 min-[1680px]:px-5 bg-[#064343] hover:bg-[#053737] disabled:opacity-60 text-white text-[12.5px] min-[1680px]:text-[13px] font-medium rounded-[8px] transition-colors inline-flex items-center gap-1.5 cursor-pointer disabled:cursor-not-allowed"
            >
              {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>Xác nhận</span>
            </button>
          </div>
        </div>

        {/* Search & Filter Left | Replacing Employee & Inline Error Right */}
        <div className="px-4 sm:px-5 min-[1680px]:px-6 pt-3 min-[1680px]:pt-4 pb-2 flex items-center justify-between gap-2.5 min-[1680px]:gap-3 flex-wrap">
          <div className="flex items-center gap-2.5 min-[1680px]:gap-3 flex-wrap">
            <div className="w-full sm:w-[270px] min-[1680px]:w-[300px] h-[38px] min-[1680px]:h-[44px] px-3 min-[1680px]:px-3.5 bg-slate-50 border border-slate-200 rounded-[8px] flex items-center gap-2 min-[1680px]:gap-2.5 focus-within:bg-white focus-within:border-[#064343] focus-within:ring-1 focus-within:ring-[#064343]">
              <Search className="w-4 h-4 text-[#697586] shrink-0" />
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Tìm theo mã NV, tên, SĐT..."
                className="w-full bg-transparent text-[12.5px] min-[1680px]:text-[13.5px] text-[#202939] placeholder:text-[#697586] outline-none"
              />
              {searchInput && (
                <button
                  type="button"
                  onClick={() => setSearchInput('')}
                  className="text-[#697586] hover:text-[#202939] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <Select
              value={roleFilter}
              onValueChange={(val) => {
                setRoleFilter(val);
                setPage(1);
              }}
            >
              <SelectTrigger className="w-full sm:w-[170px] min-[1680px]:w-[190px] h-[38px] min-[1680px]:h-[44px] px-3 min-[1680px]:px-3.5 bg-slate-50 border border-slate-200 rounded-[8px] text-[12.5px] min-[1680px]:text-[13.5px] text-[#202939]">
                <SelectValue placeholder="Chức vụ" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Tất cả chức vụ</SelectItem>
                <SelectItem value="TRAINER">PT (Huấn luyện viên)</SelectItem>
                <SelectItem value="RECEPTIONIST">Lễ tân</SelectItem>
              </SelectContent>
            </Select>

            {hasActiveFilter && (
              <button
                type="button"
                onClick={handleClearFilters}
                className="h-[38px] min-[1680px]:h-[44px] px-3.5 min-[1680px]:px-4 bg-white border border-[#E2E8F0] active:scale-[0.98] text-[12.5px] min-[1680px]:text-[13.5px] font-normal text-[#EE464C] rounded-[8px] shadow-2xs transition-transform flex items-center justify-center gap-2 cursor-pointer shrink-0"
                title="Xóa bộ lọc"
              >
                <TrashBinIcon className="w-4 h-4" color="#EE464C" />
                <span>Xóa bộ lọc</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-3 ml-auto">
            {formError && (
              <p className="text-[12px] min-[1680px]:text-[12.5px] font-medium text-[#EE464C] text-right">
                {formError}
              </p>
            )}

            {target.mode === 'replace' && (
              <Select
                value={replacingScheduleId}
                onValueChange={(val) => {
                  setReplacingScheduleId(val);
                  setFormError(null);
                }}
              >
                <SelectTrigger className="w-full sm:w-[220px] min-[1680px]:w-[240px] h-[38px] min-[1680px]:h-[44px] px-3 min-[1680px]:px-3.5 bg-slate-50 border border-slate-200 rounded-[8px] text-[12.5px] min-[1680px]:text-[13.5px] text-[#202939]">
                  <SelectValue placeholder="Chọn người nghỉ thay..." />
                </SelectTrigger>
                <SelectContent>
                  {activeInShift.map((r) => (
                    <SelectItem
                      key={r.scheduleId}
                      value={r.scheduleId}
                      disabled={Boolean(r.hasAttendance)}
                    >
                      Thay cho: {r.employeeName}
                      {r.hasAttendance ? ' (Đã chấm công)' : ''}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>
        </div>

        {/* DataTable */}
        <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-2">
          <DataTable
            columns={columns}
            data={pagedRows}
            isLoading={isLoadingEmps}
            keyExtractor={(row) => row.emp.id}
            onRowClick={(row) => handleToggleRow(row.emp.id)}
            rowHeightClass="h-[37px] min-[1680px]:h-[43px]"
            tableClassName="w-full min-w-[640px] sm:min-w-full"
            emptyState={<EmptySearchState onClearFilter={handleClearFilters} />}
          />
        </div>

        {/* Bottom Pagination */}
        <div className="px-4 sm:px-5 min-[1680px]:px-6 py-2.5 min-[1680px]:py-3.5 bg-white">
          <ViolationPagination
            pageIndex={page}
            pageSize={pageSize}
            totalCount={totalCount}
            totalPages={totalPages}
            hasPreviousPage={page > 1}
            hasNextPage={page < totalPages}
            onPageChange={setPage}
            onPageSizeChange={(size) => {
              setPageSize(size);
              setPage(1);
            }}
          />
        </div>
      </div>
    </div>
  );
}
