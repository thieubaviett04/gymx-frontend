'use client';

import React from 'react';
import type { MemberPackageStatus } from '@/types/package';
import { MEMBER_PACKAGE_STATUS_LABELS } from '@/types/member';
import type { PaymentMethod } from '@/types/payment';

export type MemberPackageActionType =
  | 'renew'
  | 'freeze'
  | 'reinstate'
  | 'activate'
  | 'transfer'
  | 'edit'
  | 'pay'
  | 'print'
  | 'cancel';

export const DETAIL_TABS = [
  { id: 'general', label: 'Thông tin chung' },
  { id: 'contract_benefits', label: 'Hợp đồng & Quyền lợi' },
  { id: 'payment', label: 'Hóa đơn & Thanh toán' },
  { id: 'renewal', label: 'Lịch sử gia hạn' },
  { id: 'freeze', label: 'Lịch sử bảo lưu' },
  { id: 'transfer', label: 'Sang nhượng' },
] as const;

export type DetailTabKey = (typeof DETAIL_TABS)[number]['id'];

export interface PackageEditFormState {
  newPackageId: string;
  startDate: string;
  trainerId: string;
  salesEmployeeId: string;
  contractDate: string;
  bonusMonths: number;
  bonusDays: number;
  bonusSessions: number;
  discountAmount: number;
  discountPercent: number;
  couponCode: string;
  promotionName: string;
  applyVat: boolean;
  vatPercent: number;
  paymentMethod: PaymentMethod;
  note: string;
  terms: string;
}

export const INITIAL_EDIT_FORM_STATE: PackageEditFormState = {
  newPackageId: '',
  startDate: '',
  trainerId: '',
  salesEmployeeId: '',
  contractDate: '',
  bonusMonths: 0,
  bonusDays: 0,
  bonusSessions: 0,
  discountAmount: 0,
  discountPercent: 0,
  couponCode: '',
  promotionName: '',
  applyVat: false,
  vatPercent: 10,
  paymentMethod: 'VIETQR',
  note: '',
  terms: '',
};

export function getTodayLocalStr() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function parseUtcYmd(value?: string | null): number | null {
  if (!value) return null;
  const parts = value.slice(0, 10).split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) return null;
  return Date.UTC(parts[0], parts[1] - 1, parts[2]);
}

export function isFutureStartDate(startDate?: string | null) {
  if (!startDate) return false;
  const target = new Date(startDate);
  target.setHours(0, 0, 0, 0);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return target.getTime() > today.getTime();
}

export function getPackageStatusBadgeConfig(
  status: MemberPackageStatus | string,
  daysRemaining?: number | null,
  startDate?: string | null
) {
  const norm = (status || '').toUpperCase() as MemberPackageStatus;
  if (
    norm === 'PENDING' ||
    (norm === 'ACTIVE' && isFutureStartDate(startDate))
  ) {
    return {
      label: 'Chưa kích hoạt',
      variant: 'upcoming' as const,
    };
  }
  switch (norm) {
    case 'ACTIVE':
      if (daysRemaining !== undefined && daysRemaining !== null && daysRemaining <= 7 && daysRemaining > 0) {
        return {
          label: `Sắp hết hạn (${daysRemaining} ngày)`,
          variant: 'inactive' as const,
        };
      }
      return {
        label: MEMBER_PACKAGE_STATUS_LABELS.ACTIVE || 'Đang hiệu lực',
        variant: 'active' as const,
      };
    case 'PENDING_SIGNATURE':
      return {
        label: MEMBER_PACKAGE_STATUS_LABELS.PENDING_SIGNATURE || 'Chờ ký',
        variant: 'planning' as const,
      };
    case 'PENDING_PAYMENT':
      return {
        label: MEMBER_PACKAGE_STATUS_LABELS.PENDING_PAYMENT || 'Chờ thanh toán',
        variant: 'inactive' as const,
      };
    case 'SUSPENDED':
      return {
        label: MEMBER_PACKAGE_STATUS_LABELS.SUSPENDED || 'Đang bảo lưu',
        variant: 'processing' as const,
      };
    case 'EXPIRED':
      return {
        label: MEMBER_PACKAGE_STATUS_LABELS.EXPIRED || 'Đã hết hạn',
        variant: 'muted' as const,
      };
    case 'CANCELLED':
      return {
        label: MEMBER_PACKAGE_STATUS_LABELS.CANCELLED || 'Đã hủy',
        variant: 'destructive' as const,
      };
    case 'LOCKED':
      return {
        label: MEMBER_PACKAGE_STATUS_LABELS.LOCKED || 'Đã khóa',
        variant: 'destructive' as const,
      };
    case 'TRANSFERRED_OUT':
      return {
        label: MEMBER_PACKAGE_STATUS_LABELS.TRANSFERRED_OUT || 'Đã chuyển nhượng',
        variant: 'planning' as const,
      };
    default:
      return {
        label: status,
        variant: 'secondary' as const,
      };
  }
}

export function TabEmptyState({
  title,
  subtitle,
}: {
  title: string;
  subtitle?: string;
}) {
  return (
    <div className="w-full flex flex-col items-center justify-center py-12 sm:py-16">
      <img
        src="/images/empty-rating.svg"
        alt={title}
        className="w-[104px] h-[121px] object-contain mb-4"
      />
      <p className="text-[14px] min-[1680px]:text-[15px] text-[#202939] font-medium text-center">
        {title}
      </p>
      {subtitle && (
        <p className="text-[12px] min-[1680px]:text-[13px] text-[#64748B] text-center mt-1">
          {subtitle}
        </p>
      )}
    </div>
  );
}
