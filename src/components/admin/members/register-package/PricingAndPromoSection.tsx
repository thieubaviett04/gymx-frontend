'use client';

import React from 'react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Switch,
} from '@/components/ui';
import { formatSalaryNumber } from '@/lib/utils';
import type { PackageSummary } from '@/types/package';
import type { PromotionDto } from '@/types/promotion';
import { PromotionPickerField } from '@/components/admin/member-packages/shared/PromotionPickerField';
import { FormReadOnlyField } from './MemberAndPackageSection';
import { VAT_OPTIONS, type TrainerOption } from './useRegisterMemberPackage';

interface PricingAndPromoSectionProps {
  selectedPackage: PackageSummary | null;
  hasPtDynamicPricing: boolean;
  selectedTrainer: TrainerOption | null;
  basePrice: number;
  preVatAmount: number;
  vatAmount: number;
  finalTotalAmount: number;
  selectedPromotion: PromotionDto | null;
  onSelectPromotion: (promo: PromotionDto | null) => void;
  discountAmount: number | '';
  effectiveDiscountAmount: number;
  setDiscountAmount: (val: number | '') => void;
  applyVat: boolean;
  setApplyVat: (checked: boolean) => void;
  vatPercent: number;
  setVatPercent: (val: number) => void;
}

export function PricingAndPromoSection({
  selectedPackage,
  hasPtDynamicPricing,
  selectedTrainer,
  basePrice,
  preVatAmount,
  vatAmount,
  finalTotalAmount,
  selectedPromotion,
  onSelectPromotion,
  discountAmount,
  effectiveDiscountAmount,
  setDiscountAmount,
  applyVat,
  setApplyVat,
  vatPercent,
  setVatPercent,
}: PricingAndPromoSectionProps) {
  const isPromoLocked = Boolean(selectedPromotion);

  return (
    <section className="space-y-3 min-[1680px]:space-y-4">
      <div className="border-b border-[#F1F5F9] pb-2 min-[1680px]:pb-2.5 flex items-center justify-between gap-2 mr-1 sm:mr-3 min-[1680px]:mr-5">
        <h3 className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#011010] tracking-[-0.0074em] uppercase">
          GIÁ &amp; THANH TOÁN
        </h3>
        <div className="flex items-center gap-2.5 select-none">
          <label
            htmlFor="headerApplyVat"
            className="text-[12px] min-[1680px]:text-[12.5px] font-medium text-[#202939] cursor-pointer"
          >
            Xuất hóa đơn VAT
          </label>
          <Switch
            id="headerApplyVat"
            checked={applyVat}
            onCheckedChange={(checked) => setApplyVat(checked)}
          />
        </div>
      </div>

      <div className="px-1 sm:px-3 min-[1680px]:px-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-4 min-[1680px]:gap-x-8 gap-y-3 min-[1680px]:gap-y-5">
        <FormReadOnlyField
          label="Giá gói tập"
          labelRight={
            hasPtDynamicPricing && selectedTrainer ? (
              selectedTrainer.pricePerSession > 0 ? (
                <span className="text-[11px] min-[1680px]:text-[11.5px] text-[#064343] font-medium truncate">
                  {selectedPackage!.totalSessions} buổi × {formatSalaryNumber(selectedTrainer.pricePerSession)} đ/buổi
                </span>
              ) : (
                <span className="text-[11px] min-[1680px]:text-[11.5px] text-amber-600 font-medium truncate">
                  Chưa cài giá/buổi
                </span>
              )
            ) : undefined
          }
          value={
            hasPtDynamicPricing && !selectedTrainer
              ? ''
              : selectedPackage
                ? formatSalaryNumber(basePrice)
                : ''
          }
          placeholder={hasPtDynamicPricing && !selectedTrainer ? 'Chọn huấn luyện viên để tính giá' : 'Chưa chọn'}
          suffix={hasPtDynamicPricing && !selectedTrainer ? undefined : 'VND'}
          highlight={Boolean(selectedPackage) && !(hasPtDynamicPricing && !selectedTrainer)}
        />

        <PromotionPickerField
          selectedPromotion={selectedPromotion}
          onSelect={onSelectPromotion}
        />

        {isPromoLocked ? (
          <FormReadOnlyField
            label="Tiền được giảm"
            labelRight={
              selectedPromotion ? (
                <span className="text-[11px] min-[1680px]:text-[11.5px] text-[#064343] font-medium shrink-0">
                  {selectedPromotion.discountType === 'PERCENT'
                    ? `${selectedPromotion.discountValue}%`
                    : 'Theo CTKM'}
                </span>
              ) : undefined
            }
            value={formatSalaryNumber(effectiveDiscountAmount)}
            suffix="VND"
            highlight={effectiveDiscountAmount > 0}
          />
        ) : (
          <div className="flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0">
            <label htmlFor="registerDiscountAmount" className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939]">
              Tiền được giảm
            </label>
            <div className="h-[38px] min-[1680px]:h-[42px] px-3 min-[1680px]:px-3.5 bg-slate-50 border border-slate-200 rounded-[8px] flex items-center justify-between transition-colors focus-within:bg-white focus-within:border-[#064343] focus-within:ring-1 focus-within:ring-[#064343]">
              <input
                id="registerDiscountAmount"
                type="text"
                inputMode="numeric"
                value={discountAmount === '' ? '' : formatSalaryNumber(Number(discountAmount))}
                onChange={(e) => {
                  const raw = e.target.value.replace(/\D/g, '');
                  setDiscountAmount(raw === '' ? '' : Number(raw));
                }}
                placeholder="0"
                className="w-full bg-transparent text-[13px] min-[1680px]:text-[14px] text-[#202939] placeholder:text-slate-400 outline-none font-normal"
              />
              <div className="flex items-center gap-2 pl-2 select-none shrink-0">
                <div className="w-[1px] h-4 bg-[#CDD5DF]" />
                <span className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#064343]">VND</span>
              </div>
            </div>
          </div>
        )}

        {applyVat && (
          <>
            <div className="flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0 lg:col-start-1">
              <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939]">
                Mức thuế VAT
              </label>
              <Select
                clearValue="0"
                value={String(vatPercent)}
                onValueChange={(val) => setVatPercent(Number(val))}
              >
                <SelectTrigger className="h-[38px] min-[1680px]:h-[42px] text-[13px] min-[1680px]:text-[14px] bg-slate-50 border-slate-200 rounded-[8px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {VAT_OPTIONS.map((opt) => (
                    <SelectItem key={opt.value} value={String(opt.value)}>
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <FormReadOnlyField
              label="Giá trước VAT"
              value={selectedPackage ? formatSalaryNumber(preVatAmount) : ''}
              placeholder="Chưa chọn"
              suffix="VND"
            />

            <FormReadOnlyField
              label="Tiền VAT"
              value={selectedPackage ? formatSalaryNumber(vatAmount) : ''}
              placeholder="Chưa chọn"
              suffix="VND"
            />
          </>
        )}

        <FormReadOnlyField
          label="Tổng thanh toán"
          value={selectedPackage ? formatSalaryNumber(finalTotalAmount) : ''}
          placeholder="Chưa chọn"
          suffix="VND"
          highlight={Boolean(selectedPackage)}
        />
      </div>
    </section>
  );
}
