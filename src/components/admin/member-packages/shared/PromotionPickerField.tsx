'use client';

import React, { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, ChevronDown, Loader2, X } from 'lucide-react';
import {
  Dialog,
  Popover,
  PopoverContent,
  PopoverSearchInput,
  PopoverTrigger,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  TrashBinIcon,
} from '@/components/ui';
import { PopPlusIcon } from '@/components/ui/icons';
import { promotionService } from '@/lib/api';
import { useRoleBasePath } from '@/lib/hooks';
import { formatSalaryNumber, cn } from '@/lib/utils';
import { getErrorMessage } from '@/lib/utils/error-helper';
import {
  formatPromotionBadge,
  type PromotionDiscountType,
  type PromotionDto,
} from '@/types/promotion';

export const PROMOTIONS_QUERY_KEY = ['admin-promotions'] as const;

interface PromotionPickerFieldProps {
  selectedPromotion: PromotionDto | null;
  fallbackName?: string;
  onSelect: (promotion: PromotionDto | null) => void;
  label?: string;
  placeholder?: string;
  allowCreate?: boolean;
  popoverZIndexClass?: string;
}

export function PromotionPickerField({
  selectedPromotion,
  fallbackName,
  onSelect,
  label = 'Chương trình khuyến mãi',
  placeholder = 'Chọn chương trình khuyến mãi',
  allowCreate = true,
  popoverZIndexClass = 'z-50',
}: PromotionPickerFieldProps) {
  const queryClient = useQueryClient();
  const { isAdmin } = useRoleBasePath();

  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const listboxId = React.useId();

  const [createOpen, setCreateOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newType, setNewType] = useState<PromotionDiscountType>('PERCENT');
  const [newValueText, setNewValueText] = useState('');
  const [fieldErrors, setFieldErrors] = useState<{ name?: string; value?: string }>({});
  const [createError, setCreateError] = useState<string | null>(null);

  const { data: promotions = [], isLoading } = useQuery<PromotionDto[]>({
    queryKey: PROMOTIONS_QUERY_KEY,
    queryFn: async () => {
      const res = await promotionService.list();
      return res?.data ?? [];
    },
    staleTime: 60_000,
  });

  const filteredPromotions = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return promotions;
    return promotions.filter(
      (item) =>
        item.name.toLowerCase().includes(q) ||
        formatPromotionBadge(item).toLowerCase().includes(q)
    );
  }, [promotions, search]);

  const createMutation = useMutation({
    mutationFn: () => {
      const numericVal = Number(newValueText.replace(/[^\d.]/g, '')) || 0;
      return promotionService.create({
        name: newName.trim(),
        discountType: newType,
        discountValue: numericVal,
      });
    },
    onSuccess: (res) => {
      const created = res?.data;
      void queryClient.invalidateQueries({ queryKey: PROMOTIONS_QUERY_KEY });
      if (created) {
        onSelect(created);
      }
      setCreateOpen(false);
      setNewName('');
      setNewType('PERCENT');
      setNewValueText('');
      setFieldErrors({});
      setCreateError(null);
    },
    onError: (err) => {
      setCreateError(getErrorMessage(err) || 'Không thể tạo chương trình khuyến mãi.');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => promotionService.delete(id),
    onSuccess: (_, deletedId) => {
      void queryClient.invalidateQueries({ queryKey: PROMOTIONS_QUERY_KEY });
      if (selectedPromotion?.id === deletedId) {
        onSelect(null);
      }
    },
  });

  const handleOpenCreate = () => {
    setOpen(false);
    setFieldErrors({});
    setCreateError(null);
    setCreateOpen(true);
  };

  const handleCloseCreate = () => {
    if (createMutation.isPending) return;
    setCreateOpen(false);
    setNewName('');
    setNewType('PERCENT');
    setNewValueText('');
    setFieldErrors({});
    setCreateError(null);
  };

  const handleSubmitCreate = () => {
    setCreateError(null);
    const trimmed = newName.trim();
    const numericVal = Number(newValueText.replace(/[^\d.]/g, '')) || 0;
    const errors: { name?: string; value?: string } = {};

    if (!trimmed) {
      errors.name = 'Vui lòng nhập tên chương trình khuyến mãi.';
    }
    if (!newValueText.trim() || numericVal <= 0) {
      errors.value = 'Vui lòng nhập mức giảm lớn hơn 0.';
    } else if (newType === 'PERCENT' && numericVal > 100) {
      errors.value = 'Mức giảm theo phần trăm không được vượt quá 100%.';
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setFieldErrors({});
    createMutation.mutate();
  };

  const displayLabel = selectedPromotion ? selectedPromotion.name : (fallbackName || '');

  return (
    <>
      <div className="flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0">
        <div className="flex items-center justify-between gap-2">
          <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939] truncate">
            {label}
          </label>
          {allowCreate && (
            <button
              type="button"
              onClick={handleOpenCreate}
              className="text-[11.5px] min-[1680px]:text-[12px] font-medium text-[#064343] hover:underline flex items-center gap-1 cursor-pointer shrink-0"
              title="Thêm chương trình khuyến mãi mới"
            >
              <PopPlusIcon size={13} className="w-3.5 h-3.5 shrink-0" />
              <span>Thêm mới</span>
            </button>
          )}
        </div>

        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger asChild>
            <button
              type="button"
              role="combobox"
              aria-expanded={open}
              aria-controls={listboxId}
              className={cn(
                'flex h-[38px] min-[1680px]:h-[42px] w-full items-center justify-between rounded-[8px] border px-3 min-[1680px]:px-3.5 py-2 text-[13px] min-[1680px]:text-[14px] text-[#2F3D50] transition-colors outline-none cursor-pointer',
                open
                  ? 'border-[#064343] bg-white ring-1 ring-[#064343]'
                  : 'border-slate-200 bg-slate-50 hover:border-[#064343]'
              )}
            >
              <span
                className={cn(
                  'truncate text-left',
                  !displayLabel ? 'text-slate-400' : 'text-[#202939] font-normal'
                )}
                title={displayLabel || undefined}
              >
                {displayLabel || placeholder}
              </span>
              <div className="flex items-center gap-1 shrink-0 ml-2">
                {Boolean(selectedPromotion || fallbackName) && (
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
                      onSelect(null);
                    }}
                    className="w-5 h-5 rounded-[6px] inline-flex items-center justify-center text-[#94A3B8] hover:bg-[#FEE2E2]/80 hover:text-[#EE0033] transition-colors cursor-pointer"
                    title="Bỏ chọn chương trình khuyến mãi"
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
            className={cn(
              'w-[var(--radix-popover-trigger-width)] min-w-[300px] p-2 gap-1.5 bg-white border border-[#E2E8F0] rounded-[10px] shadow-[0px_10px_30px_rgba(0,0,0,0.12)]',
              popoverZIndexClass
            )}
          >
            <PopoverSearchInput
              value={search}
              onValueChange={setSearch}
              placeholder="Tìm chương trình khuyến mãi..."
            />

            <div
              id={listboxId}
              role="listbox"
              className="max-h-[220px] overflow-y-auto space-y-1 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
            >
              {isLoading ? (
                <div className="py-6 flex items-center justify-center gap-2 text-[12px] text-[#64748B]">
                  <Loader2 className="w-4 h-4 animate-spin text-[#064343]" />
                  <span>Đang tải khuyến mãi...</span>
                </div>
              ) : filteredPromotions.length === 0 ? (
                <div className="py-5 text-center text-[12px] min-[1680px]:text-[13px] text-[#64748B]">
                  Không có chương trình khuyến mãi phù hợp.
                </div>
              ) : (
                filteredPromotions.map((promo) => {
                  const isCurrent = selectedPromotion?.id === promo.id;
                  return (
                    <div
                      key={promo.id}
                      onClick={() => {
                        onSelect(promo);
                        setOpen(false);
                        setSearch('');
                      }}
                      className={cn(
                        'w-full px-3 py-2 rounded-[6px] text-left transition-colors cursor-pointer flex items-center justify-between gap-2 group',
                        isCurrent
                          ? 'bg-[#E3EDED] text-[#064343]'
                          : 'bg-white hover:bg-[#F0F5F5] text-[#202939]'
                      )}
                    >
                      <div className="min-w-0 flex-1">
                        <p className="text-[12.5px] min-[1680px]:text-[13.5px] font-medium truncate">
                          {promo.name}
                        </p>
                        <p className="text-[11.5px] text-[#064343] truncate">
                          {formatPromotionBadge(promo)}
                        </p>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        {isCurrent && <Check className="w-4 h-4 text-[#064343]" />}
                        {isAdmin && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              deleteMutation.mutate(promo.id);
                            }}
                            disabled={deleteMutation.isPending}
                            className="opacity-0 group-hover:opacity-100 w-6 h-6 rounded-[6px] inline-flex items-center justify-center hover:bg-[#EE464C]/10 transition-all cursor-pointer"
                            title="Xóa chương trình khuyến mãi"
                          >
                            <TrashBinIcon className="w-4 h-4" color="#EE464C" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </PopoverContent>
        </Popover>
      </div>

      {createOpen && (
        <Dialog
          isOpen={createOpen}
          onClose={handleCloseCreate}
          size="md"
          showCloseButton={false}
          className="max-w-[440px] w-full p-0 overflow-hidden shadow-[0px_8px_30px_rgba(0,0,0,0.12)] border border-[#E2E8F0] rounded-[12px] bg-white"
        >
          <div className="flex items-start justify-between gap-4 px-5 py-4 border-b border-[#F1F5F9]">
            <div className="min-w-0">
              <h3 className="text-[16px] min-[1680px]:text-[18px] font-bold text-[#011010] leading-tight">
                Thêm chương trình khuyến mãi
              </h3>
              <p className="text-[12.5px] text-[#64748B] mt-1">
                Áp dụng chung cho tạo mới và gia hạn hợp đồng.
              </p>
            </div>
            <button
              type="button"
              onClick={handleCloseCreate}
              disabled={createMutation.isPending}
              className="p-1.5 -mr-1 rounded-lg text-[#94A3B8] hover:text-[#0A0A0A] hover:bg-[#F1F5F9] transition-colors cursor-pointer shrink-0"
              aria-label="Đóng"
            >
              <X className="w-5 h-5 text-[#64748B]" />
            </button>
          </div>

          <div className="p-5 space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="newPromoName" className="text-[12.5px] font-medium text-[#202939] block">
                Tên chương trình khuyến mãi <span className="text-[#EE0033]">*</span>
              </label>
              <input
                id="newPromoName"
                type="text"
                maxLength={150}
                value={newName}
                onChange={(e) => {
                  setNewName(e.target.value);
                  if (fieldErrors.name) setFieldErrors((prev) => ({ ...prev, name: undefined }));
                  if (createError) setCreateError(null);
                }}
                placeholder="VD: Ưu đãi khách hàng thân thiết"
                autoFocus
                className={cn(
                  'h-[40px] w-full px-3.5 border rounded-[8px] text-[13px] text-[#202939] placeholder:text-slate-400 outline-none transition-colors',
                  fieldErrors.name
                    ? 'border-[#EE464C] bg-[#FFF5F5] focus:border-[#EE464C] focus:ring-1 focus:ring-[#EE464C]'
                    : 'bg-slate-50 border-slate-200 focus:bg-white focus:border-[#064343] focus:ring-1 focus:ring-[#064343]'
                )}
              />
              {fieldErrors.name && (
                <p className="text-[11.5px] text-[#EE464C] leading-snug">{fieldErrors.name}</p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-[12.5px] font-medium text-[#202939] block">
                  Hình thức giảm <span className="text-[#EE0033]">*</span>
                </label>
                <Select
                  allowClear={false}
                  value={newType}
                  onValueChange={(val) => {
                    setNewType(val as PromotionDiscountType);
                    setNewValueText('');
                    if (fieldErrors.value) setFieldErrors((prev) => ({ ...prev, value: undefined }));
                    if (createError) setCreateError(null);
                  }}
                >
                  <SelectTrigger className="h-[40px] text-[13px] bg-slate-50 border-slate-200 rounded-[8px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="z-[250]">
                    <SelectItem value="PERCENT">Phần trăm (%)</SelectItem>
                    <SelectItem value="FIXED">Số tiền (VND)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="newPromoValue" className="text-[12.5px] font-medium text-[#202939] block">
                  Mức giảm <span className="text-[#EE0033]">*</span>
                </label>
                <div
                  className={cn(
                    'h-[40px] px-3 border rounded-[8px] flex items-center justify-between transition-colors',
                    fieldErrors.value
                      ? 'border-[#EE464C] bg-[#FFF5F5] focus-within:border-[#EE464C] focus-within:ring-1 focus-within:ring-[#EE464C]'
                      : 'bg-slate-50 border-slate-200 focus-within:bg-white focus-within:border-[#064343] focus-within:ring-1 focus-within:ring-[#064343]'
                  )}
                >
                  <input
                    id="newPromoValue"
                    type="text"
                    inputMode="numeric"
                    value={
                      newType === 'FIXED' && newValueText
                        ? formatSalaryNumber(Number(newValueText))
                        : newValueText
                    }
                    onChange={(e) => {
                      const raw = e.target.value.replace(/\D/g, '');
                      if (newType === 'PERCENT') {
                        const num = raw === '' ? '' : String(Math.min(100, Number(raw)));
                        setNewValueText(num);
                      } else {
                        setNewValueText(raw);
                      }
                      if (fieldErrors.value) setFieldErrors((prev) => ({ ...prev, value: undefined }));
                      if (createError) setCreateError(null);
                    }}
                    placeholder={newType === 'PERCENT' ? '10' : '200.000'}
                    className="w-full min-w-0 bg-transparent text-[13px] text-[#202939] placeholder:text-slate-400 outline-none"
                  />
                  <div className="flex items-center gap-2 pl-2 shrink-0 select-none">
                    <div className="w-[1px] h-4 bg-[#CDD5DF]" />
                    <span className="text-[12px] font-semibold text-[#064343]">
                      {newType === 'PERCENT' ? '%' : 'VND'}
                    </span>
                  </div>
                </div>
                {fieldErrors.value && (
                  <p className="text-[11.5px] text-[#EE464C] leading-snug">{fieldErrors.value}</p>
                )}
              </div>
            </div>

            {createError && (
              <p className="text-[12px] text-[#EE464C] leading-snug">{createError}</p>
            )}
          </div>

          <div className="py-3 px-5 bg-[#F8FAFC] border-t border-[#E2E8F0] flex items-center justify-end gap-2.5 rounded-b-[12px]">
            <button
              type="button"
              onClick={handleCloseCreate}
              disabled={createMutation.isPending}
              className="h-[36px] px-4 bg-white border border-[#E2E8F0] rounded-[8px] text-[13px] font-normal text-[#202939] hover:bg-slate-50 transition-colors cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="button"
              onClick={handleSubmitCreate}
              disabled={createMutation.isPending}
              className="h-[36px] px-4 bg-[#064343] hover:bg-[#053737] rounded-[8px] text-[13px] font-normal text-white transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer inline-flex items-center gap-1.5"
            >
              {createMutation.isPending && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>Tạo mới</span>
            </button>
          </div>
        </Dialog>
      )}
    </>
  );
}

export default PromotionPickerField;
