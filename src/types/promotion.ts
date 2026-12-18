export type PromotionDiscountType = 'PERCENT' | 'FIXED';

export interface PromotionDto {
  id: string;
  name: string;
  discountType: PromotionDiscountType;
  discountValue: number;
  isActive: boolean;
  createdDate: string;
}

export interface CreatePromotionRequest {
  name: string;
  discountType: PromotionDiscountType;
  discountValue: number;
}

export function calculatePromotionDiscount(
  promotion: Pick<PromotionDto, 'discountType' | 'discountValue'> | null | undefined,
  baseAmount: number
): number {
  if (!promotion || baseAmount <= 0) return 0;
  const val = Math.max(0, Number(promotion.discountValue) || 0);
  if (promotion.discountType === 'PERCENT') {
    const clampedPct = Math.min(100, val);
    return Math.min(baseAmount, Math.round((baseAmount * clampedPct) / 100));
  }
  return Math.min(baseAmount, Math.round(val));
}

export function formatPromotionBadge(
  promotion: Pick<PromotionDto, 'discountType' | 'discountValue'>
): string {
  if (promotion.discountType === 'PERCENT') {
    return `Giảm ${promotion.discountValue}%`;
  }
  return `Giảm ${Number(promotion.discountValue || 0).toLocaleString('vi-VN')} ₫`;
}
