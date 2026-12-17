'use client';

import React, { useMemo, useState } from 'react';
import { Check, ChevronDown, Search, X } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui';
import { formatSalaryNumber, cn } from '@/lib/utils';
import { formatPosition } from '@/lib/utils/formatters';
import type { EmployeeOption, TrainerOption } from './useRegisterMemberPackage';

interface StaffAssignmentSectionProps {
  isPt: boolean;
  employeeList: EmployeeOption[];
  salesEmployeeId: string;
  setSalesEmployeeId: (id: string) => void;
  creatorEmployeeId: string;
  setCreatorEmployeeId: (id: string) => void;
  trainerList: TrainerOption[];
  selectedTrainerId: string;
  setSelectedTrainerId: (id: string) => void;
  onClearTrainerError: () => void;
  trainerError?: string;
  creatorRequired?: boolean;
  creatorError?: string;
  onClearCreatorError?: () => void;
}

export function StaffAssignmentSection({
  isPt,
  employeeList,
  salesEmployeeId,
  setSalesEmployeeId,
  creatorEmployeeId,
  setCreatorEmployeeId,
  trainerList,
  selectedTrainerId,
  setSelectedTrainerId,
  onClearTrainerError,
  trainerError,
  creatorRequired = false,
  creatorError,
  onClearCreatorError,
}: StaffAssignmentSectionProps) {
  const [salesComboboxOpen, setSalesComboboxOpen] = useState(false);
  const [salesSearch, setSalesSearch] = useState('');
  const [trainerComboboxOpen, setTrainerComboboxOpen] = useState(false);
  const [trainerSearch, setTrainerSearch] = useState('');
  const [creatorComboboxOpen, setCreatorComboboxOpen] = useState(false);
  const [creatorSearch, setCreatorSearch] = useState('');

  const selectedSales = useMemo(
    () => employeeList.find((e) => e.id === salesEmployeeId) || null,
    [employeeList, salesEmployeeId]
  );

  const filteredSalesEmployees = useMemo(() => {
    if (!salesSearch.trim()) return employeeList;
    const q = salesSearch.toLowerCase();
    return employeeList.filter(
      (emp) =>
        emp.fullName.toLowerCase().includes(q) ||
        emp.employeeCode.toLowerCase().includes(q) ||
        emp.position.toLowerCase().includes(q)
    );
  }, [employeeList, salesSearch]);

  const selectedTrainer = useMemo(
    () => trainerList.find((t) => t.id === selectedTrainerId) || null,
    [trainerList, selectedTrainerId]
  );

  const filteredTrainers = useMemo(() => {
    if (!trainerSearch.trim()) return trainerList;
    const q = trainerSearch.toLowerCase();
    return trainerList.filter(
      (tr) =>
        tr.fullName.toLowerCase().includes(q) ||
        (tr.specialties && tr.specialties.some((s) => s.toLowerCase().includes(q)))
    );
  }, [trainerList, trainerSearch]);

  const creatorOptions = useMemo(
    () => employeeList.filter((emp) => emp.position?.toUpperCase() === 'RECEPTIONIST'),
    [employeeList]
  );

  const selectedCreator = useMemo(
    () => creatorOptions.find((e) => e.id === creatorEmployeeId) || null,
    [creatorOptions, creatorEmployeeId]
  );

  const filteredCreatorEmployees = useMemo(() => {
    if (!creatorSearch.trim()) return creatorOptions;
    const q = creatorSearch.toLowerCase();
    return creatorOptions.filter(
      (emp) =>
        emp.fullName.toLowerCase().includes(q) ||
        emp.employeeCode.toLowerCase().includes(q) ||
        emp.position.toLowerCase().includes(q)
    );
  }, [creatorOptions, creatorSearch]);

  return (
    <section className="space-y-3 min-[1680px]:space-y-4">
      <div className="border-b border-[#F1F5F9] pb-2 min-[1680px]:pb-2.5 flex items-center justify-between gap-2 mr-1 sm:mr-3 min-[1680px]:mr-5">
        <h3 className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#011010] tracking-[-0.0074em] uppercase">
          NHÂN VIÊN PHỤ TRÁCH
        </h3>
      </div>

      <div className="px-1 sm:px-3 min-[1680px]:px-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-4 min-[1680px]:gap-x-8 gap-y-3 min-[1680px]:gap-y-5">
        <div className="flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0">
          <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939]">
            Nhân viên tư vấn (Sales)
          </label>
          <Popover open={salesComboboxOpen} onOpenChange={setSalesComboboxOpen}>
            <PopoverTrigger asChild>
              <button
                type="button"
                role="combobox"
                aria-expanded={salesComboboxOpen}
                className={cn(
                  'flex h-[38px] min-[1680px]:h-[42px] w-full items-center justify-between rounded-[8px] border px-3 min-[1680px]:px-3.5 py-2 text-[13px] min-[1680px]:text-[14px] text-[#2F3D50] transition-colors outline-none cursor-pointer',
                  salesComboboxOpen
                    ? 'border-[#064343] bg-white ring-1 ring-[#064343]'
                    : 'border-slate-200 bg-slate-50 hover:border-[#064343]'
                )}
              >
                <span className={cn('truncate', !selectedSales ? 'text-slate-400' : 'text-[#202939] font-medium')}>
                  {selectedSales
                    ? `${selectedSales.fullName} (${selectedSales.employeeCode || 'NV'})`
                    : 'Chọn nhân viên tư vấn'}
                </span>
                <div className="flex items-center gap-1 shrink-0 ml-2">
                  {selectedSales && (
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
                        setSalesEmployeeId('');
                      }}
                      className="w-5 h-5 rounded-[6px] inline-flex items-center justify-center text-[#94A3B8] hover:bg-[#FEE2E2]/80 hover:text-[#EE0033] transition-colors cursor-pointer"
                      title="Bỏ chọn"
                    >
                      <X className="w-3.5 h-3.5 stroke-[2.2]" />
                    </span>
                  )}
                  <ChevronDown className="w-4 h-4 text-[#064343] stroke-[2.2]" />
                </div>
              </button>
            </PopoverTrigger>

            <PopoverContent
              align="start"
              sideOffset={4}
              collisionPadding={12}
              className="w-[var(--radix-popover-trigger-width)] min-w-[300px] p-2 bg-white border border-[#E2E8F0] rounded-[10px] shadow-[0px_10px_30px_rgba(0,0,0,0.12)] z-50"
            >
              <div className="h-[34px] min-[1680px]:h-[38px] px-3 mb-2 bg-slate-50 border border-slate-200 rounded-[8px] flex items-center gap-2 focus-within:bg-white focus-within:border-[#064343] focus-within:ring-1 focus-within:ring-[#064343] transition-colors">
                <Search className="w-4 h-4 text-[#697586] shrink-0" />
                <input
                  type="text"
                  value={salesSearch}
                  onChange={(e) => setSalesSearch(e.target.value)}
                  placeholder="Tìm theo tên hoặc mã nhân viên..."
                  className="w-full bg-transparent text-[12.5px] min-[1680px]:text-[13.5px] text-[#202939] placeholder:text-[#697586] outline-none"
                  autoFocus
                />
              </div>

              <div className="max-h-[240px] overflow-y-auto space-y-1">
                {filteredSalesEmployees.length === 0 ? (
                  <div className="py-6 text-center text-[12px] min-[1680px]:text-[13px] text-[#64748B]">
                    Không tìm thấy nhân viên nào.
                  </div>
                ) : (
                  filteredSalesEmployees.map((emp) => {
                    const isCurrent = emp.id === salesEmployeeId;
                    return (
                      <button
                        key={emp.id}
                        type="button"
                        onClick={() => {
                          setSalesEmployeeId(emp.id);
                          setSalesComboboxOpen(false);
                          setSalesSearch('');
                        }}
                        className={cn(
                          'w-full px-3 py-2 rounded-[6px] text-left transition-colors cursor-pointer flex items-center justify-between gap-2',
                          isCurrent
                            ? 'bg-[#E3EDED] text-[#064343]'
                            : 'bg-white hover:bg-[#F0F5F5] text-[#202939]'
                        )}
                      >
                        <div className="min-w-0">
                          <p className="text-[12.5px] min-[1680px]:text-[13.5px] font-medium truncate">{emp.fullName}</p>
                          <p className="text-[11.5px] min-[1680px]:text-[12px] text-[#64748B] truncate">
                            {emp.employeeCode} {emp.position ? `· ${formatPosition(emp.position)}` : ''}
                          </p>
                        </div>
                        {isCurrent && <Check className="w-4 h-4 text-[#064343] shrink-0" />}
                      </button>
                    );
                  })
                )}
              </div>
            </PopoverContent>
          </Popover>
        </div>

        <div className="flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0">
          <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939] flex items-center gap-1">
            <span>Huấn luyện viên</span>
            {isPt && <span className="text-[#EE0033]">*</span>}
          </label>

          {!isPt ? (
            <div className="h-[38px] min-[1680px]:h-[42px] px-3 min-[1680px]:px-3.5 bg-slate-50 border border-slate-200 rounded-[8px] flex items-center text-[13px] min-[1680px]:text-[14px] text-slate-400 select-none cursor-not-allowed">
              Không áp dụng gói thường
            </div>
          ) : (
            <Popover open={trainerComboboxOpen} onOpenChange={setTrainerComboboxOpen}>
              <PopoverTrigger asChild>
                <button
                  type="button"
                  role="combobox"
                  aria-expanded={trainerComboboxOpen}
                  className={cn(
                    'flex h-[38px] min-[1680px]:h-[42px] w-full items-center justify-between rounded-[8px] border px-3 min-[1680px]:px-3.5 py-2 text-[13px] min-[1680px]:text-[14px] text-[#2F3D50] transition-colors outline-none cursor-pointer',
                    trainerError
                      ? 'border-[#EE464C] bg-[#FFF5F5]'
                      : trainerComboboxOpen
                        ? 'border-[#064343] bg-white ring-1 ring-[#064343]'
                        : 'border-slate-200 bg-slate-50 hover:border-[#064343]'
                  )}
                >
                  <span className={cn('truncate', !selectedTrainer ? 'text-slate-400' : 'text-[#202939] font-medium')}>
                    {selectedTrainer
                      ? `${selectedTrainer.fullName}${selectedTrainer.pricePerSession > 0 ? ` · ${formatSalaryNumber(selectedTrainer.pricePerSession)}đ/buổi` : ''}`
                      : 'Chọn huấn luyện viên'}
                  </span>
                  <div className="flex items-center gap-1 shrink-0 ml-2">
                    {selectedTrainer && (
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
                          setSelectedTrainerId('');
                        }}
                        className="w-5 h-5 rounded-[6px] inline-flex items-center justify-center text-[#94A3B8] hover:bg-[#FEE2E2]/80 hover:text-[#EE0033] transition-colors cursor-pointer"
                        title="Bỏ chọn huấn luyện viên"
                      >
                        <X className="w-3.5 h-3.5 stroke-[2.2]" />
                      </span>
                    )}
                    <ChevronDown className="w-4 h-4 text-[#064343] stroke-[2.2]" />
                  </div>
                </button>
              </PopoverTrigger>

              <PopoverContent
                align="start"
                sideOffset={4}
                collisionPadding={12}
                className="w-[var(--radix-popover-trigger-width)] min-w-[300px] p-2 bg-white border border-[#E2E8F0] rounded-[10px] shadow-[0px_10px_30px_rgba(0,0,0,0.12)] z-50"
              >
                <div className="h-[34px] min-[1680px]:h-[38px] px-3 mb-2 bg-slate-50 border border-slate-200 rounded-[8px] flex items-center gap-2 focus-within:bg-white focus-within:border-[#064343] focus-within:ring-1 focus-within:ring-[#064343] transition-colors">
                  <Search className="w-4 h-4 text-[#697586] shrink-0" />
                  <input
                    type="text"
                    value={trainerSearch}
                    onChange={(e) => setTrainerSearch(e.target.value)}
                    placeholder="Tìm theo tên hoặc chuyên môn huấn luyện viên..."
                    className="w-full bg-transparent text-[12.5px] min-[1680px]:text-[13.5px] text-[#202939] placeholder:text-[#697586] outline-none"
                    autoFocus
                  />
                </div>

                <div className="max-h-[240px] overflow-y-auto space-y-1">
                  {filteredTrainers.length === 0 ? (
                    <div className="py-6 text-center text-[12px] min-[1680px]:text-[13px] text-[#64748B]">
                      Không tìm thấy huấn luyện viên nào.
                    </div>
                  ) : (
                    filteredTrainers.map((tr) => {
                      const isCurrent = tr.id === selectedTrainerId;
                      return (
                        <button
                          key={tr.id}
                          type="button"
                          onClick={() => {
                            setSelectedTrainerId(tr.id);
                            setTrainerComboboxOpen(false);
                            setTrainerSearch('');
                            onClearTrainerError();
                          }}
                          className={cn(
                            'w-full px-3 py-2 rounded-[6px] text-left transition-colors cursor-pointer flex items-center justify-between gap-2',
                            isCurrent
                              ? 'bg-[#E3EDED] text-[#064343]'
                              : 'bg-white hover:bg-[#F0F5F5] text-[#202939]'
                          )}
                        >
                          <div className="min-w-0">
                            <p className="text-[12.5px] min-[1680px]:text-[13.5px] font-medium truncate">{tr.fullName}</p>
                            {tr.specialties && tr.specialties.length > 0 && (
                              <p className="text-[11.5px] min-[1680px]:text-[12px] text-[#64748B] truncate">
                                {tr.specialties.join(', ')}
                              </p>
                            )}
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <span
                              className={cn(
                                'text-[12px] min-[1680px]:text-[12.5px] shrink-0',
                                tr.pricePerSession > 0 ? 'font-semibold text-[#064343]' : 'text-[#94A3B8]'
                              )}
                            >
                              {tr.pricePerSession > 0
                                ? `${formatSalaryNumber(tr.pricePerSession)}đ/buổi`
                                : 'Chưa cài giá'}
                            </span>
                            {isCurrent && <Check className="w-4 h-4 text-[#064343] shrink-0" />}
                          </div>
                        </button>
                      );
                    })
                  )}
                </div>
              </PopoverContent>
            </Popover>
          )}
          {trainerError && (
            <p className="text-[11.5px] min-[1680px]:text-[12px] text-[#EE464C] font-normal leading-none mt-1.5 animate-in fade-in duration-200">
              {trainerError}
            </p>
          )}
        </div>

        <div className="flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0">
          <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939] flex items-center gap-1">
            <span>Người tạo hợp đồng</span>
            {creatorRequired && <span className="text-[#EE0033]">*</span>}
          </label>
          <Popover open={creatorComboboxOpen} onOpenChange={setCreatorComboboxOpen}>
            <PopoverTrigger asChild>
              <button
                type="button"
                role="combobox"
                aria-expanded={creatorComboboxOpen}
                onClick={onClearCreatorError}
                className={cn(
                  'flex h-[38px] min-[1680px]:h-[42px] w-full items-center justify-between rounded-[8px] border px-3 min-[1680px]:px-3.5 py-2 text-[13px] min-[1680px]:text-[14px] text-[#2F3D50] transition-colors outline-none cursor-pointer',
                  creatorError
                    ? 'border-[#EE464C] bg-[#FFF5F5]'
                    : creatorComboboxOpen
                    ? 'border-[#064343] bg-white ring-1 ring-[#064343]'
                    : 'border-slate-200 bg-slate-50 hover:border-[#064343]'
                )}
              >
                <span className={cn('truncate', !selectedCreator ? 'text-slate-400' : 'text-[#202939] font-medium')}>
                  {selectedCreator
                    ? `${selectedCreator.fullName} (${selectedCreator.employeeCode || 'NV'})`
                    : 'Chọn nhân viên tạo hợp đồng'}
                </span>
                <div className="flex items-center gap-1 shrink-0 ml-2">
                  {selectedCreator && (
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
                        setCreatorEmployeeId('');
                      }}
                      className="w-5 h-5 rounded-[6px] inline-flex items-center justify-center text-[#94A3B8] hover:bg-[#FEE2E2]/80 hover:text-[#EE0033] transition-colors cursor-pointer"
                      title="Bỏ chọn"
                    >
                      <X className="w-3.5 h-3.5 stroke-[2.2]" />
                    </span>
                  )}
                  <ChevronDown className="w-4 h-4 text-[#064343] stroke-[2.2]" />
                </div>
              </button>
            </PopoverTrigger>

            <PopoverContent
              align="start"
              sideOffset={4}
              collisionPadding={12}
              className="w-[var(--radix-popover-trigger-width)] min-w-[300px] p-2 bg-white border border-[#E2E8F0] rounded-[10px] shadow-[0px_10px_30px_rgba(0,0,0,0.12)] z-50"
            >
              <div className="h-[34px] min-[1680px]:h-[38px] px-3 mb-2 bg-slate-50 border border-slate-200 rounded-[8px] flex items-center gap-2 focus-within:bg-white focus-within:border-[#064343] focus-within:ring-1 focus-within:ring-[#064343] transition-colors">
                <Search className="w-4 h-4 text-[#697586] shrink-0" />
                <input
                  type="text"
                  value={creatorSearch}
                  onChange={(e) => setCreatorSearch(e.target.value)}
                  placeholder="Tìm theo tên hoặc mã nhân viên..."
                  className="w-full bg-transparent text-[12.5px] min-[1680px]:text-[13.5px] text-[#202939] placeholder:text-[#697586] outline-none"
                  autoFocus
                />
              </div>

              <div className="max-h-[240px] overflow-y-auto space-y-1">
                {filteredCreatorEmployees.length === 0 ? (
                  <div className="py-6 text-center text-[12px] min-[1680px]:text-[13px] text-[#64748B]">
                    Không tìm thấy nhân viên nào.
                  </div>
                ) : (
                  filteredCreatorEmployees.map((emp) => {
                    const isCurrent = emp.id === creatorEmployeeId;
                    return (
                      <button
                        key={emp.id}
                        type="button"
                        onClick={() => {
                          setCreatorEmployeeId(emp.id);
                          onClearCreatorError?.();
                          setCreatorComboboxOpen(false);
                          setCreatorSearch('');
                        }}
                        className={cn(
                          'w-full px-3 py-2 rounded-[6px] text-left transition-colors cursor-pointer flex items-center justify-between gap-2',
                          isCurrent
                            ? 'bg-[#E3EDED] text-[#064343]'
                            : 'bg-white hover:bg-[#F0F5F5] text-[#202939]'
                        )}
                      >
                        <div className="min-w-0">
                          <p className="text-[12.5px] min-[1680px]:text-[13.5px] font-medium truncate">{emp.fullName}</p>
                          <p className="text-[11.5px] min-[1680px]:text-[12px] text-[#64748B] truncate">
                            {emp.employeeCode} {emp.position ? `· ${formatPosition(emp.position)}` : ''}
                          </p>
                        </div>
                        {isCurrent && <Check className="w-4 h-4 text-[#064343] shrink-0" />}
                      </button>
                    );
                  })
                )}
              </div>
            </PopoverContent>
          </Popover>
          {creatorError && (
            <p className="text-[11.5px] min-[1680px]:text-[12px] text-[#EE464C] font-normal leading-none mt-1.5 animate-in fade-in duration-200">
              {creatorError}
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
