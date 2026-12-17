'use client';

import React, { useId, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Check, ChevronDown, Search, X } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui';
import { employeeService } from '@/lib/api';
import { useAuthStore } from '@/lib/store/authStore';
import { cn } from '@/lib/utils';

export function useIsDeskReceptionistAccount(): boolean {
  const user = useAuthStore((s) => s.user);
  return Boolean(
    user?.roles?.includes('RECEPTIONIST') &&
      !user?.roles?.includes('ADMIN') &&
      user?.hasEmployeeProfile === false
  );
}

interface StaffPerformerSelectProps {
  label?: string;
  positions?: string;
  value: string;
  onChange: (userId: string) => void;
  required?: boolean;
  error?: string;
  placeholder?: string;
  valueKey?: 'userId' | 'id';
  className?: string;
  onFocusField?: () => void;
}

export function StaffPerformerSelect({
  label = 'Nhân viên thực hiện',
  positions = 'RECEPTIONIST',
  value,
  onChange,
  required = false,
  error,
  placeholder,
  valueKey = 'userId',
  className,
  onFocusField,
}: StaffPerformerSelectProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const listboxId = useId();

  const { data: lookupRes, isLoading } = useQuery({
    queryKey: ['employees-lookup', positions],
    queryFn: async () => {
      const res = await employeeService.lookup(positions);
      return res?.data ?? [];
    },
    staleTime: 60_000,
  });

  const employees = useMemo(() => lookupRes ?? [], [lookupRes]);

  const selectedEmployee = useMemo(
    () =>
      employees.find((emp) =>
        valueKey === 'id' ? emp.id === value : emp.userId === value
      ) ?? null,
    [employees, value, valueKey]
  );

  const filteredEmployees = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return employees;
    return employees.filter(
      (emp) =>
        emp.fullName.toLowerCase().includes(q) ||
        emp.employeeCode.toLowerCase().includes(q) ||
        (emp.nickname && emp.nickname.toLowerCase().includes(q))
    );
  }, [employees, search]);

  const effectivePlaceholder =
    placeholder ?? (required ? 'Chọn nhân viên' : 'Mặc định tài khoản hiện tại');

  return (
    <div className={cn('space-y-1 min-[1680px]:space-y-1.5 min-w-0', className)}>
      <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#2F3D50] flex items-center gap-1">
        <span>{label}</span>
        {required && <span className="text-[#EE0033]">*</span>}
      </label>

      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <button
            type="button"
            role="combobox"
            aria-controls={listboxId}
            aria-expanded={open}
            onClick={onFocusField}
            className={cn(
              'flex h-[38px] min-[1680px]:h-[42px] w-full items-center justify-between rounded-[8px] border px-3 min-[1680px]:px-3.5 py-2 text-[13px] min-[1680px]:text-[13.5px] transition-colors outline-none cursor-pointer',
              error
                ? 'border-[#EE464C] bg-[#FFF5F5]'
                : open
                ? 'border-[#064343] bg-white ring-1 ring-[#064343]'
                : 'border-slate-200 bg-slate-50 hover:border-[#CBD5E1]'
            )}
          >
            <span
              className={cn(
                'truncate text-left',
                selectedEmployee ? 'text-[#202939] font-normal' : 'text-[#94A3B8] font-normal'
              )}
            >
              {selectedEmployee
                ? `${selectedEmployee.fullName} (${selectedEmployee.employeeCode})`
                : isLoading
                ? 'Đang tải...'
                : effectivePlaceholder}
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
                    onChange('');
                  }}
                  className="w-5 h-5 rounded-[6px] inline-flex items-center justify-center text-[#94A3B8] hover:bg-[#FEE2E2]/80 hover:text-[#EE0033] transition-colors cursor-pointer"
                  title="Bỏ chọn"
                >
                  <X className="w-3.5 h-3.5 stroke-[2.2]" />
                </span>
              )}
              <ChevronDown className="w-4 h-4 text-[#064343] shrink-0" />
            </div>
          </button>
        </PopoverTrigger>

        <PopoverContent
          align="start"
          sideOffset={4}
          collisionPadding={12}
          className="w-[var(--radix-popover-trigger-width)] min-w-[260px] p-2 bg-white border border-[#E2E8F0] rounded-[10px] shadow-[0px_10px_30px_rgba(0,0,0,0.12)] z-[120]"
        >
          <div className="h-[34px] min-[1680px]:h-[38px] px-3 mb-2 bg-slate-50 border border-slate-200 rounded-[8px] flex items-center gap-2 focus-within:bg-white focus-within:border-[#064343] focus-within:ring-1 focus-within:ring-[#064343]">
            <Search className="w-4 h-4 text-[#697586] shrink-0" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm tên hoặc mã nhân viên..."
              className="w-full bg-transparent text-[12.5px] min-[1680px]:text-[13px] text-[#202939] placeholder:text-[#697586] outline-none"
              autoFocus
            />
          </div>

          <div id={listboxId} role="listbox" className="max-h-[220px] overflow-y-auto space-y-1">
            {!required && (
              <button
                type="button"
                onClick={() => {
                  onChange('');
                  setOpen(false);
                  setSearch('');
                }}
                className={cn(
                  'w-full px-3 py-2 rounded-[6px] text-left transition-colors cursor-pointer flex items-center justify-between gap-2 text-[12.5px] min-[1680px]:text-[13px]',
                  !value
                    ? 'bg-[#E3EDED] text-[#064343] font-medium'
                    : 'bg-white hover:bg-[#F0F5F5] text-[#64748B]'
                )}
              >
                <span className="truncate">Mặc định tài khoản hiện tại</span>
                {!value && <Check className="w-4 h-4 text-[#064343] shrink-0" />}
              </button>
            )}

            {filteredEmployees.length === 0 ? (
              <div className="py-5 text-center text-[12px] min-[1680px]:text-[13px] text-[#64748B]">
                Không tìm thấy nhân viên phù hợp.
              </div>
            ) : (
              filteredEmployees.map((emp) => {
                const optionValue = valueKey === 'id' ? emp.id : emp.userId;
                const isSelected = optionValue === value;
                return (
                  <button
                    key={emp.id}
                    type="button"
                    onClick={() => {
                      onChange(optionValue);
                      setOpen(false);
                      setSearch('');
                    }}
                    className={cn(
                      'w-full px-3 py-2 rounded-[6px] text-left transition-colors cursor-pointer flex items-center justify-between gap-2',
                      isSelected
                        ? 'bg-[#E3EDED] text-[#064343]'
                        : 'bg-white hover:bg-[#F0F5F5] text-[#202939]'
                    )}
                  >
                    <div className="min-w-0">
                      <p className="text-[12.5px] min-[1680px]:text-[13px] font-medium truncate">
                        {emp.fullName}
                      </p>
                      <p className="text-[11.5px] min-[1680px]:text-[12px] text-[#64748B] truncate">
                        {emp.employeeCode}
                        {emp.position ? ` · ${emp.position === 'TRAINER' ? 'Huấn luyện viên' : 'Lễ tân'}` : ''}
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

      {error && (
        <p className="text-[11.5px] min-[1680px]:text-[12px] text-[#EE464C] leading-none pt-0.5">
          {error}
        </p>
      )}
    </div>
  );
}

export default StaffPerformerSelect;
