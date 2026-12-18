'use client';

import React, { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { X } from 'lucide-react';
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
import { employeeService, packageService, trainerService } from '@/lib/api';
import { formatSalaryNumber } from '@/lib/utils';
import { isPtPackage, type PackageSummary } from '@/types/package';
import { calculatePromotionDiscount, type PromotionDto } from '@/types/promotion';
import { PromotionPickerField } from '../shared/PromotionPickerField';
import type { PackageEditFormState } from './packageDetailHelpers';

interface PackageEditFormProps {
  editForm: PackageEditFormState;
  setEditForm: React.Dispatch<React.SetStateAction<PackageEditFormState>>;
  packageType?: string | null;
  currentPackagePrice?: number;
  isPaid: boolean;
  canChangePackage?: boolean;
}

export function PackageEditForm({
  editForm,
  setEditForm,
  packageType,
  currentPackagePrice = 0,
  isPaid,
  canChangePackage = false,
}: PackageEditFormProps) {
  const [selectedPromotion, setSelectedPromotion] = useState<PromotionDto | null>(null);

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
              <PromotionPickerField
                selectedPromotion={selectedPromotion}
                fallbackName={editForm.promotionName}
                popoverZIndexClass="z-[250]"
                onSelect={(promo) => {
                  setSelectedPromotion(promo);
                  const refPrice = previewPricing?.basePrice ?? currentPackagePrice;
                  if (promo) {
                    const computed = calculatePromotionDiscount(promo, refPrice);
                    setEditForm((prev) => ({
                      ...prev,
                      promotionName: promo.name,
                      discountPercent: 0,
                      discountAmount: computed,
                    }));
                  } else {
                    setEditForm((prev) => ({
                      ...prev,
                      promotionName: '',
                      discountPercent: 0,
                      discountAmount: 0,
                    }));
                  }
                }}
              />

              <div className="flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939]">
                    Tiền được giảm
                  </label>
                  {selectedPromotion && (
                    <span className="text-[11px] min-[1680px]:text-[11.5px] text-[#064343] font-medium shrink-0">
                      {selectedPromotion.discountType === 'PERCENT'
                        ? `${selectedPromotion.discountValue}%`
                        : 'Theo CTKM'}
                    </span>
                  )}
                </div>
                <div className="h-[38px] min-[1680px]:h-[42px] px-3 min-[1680px]:px-3.5 py-2 rounded-[8px] flex items-center justify-between transition-colors border border-slate-200 bg-slate-50 focus-within:bg-white focus-within:border-[#064343] focus-within:ring-1 focus-within:ring-[#064343]">
                  <input
                    type="text"
                    readOnly={Boolean(selectedPromotion)}
                    value={editForm.discountAmount ? formatSalaryNumber(editForm.discountAmount) : ''}
                    onChange={(e) => {
                      if (selectedPromotion) return;
                      const raw = e.target.value.replace(/\D/g, '');
                      setEditForm((prev) => ({ ...prev, discountAmount: raw ? Number(raw) : 0 }));
                    }}
                    placeholder="0"
                    className={`w-full bg-transparent text-[13px] min-[1680px]:text-[14px] text-[#202939] placeholder:text-[#697586] outline-none ${
                      selectedPromotion ? 'cursor-default text-[#064343] font-medium' : ''
                    }`}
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

          <div className="flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0">
            <label htmlFor="editContractNote" className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939]">
              Ghi chú
            </label>
            <div className="h-[38px] min-[1680px]:h-[42px] px-3 min-[1680px]:px-3.5 bg-slate-50 border border-slate-200 rounded-[8px] flex items-center gap-1.5 transition-colors focus-within:bg-white focus-within:border-[#064343] focus-within:ring-1 focus-within:ring-[#064343]">
              <input
                id="editContractNote"
                type="text"
                maxLength={500}
                value={editForm.note}
                onChange={(e) => setEditForm((prev) => ({ ...prev, note: e.target.value }))}
                placeholder="Nhập ghi chú hợp đồng..."
                className="w-full min-w-0 bg-transparent text-[13px] min-[1680px]:text-[14px] text-[#202939] placeholder:text-slate-400 outline-none"
              />
              {editForm.note && (
                <button
                  type="button"
                  onClick={() => setEditForm((prev) => ({ ...prev, note: '' }))}
                  className="w-5 h-5 rounded-[6px] inline-flex items-center justify-center text-[#94A3B8] hover:bg-[#FEE2E2]/80 hover:text-[#EE0033] transition-colors cursor-pointer shrink-0"
                  title="Xóa ghi chú"
                >
                  <X className="w-3.5 h-3.5 stroke-[2.2]" />
                </button>
              )}
            </div>
          </div>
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
