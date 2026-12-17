'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { X, Check, Search, ChevronDown } from 'lucide-react';
import {
  DatePicker,
  NumberStepper,
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
  Switch,
} from '@/components/ui';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { employeeService, packageService, trainerService } from '@/lib/api';
import { formatSalaryNumber, cn } from '@/lib/utils';
import { isPtPackage, type PackageSummary } from '@/types/package';
import type { PackageEditFormState } from './packageDetailHelpers';

const DEFAULT_PROMOTION_OPTIONS = [
  'Ưu đãi khách hàng thân thiết (Giảm 10%)',
  'Chương trình khuyến mãi mùa hè sôi động',
  'Ưu đãi đăng ký gói dài hạn (Tặng 1 tháng)',
  'Voucher chào mừng hội viên mới',
];

interface PackageEditFormProps {
  editForm: PackageEditFormState;
  setEditForm: React.Dispatch<React.SetStateAction<PackageEditFormState>>;
  packageType?: string | null;
  isPaid: boolean;
  canChangePackage?: boolean;
  initialPromotionName?: string | null;
}

export function PackageEditForm({
  editForm,
  setEditForm,
  packageType,
  isPaid,
  canChangePackage = false,
  initialPromotionName,
}: PackageEditFormProps) {
  const [promotionComboboxOpen, setPromotionComboboxOpen] = useState(false);
  const [promotionSearch, setPromotionSearch] = useState('');
  const [promotionOptions, setPromotionOptions] = useState<string[]>(() =>
    initialPromotionName && !DEFAULT_PROMOTION_OPTIONS.includes(initialPromotionName)
      ? [initialPromotionName, ...DEFAULT_PROMOTION_OPTIONS]
      : DEFAULT_PROMOTION_OPTIONS
  );

  useEffect(() => {
    if (initialPromotionName && !promotionOptions.includes(initialPromotionName)) {
      setPromotionOptions((prev) => [initialPromotionName, ...prev]);
    }
  }, [initialPromotionName, promotionOptions]);

  const filteredPromotions = useMemo(() => {
    if (!promotionSearch.trim()) return promotionOptions;
    const q = promotionSearch.toLowerCase();
    return promotionOptions.filter((item) => item.toLowerCase().includes(q));
  }, [promotionOptions, promotionSearch]);

  const { data: trainersData } = useQuery({
    queryKey: ['admin-trainers-list'],
    queryFn: async () => {
      const res = await trainerService.list({ pageSize: 100 });
      const raw = res?.data;
      if (Array.isArray(raw)) return raw;
      if (raw && typeof raw === 'object' && 'items' in raw && Array.isArray((raw as { items: unknown[] }).items)) {
        return (raw as { items: unknown[] }).items;
      }
      return [];
    },
  });

  const { data: packagesData } = useQuery({
    queryKey: ['admin-packages-edit-options'],
    queryFn: async () => {
      const res = await packageService.adminList({ pageSize: 100 });
      const raw = res?.data;
      const list = Array.isArray(raw)
        ? raw
        : raw && typeof raw === 'object' && 'items' in raw && Array.isArray((raw as { items: unknown[] }).items)
          ? (raw as { items: PackageSummary[] }).items
          : [];
      const active = (list as PackageSummary[]).filter((item) => item.status === 'ACTIVE');
      return active.length > 0 ? active : (list as PackageSummary[]);
    },
    enabled: canChangePackage,
  });

  const trainerOptions = useMemo(
    () =>
      ((trainersData as Array<{ id: string; fullName?: string; user?: { fullName?: string }; trainerCode?: string; pricePerSession?: number }>) || []).map(
        (t) => ({
          id: t.id,
          fullName: t.user?.fullName || t.fullName || 'Huấn luyện viên',
          trainerCode: t.trainerCode || '',
          pricePerSession: Number(t.pricePerSession ?? 0),
        })
      ),
    [trainersData]
  );

  const selectedPackageOption = useMemo(
    () => (packagesData || []).find((item) => item.id === editForm.newPackageId) || null,
    [packagesData, editForm.newPackageId]
  );

  const effectiveIsPt = selectedPackageOption
    ? isPtPackage(selectedPackageOption)
    : packageType === 'PT';

  const selectedTrainerOption = useMemo(
    () => trainerOptions.find((t) => t.id === editForm.trainerId) || null,
    [trainerOptions, editForm.trainerId]
  );

  const previewPricing = useMemo(() => {
    if (!canChangePackage || !selectedPackageOption) return null;
    const isPtDynamic = Boolean(
      effectiveIsPt && selectedPackageOption.totalSessions && selectedPackageOption.totalSessions > 0
    );
    const basePrice =
      isPtDynamic && selectedTrainerOption && selectedTrainerOption.pricePerSession > 0
        ? selectedPackageOption.totalSessions! * selectedTrainerOption.pricePerSession
        : selectedPackageOption.price ?? 0;
    const discountByPercent = Math.round(basePrice * (Math.min(100, Math.max(0, Number(editForm.discountPercent) || 0)) / 100));
    const discountDirect = Math.max(0, Number(editForm.discountAmount) || 0);
    const effectivePrice = Math.max(0, basePrice - discountByPercent - discountDirect);
    const vatRate = editForm.applyVat ? (Number(editForm.vatPercent) || 10) : 0;
    const vatAmount = editForm.applyVat ? Math.round(effectivePrice * (vatRate / 100)) : 0;
    return {
      basePrice,
      discountTotal: discountByPercent + discountDirect,
      vatRate,
      vatAmount,
      finalTotal: effectivePrice + vatAmount,
      isPtDynamic,
    };
  }, [
    canChangePackage,
    selectedPackageOption,
    effectiveIsPt,
    selectedTrainerOption,
    editForm.discountPercent,
    editForm.discountAmount,
    editForm.applyVat,
    editForm.vatPercent,
  ]);

  const { data: employeesData } = useQuery({
    queryKey: ['employees-lookup', 'RECEPTIONIST,TRAINER'],
    queryFn: async () => {
      try {
        const res = await employeeService.lookup('RECEPTIONIST,TRAINER');
        return res?.data ?? [];
      } catch {
        return [];
      }
    },
  });

  return (
    <div className="space-y-5 min-[1680px]:space-y-6 pt-2 min-[1680px]:pt-3">
      <div className="bg-white">
        <div className="border-b border-[#F1F5F9] pb-2 mb-3.5 min-[1680px]:mb-4">
          <h4 className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#011010] tracking-[-0.0074em] uppercase">
            ĐIỀU CHỈNH THỜI HẠN &amp; HỢP ĐỒNG
          </h4>
        </div>

        <div className="px-2 sm:px-3 min-[1680px]:px-5 grid grid-cols-1 md:grid-cols-3 gap-x-4 min-[1680px]:gap-x-6 gap-y-3.5 min-[1680px]:gap-y-5">
          {canChangePackage && (
            <div className="flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0 md:col-span-3">
              <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939] flex items-center gap-1">
                Gói tập <span className="text-[#EE0033]">*</span>
              </label>
              <Select
                value={editForm.newPackageId || undefined}
                onValueChange={(val) => {
                  const nextPkg = (packagesData || []).find((item) => item.id === val) || null;
                  const nextIsPt = nextPkg ? isPtPackage(nextPkg) : false;
                  setEditForm((prev) => ({
                    ...prev,
                    newPackageId: val,
                    trainerId: nextIsPt ? prev.trainerId : '',
                    bonusMonths: nextIsPt ? 0 : prev.bonusMonths,
                    bonusSessions: nextIsPt ? prev.bonusSessions : 0,
                  }));
                }}
              >
                <SelectTrigger className="h-[38px] min-[1680px]:h-[42px] w-full rounded-[8px] px-3 min-[1680px]:px-3.5 py-1.5 min-[1680px]:py-2 text-[13px] min-[1680px]:text-[14px] text-[#2F3D50] bg-slate-50 border-slate-200 focus:bg-white focus:border-[#064343] focus:ring-1 focus:ring-[#064343]">
                  <SelectValue placeholder="Chọn gói tập" />
                </SelectTrigger>
                <SelectContent className="z-[200] max-h-[260px]">
                  {(packagesData || []).map((item) => (
                    <SelectItem key={item.id} value={item.id}>
                      {item.name} ({item.packageCode}) — {formatSalaryNumber(item.price)} ₫
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          <div className="flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0">
            <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939] flex items-center gap-1">
              Ngày bắt đầu áp dụng <span className="text-[#EE0033]">*</span>
            </label>
            <DatePicker
              value={editForm.startDate}
              onChange={(val) => setEditForm((prev) => ({ ...prev, startDate: val }))}
              placeholder="Chọn ngày bắt đầu"
              className="h-[38px] min-[1680px]:h-[42px] text-[13px] min-[1680px]:text-[14px]"
            />
          </div>

          <div className="flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0">
            <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939]">
              Nhân viên bán hàng
            </label>
            <Select
              value={editForm.salesEmployeeId || 'NONE'}
              onValueChange={(val) => setEditForm((prev) => ({ ...prev, salesEmployeeId: val === 'NONE' ? '' : val }))}
            >
              <SelectTrigger className="h-[38px] min-[1680px]:h-[42px] w-full rounded-[8px] px-3 min-[1680px]:px-3.5 py-1.5 min-[1680px]:py-2 text-[13px] min-[1680px]:text-[14px] text-[#2F3D50] bg-slate-50 border-slate-200 focus:bg-white focus:border-[#064343] focus:ring-1 focus:ring-[#064343]">
                <SelectValue placeholder="Chọn nhân viên bán" />
              </SelectTrigger>
              <SelectContent className="z-[200]">
                <SelectItem value="NONE">Chưa chọn nhân viên</SelectItem>
                {(employeesData as Array<{ id: string; userId: string; fullName?: string; employeeCode?: string }>)?.map((emp) => (
                  <SelectItem key={emp.id} value={emp.userId}>
                    {emp.fullName || emp.employeeCode || 'Nhân viên'} {emp.employeeCode ? `(${emp.employeeCode})` : ''}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {effectiveIsPt && (
            <div className="flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0">
              <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939]">
                Huấn luyện viên phụ trách {canChangePackage && <span className="text-[#EE0033]">*</span>}
              </label>
              <Select
                value={editForm.trainerId || 'NONE'}
                onValueChange={(val) => setEditForm((prev) => ({ ...prev, trainerId: val === 'NONE' ? '' : val }))}
              >
                <SelectTrigger className="h-[38px] min-[1680px]:h-[42px] w-full rounded-[8px] px-3 min-[1680px]:px-3.5 py-1.5 min-[1680px]:py-2 text-[13px] min-[1680px]:text-[14px] text-[#2F3D50] bg-slate-50 border-slate-200 focus:bg-white focus:border-[#064343] focus:ring-1 focus:ring-[#064343]">
                  <SelectValue placeholder="Chọn huấn luyện viên" />
                </SelectTrigger>
                <SelectContent className="z-[200]">
                  <SelectItem value="NONE">Chưa phân công huấn luyện viên</SelectItem>
                  {trainerOptions.map((t) => (
                    <SelectItem key={t.id} value={t.id}>
                      {t.fullName} {t.trainerCode ? `(${t.trainerCode})` : ''}
                      {t.pricePerSession > 0 ? ` — ${formatSalaryNumber(t.pricePerSession)} ₫/buổi` : ''}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          {!effectiveIsPt ? (
            <div className="flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0">
              <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939]">
                Tặng thêm tháng (Gói tháng)
              </label>
              <div className="h-[38px] min-[1680px]:h-[42px] px-3 min-[1680px]:px-3.5 py-1.5 min-[1680px]:py-2 rounded-[8px] flex items-center justify-between transition-colors border bg-slate-50 border-slate-200 focus-within:bg-white focus-within:border-[#064343] focus-within:ring-1 focus-within:ring-[#064343]">
                <input
                  type="number"
                  min="0"
                  value={editForm.bonusMonths || ''}
                  onChange={(e) => setEditForm((prev) => ({ ...prev, bonusMonths: Number(e.target.value) || 0 }))}
                  placeholder="0"
                  className="w-full bg-transparent text-[13px] min-[1680px]:text-[14px] text-[#202939] placeholder:text-[#697586] outline-none"
                />
                <div className="flex items-center gap-2 pl-2 select-none shrink-0">
                  <NumberStepper />
                  <div className="w-[1px] h-4 bg-[#CDD5DF]" />
                  <span className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#064343]">
                    tháng
                  </span>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0">
              <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939]">
                Tặng thêm buổi (Gói PT)
              </label>
              <div className="h-[38px] min-[1680px]:h-[42px] px-3 min-[1680px]:px-3.5 py-1.5 min-[1680px]:py-2 rounded-[8px] flex items-center justify-between transition-colors border bg-slate-50 border-slate-200 focus-within:bg-white focus-within:border-[#064343] focus-within:ring-1 focus-within:ring-[#064343]">
                <input
                  type="number"
                  min="0"
                  value={editForm.bonusSessions || ''}
                  onChange={(e) => setEditForm((prev) => ({ ...prev, bonusSessions: Number(e.target.value) || 0 }))}
                  placeholder="0"
                  className="w-full bg-transparent text-[13px] min-[1680px]:text-[14px] text-[#202939] placeholder:text-[#697586] outline-none"
                />
                <div className="flex items-center gap-2 pl-2 select-none shrink-0">
                  <NumberStepper />
                  <div className="w-[1px] h-4 bg-[#CDD5DF]" />
                  <span className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#064343]">
                    buổi
                  </span>
                </div>
              </div>
            </div>
          )}

          <div className="flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0">
            <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939]">
              Ngày hợp đồng
            </label>
            <DatePicker
              value={editForm.contractDate}
              onChange={(val) => setEditForm((prev) => ({ ...prev, contractDate: val }))}
              placeholder="Chọn ngày hợp đồng"
              className="h-[38px] min-[1680px]:h-[42px] text-[13px] min-[1680px]:text-[14px]"
            />
          </div>

          {!isPaid && (
            <>
              <div className="flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0">
                <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939]">
                  Chương trình khuyến mãi
                </label>

                <Popover open={promotionComboboxOpen} onOpenChange={setPromotionComboboxOpen}>
                  <PopoverTrigger asChild>
                    <button
                      type="button"
                      role="combobox"
                      aria-expanded={promotionComboboxOpen}
                      className={cn(
                        'flex h-[38px] min-[1680px]:h-[42px] w-full items-center justify-between rounded-[8px] border px-3 min-[1680px]:px-3.5 py-1.5 min-[1680px]:py-2 text-[13px] min-[1680px]:text-[14px] text-[#2F3D50] transition-colors outline-none cursor-pointer',
                        promotionComboboxOpen
                          ? 'border-[#064343] bg-white ring-1 ring-[#064343]'
                          : 'border-slate-200 bg-slate-50 hover:border-[#064343]'
                      )}
                    >
                      <span className={cn('truncate', !editForm.promotionName ? 'text-slate-400' : 'text-[#202939] font-medium')}>
                        {editForm.promotionName || 'Chọn chương trình khuyến mãi'}
                      </span>
                      <div className="flex items-center gap-1 shrink-0 ml-2">
                        {editForm.promotionName && (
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
                              setEditForm((prev) => ({ ...prev, promotionName: '' }));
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
                    className="w-[var(--radix-popover-trigger-width)] min-w-[300px] p-2 bg-white border border-[#E2E8F0] rounded-[10px] shadow-[0px_10px_30px_rgba(0,0,0,0.12)] z-[250]"
                  >
                    <div className="h-[34px] min-[1680px]:h-[38px] px-3 mb-2 bg-slate-50 border border-slate-200 rounded-[8px] flex items-center gap-2 focus-within:bg-white focus-within:border-[#064343] focus-within:ring-1 focus-within:ring-[#064343] transition-colors">
                      <Search className="w-4 h-4 text-[#697586] shrink-0" />
                      <input
                        type="text"
                        value={promotionSearch}
                        onChange={(e) => setPromotionSearch(e.target.value)}
                        placeholder="Tìm chương trình khuyến mãi..."
                        className="w-full bg-transparent text-[12.5px] min-[1680px]:text-[13.5px] text-[#202939] placeholder:text-[#697586] outline-none"
                        autoFocus
                      />
                    </div>

                    <div className="max-h-[200px] overflow-y-auto space-y-1">
                      {filteredPromotions.length === 0 ? (
                        <div className="py-4 text-center text-[12px] min-[1680px]:text-[13px] text-[#64748B]">
                          Không tìm thấy chương trình phù hợp.
                        </div>
                      ) : (
                        filteredPromotions.map((promo) => {
                          const isCurrent = promo === editForm.promotionName;
                          return (
                            <button
                              key={promo}
                              type="button"
                              onClick={() => {
                                setEditForm((prev) => ({ ...prev, promotionName: promo }));
                                setPromotionComboboxOpen(false);
                                setPromotionSearch('');
                              }}
                              className={cn(
                                'w-full px-3 py-2 rounded-[6px] text-left transition-colors cursor-pointer flex items-center justify-between gap-2',
                                isCurrent
                                  ? 'bg-[#E3EDED] text-[#064343]'
                                  : 'bg-white hover:bg-[#F0F5F5] text-[#202939]'
                              )}
                            >
                              <span className="text-[12.5px] min-[1680px]:text-[13.5px] font-medium truncate">{promo}</span>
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
                <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939]">
                  Số tiền giảm trực tiếp (VND)
                </label>
                <div className="h-[38px] min-[1680px]:h-[42px] px-3 min-[1680px]:px-3.5 py-2 rounded-[8px] flex items-center justify-between transition-colors border border-slate-200 bg-slate-50 focus-within:bg-white focus-within:border-[#064343] focus-within:ring-1 focus-within:ring-[#064343]">
                  <input
                    type="text"
                    value={editForm.discountAmount ? formatSalaryNumber(editForm.discountAmount) : ''}
                    onChange={(e) => {
                      const raw = e.target.value.replace(/\D/g, '');
                      setEditForm((prev) => ({ ...prev, discountAmount: raw ? Number(raw) : 0 }));
                    }}
                    placeholder="0"
                    className="w-full bg-transparent text-[13px] min-[1680px]:text-[14px] text-[#202939] placeholder:text-[#697586] outline-none"
                  />
                  <div className="flex items-center gap-2 pl-2 select-none shrink-0">
                    <div className="w-[1px] h-4 bg-[#CDD5DF]" />
                    <span className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#064343]">
                      VND
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0">
                <div className="flex items-center justify-between">
                  <label htmlFor="editApplyVat" className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939] cursor-pointer">
                    Xuất hóa đơn VAT
                  </label>
                  <Switch
                    id="editApplyVat"
                    checked={editForm.applyVat}
                    onCheckedChange={(checked) => setEditForm((prev) => ({ ...prev, applyVat: checked }))}
                  />
                </div>

                <Select
                  clearValue="0"
                  value={String(editForm.vatPercent)}
                  onValueChange={(val) => setEditForm((prev) => ({ ...prev, vatPercent: Number(val) }))}
                  disabled={!editForm.applyVat}
                >
                  <SelectTrigger className="h-[38px] min-[1680px]:h-[42px] w-full rounded-[8px] px-3 min-[1680px]:px-3.5 py-1.5 min-[1680px]:py-2 text-[13px] min-[1680px]:text-[14px] text-[#2F3D50] bg-slate-50 border-slate-200 focus:bg-white focus:border-[#064343] focus:ring-1 focus:ring-[#064343] disabled:opacity-50 disabled:cursor-not-allowed">
                    <SelectValue placeholder="Chọn mức thuế VAT" />
                  </SelectTrigger>
                  <SelectContent className="z-[200]">
                    <SelectItem value="0">0%</SelectItem>
                    <SelectItem value="5">5%</SelectItem>
                    <SelectItem value="10">10%</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </>
          )}
        </div>

        {previewPricing && (
          <div className="mt-5 mx-2 sm:mx-3 min-[1680px]:mx-5 rounded-[10px] border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 sm:p-4 space-y-2 text-[12.5px] min-[1680px]:text-[13px]">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[#64748B]">
                Giá gói niêm yết
                {previewPricing.isPtDynamic && selectedTrainerOption && selectedTrainerOption.pricePerSession > 0
                  ? ` (${selectedPackageOption?.totalSessions} buổi × ${formatSalaryNumber(selectedTrainerOption.pricePerSession)} ₫)`
                  : ''}
              </span>
              <span className="font-medium text-[#0F172A]">{formatSalaryNumber(previewPricing.basePrice)} ₫</span>
            </div>
            {previewPricing.discountTotal > 0 && (
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#64748B]">Giảm giá</span>
                <span className="font-medium text-[#EE464C]">-{formatSalaryNumber(previewPricing.discountTotal)} ₫</span>
              </div>
            )}
            {previewPricing.vatRate > 0 && (
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#64748B]">Thuế VAT ({previewPricing.vatRate}%)</span>
                <span className="font-medium text-[#0F172A]">+{formatSalaryNumber(previewPricing.vatAmount)} ₫</span>
              </div>
            )}
            <div className="pt-2 border-t border-[#E2E8F0] flex items-center justify-between gap-2">
              <span className="font-semibold text-[#011010]">Tổng thanh toán dự kiến</span>
              <span className="text-[14px] min-[1680px]:text-[15px] font-bold text-[#064343]">
                {formatSalaryNumber(previewPricing.finalTotal)} ₫
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
