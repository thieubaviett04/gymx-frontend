'use client';

import React, { useMemo, useState } from 'react';
import { Check, ChevronDown, Plus, Search, X } from 'lucide-react';
import { Dialog, Popover, PopoverContent, PopoverTrigger, Switch } from '@/components/ui';
import { formatSalaryNumber, cn } from '@/lib/utils';
import type { PackageSummary } from '@/types/package';
import { FormReadOnlyField } from './MemberAndPackageSection';
import { VAT_OPTIONS, type TrainerOption } from './useRegisterMemberPackage';

interface PricingAndPromoSectionProps {
  selectedPackage: PackageSummary | null;
  hasPtDynamicPricing: boolean;
  selectedTrainer: TrainerOption | null;
  basePrice: number;
  finalTotalAmount: number;
  discountAmount: number | '';
  setDiscountAmount: (val: number | '') => void;
  promotionName: string;
  setPromotionName: (val: string) => void;
  promotionOptions: string[];
  setPromotionOptions: React.Dispatch<React.SetStateAction<string[]>>;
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
  finalTotalAmount,
  discountAmount,
  setDiscountAmount,
  promotionName,
  setPromotionName,
  promotionOptions,
  setPromotionOptions,
  applyVat,
  setApplyVat,
  vatPercent,
  setVatPercent,
}: PricingAndPromoSectionProps) {
  const [promotionComboboxOpen, setPromotionComboboxOpen] = useState(false);
  const [promotionSearch, setPromotionSearch] = useState('');
  const [showAddPromoDialog, setShowAddPromoDialog] = useState(false);
  const [newPromoInput, setNewPromoInput] = useState('');
  const [vatComboboxOpen, setVatComboboxOpen] = useState(false);

  const filteredPromotions = useMemo(() => {
    if (!promotionSearch.trim()) return promotionOptions;
    const q = promotionSearch.toLowerCase();
    return promotionOptions.filter((item) => item.toLowerCase().includes(q));
  }, [promotionOptions, promotionSearch]);

  const handleClosePromoDialog = () => {
    setShowAddPromoDialog(false);
    setNewPromoInput('');
  };

  const handleAddPromotion = () => {
    const trimmed = newPromoInput.trim();
    if (!trimmed) return;
    if (!promotionOptions.includes(trimmed)) {
      setPromotionOptions((prev) => [trimmed, ...prev]);
    }
    setPromotionName(trimmed);
    setNewPromoInput('');
    setShowAddPromoDialog(false);
  };

  return (
    <>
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

          <div className="flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0">
            <label htmlFor="registerDiscountAmount" className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939]">
              Giảm giá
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
                className="w-full bg-transparent text-[13px] min-[1680px]:text-[14px] text-[#202939] placeholder:text-slate-400 outline-none font-medium"
              />
              <div className="flex items-center gap-2 pl-2 select-none shrink-0">
                <div className="w-[1px] h-4 bg-[#CDD5DF]" />
                <span className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#064343]">VND</span>
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0">
            <div className="flex items-center justify-between">
              <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939]">
                Chương trình khuyến mãi
              </label>
              <button
                type="button"
                onClick={() => setShowAddPromoDialog(true)}
                className="text-[11.5px] min-[1680px]:text-[12px] font-medium text-[#064343] hover:underline flex items-center gap-1 cursor-pointer"
                title="Thêm khuyến mãi mới"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Thêm mới</span>
              </button>
            </div>

            <Popover open={promotionComboboxOpen} onOpenChange={setPromotionComboboxOpen}>
              <PopoverTrigger asChild>
                <button
                  type="button"
                  role="combobox"
                  aria-expanded={promotionComboboxOpen}
                  className={cn(
                    'flex h-[38px] min-[1680px]:h-[42px] w-full items-center justify-between rounded-[8px] border px-3 min-[1680px]:px-3.5 py-2 text-[13px] min-[1680px]:text-[14px] text-[#2F3D50] transition-colors outline-none cursor-pointer',
                    promotionComboboxOpen
                      ? 'border-[#064343] bg-white ring-1 ring-[#064343]'
                      : 'border-slate-200 bg-slate-50 hover:border-[#064343]'
                  )}
                >
                  <span className={cn('truncate', !promotionName ? 'text-slate-400' : 'text-[#202939] font-medium')}>
                    {promotionName || 'Chọn chương trình khuyến mãi'}
                  </span>
                  <div className="flex items-center gap-1 shrink-0 ml-2">
                    {promotionName && (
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
                          setPromotionName('');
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
                      const isCurrent = promo === promotionName;
                      return (
                        <button
                          key={promo}
                          type="button"
                          onClick={() => {
                            setPromotionName(promo);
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

                <div className="pt-2 mt-1 border-t border-[#F1F5F9]">
                  <button
                    type="button"
                    onClick={() => {
                      setPromotionComboboxOpen(false);
                      setShowAddPromoDialog(true);
                    }}
                    className="w-full h-[32px] min-[1680px]:h-[34px] px-3 rounded-[6px] text-[12px] min-[1680px]:text-[13px] font-medium text-[#064343] hover:bg-[#F0F5F5] flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Tạo thêm khuyến mãi mới</span>
                  </button>
                </div>
              </PopoverContent>
            </Popover>
          </div>

          <FormReadOnlyField
            label="Tổng tiền thanh toán"
            value={selectedPackage ? formatSalaryNumber(finalTotalAmount) : ''}
            placeholder="Chưa chọn"
            suffix="VND"
            highlight={Boolean(selectedPackage)}
          />

          {applyVat && (
            <div className="flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0 col-span-1">
              <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939]">
                Mức thuế VAT
              </label>
              <Popover open={vatComboboxOpen} onOpenChange={setVatComboboxOpen}>
                <PopoverTrigger asChild>
                  <button
                    type="button"
                    role="combobox"
                    aria-expanded={vatComboboxOpen}
                    className={cn(
                      'flex h-[38px] min-[1680px]:h-[42px] w-full items-center justify-between rounded-[8px] border px-3 min-[1680px]:px-3.5 py-2 text-[13px] min-[1680px]:text-[14px] text-[#2F3D50] transition-colors outline-none cursor-pointer',
                      vatComboboxOpen
                        ? 'border-[#064343] bg-white ring-1 ring-[#064343]'
                        : 'border-slate-200 bg-slate-50 hover:border-[#064343]'
                    )}
                  >
                    <span className="truncate text-[#202939] font-medium">{vatPercent}%</span>
                    <div className="flex items-center gap-1 shrink-0 ml-2">
                      {vatPercent !== 0 && (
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
                            setVatPercent(0);
                          }}
                          className="w-5 h-5 rounded-[6px] inline-flex items-center justify-center text-[#94A3B8] hover:bg-[#FEE2E2]/80 hover:text-[#EE0033] transition-colors cursor-pointer"
                          title="Đặt về 0%"
                        >
                          <X className="w-3.5 h-3.5 stroke-[2.2]" />
                        </span>
                      )}
                      <ChevronDown className="w-4 h-4 text-[#064343] stroke-[2.2] shrink-0" />
                    </div>
                  </button>
                </PopoverTrigger>

                <PopoverContent
                  align="start"
                  sideOffset={4}
                  collisionPadding={12}
                  className="w-[var(--radix-popover-trigger-width)] min-w-[180px] p-1.5 bg-white border border-[#E2E8F0] rounded-[10px] shadow-[0px_10px_30px_rgba(0,0,0,0.12)] z-50"
                >
                  <div className="space-y-1">
                    {VAT_OPTIONS.map((opt) => {
                      const isCurrent = vatPercent === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => {
                            setVatPercent(opt.value);
                            setVatComboboxOpen(false);
                          }}
                          className={cn(
                            'w-full px-3 py-2 rounded-[6px] text-left transition-colors cursor-pointer flex items-center justify-between text-[12.5px] min-[1680px]:text-[13.5px]',
                            isCurrent
                              ? 'bg-[#E3EDED] text-[#064343] font-semibold'
                              : 'bg-white hover:bg-[#F0F5F5] text-[#202939] font-normal'
                          )}
                        >
                          <span>{opt.label}</span>
                          {isCurrent && <Check className="w-4 h-4 text-[#064343]" />}
                        </button>
                      );
                    })}
                  </div>
                </PopoverContent>
              </Popover>
            </div>
          )}
        </div>
      </section>

      {showAddPromoDialog && (
        <Dialog
          isOpen={showAddPromoDialog}
          onClose={handleClosePromoDialog}
          size="sm"
          className="max-w-[420px] p-5 min-[1680px]:p-6 bg-white rounded-[12px] shadow-[0px_8px_24px_rgba(0,0,0,0.15)] border border-[#E5E5E5]"
        >
          <div className="space-y-3 min-[1680px]:space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-[#F1F5F9]">
              <h4 className="text-[15px] min-[1680px]:text-[16px] font-semibold text-[#0A0A0A]">
                Thêm chương trình khuyến mãi
              </h4>
              <button
                type="button"
                onClick={handleClosePromoDialog}
                className="p-1 rounded-md text-[#525252] hover:text-[#0A0A0A] hover:bg-[#F5F5F5] transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="newPromoNameInput" className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939]">
                Tên chương trình khuyến mãi <span className="text-[#EE0033]">*</span>
              </label>
              <div className="h-[38px] min-[1680px]:h-[42px] px-3 min-[1680px]:px-3.5 bg-slate-50 border border-slate-200 rounded-[8px] flex items-center focus-within:bg-white focus-within:border-[#064343] focus-within:ring-1 focus-within:ring-[#064343] transition-colors">
                <input
                  id="newPromoNameInput"
                  type="text"
                  value={newPromoInput}
                  onChange={(e) => setNewPromoInput(e.target.value)}
                  placeholder="Ví dụ: Giảm giá hè 15%..."
                  className="w-full bg-transparent text-[13px] min-[1680px]:text-[14px] text-[#202939] placeholder:text-slate-400 outline-none"
                  autoFocus
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={handleClosePromoDialog}
                className="h-[34px] min-[1680px]:h-[36px] px-3.5 min-[1680px]:px-4 bg-white border border-[#CDD5DF] text-[#525252] text-[12.5px] min-[1680px]:text-[13px] font-medium rounded-[8px] hover:bg-slate-50 transition-colors cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="button"
                onClick={handleAddPromotion}
                disabled={!newPromoInput.trim()}
                className="h-[34px] min-[1680px]:h-[36px] px-3.5 min-[1680px]:px-4 bg-[#064343] hover:bg-[#053737] text-white text-[12.5px] min-[1680px]:text-[13px] font-normal rounded-[8px] transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
              >
                Thêm &amp; chọn
              </button>
            </div>
          </div>
        </Dialog>
      )}
    </>
  );
}
