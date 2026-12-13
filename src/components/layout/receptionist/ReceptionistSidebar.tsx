'use client';

import React from 'react';
import { Link } from '@/i18n/routing';
import { X } from 'lucide-react';
import { useAuthStore } from '@/lib/store/authStore';
import {
  Sidebar,
  SidebarContent,
  SidebarHeader,
} from '@/components/ui';
import {
  ContractLoopIcon,
  ContractPauseIcon,
  ContractReloadIcon,
  KpiTargetIcon,
  PopBagShoppingIcon,
  PopBoxIcon,
  PopCalendarIcon,
  PopClipboardTextIcon,
  PopClockIcon,
  PopFaceIdIcon,
  PopFileCheckIcon,
  PopFileMinusIcon,
  PopHomeAltIcon,
  PopIdCardIcon,
  PopLayerIcon,
  PopTriangleExclamationIcon,
  PopUsersIcon,
  PopWalletIcon,
  VuesaxBuildingIcon,
  VuesaxDataIcon,
  VuesaxNoteIcon,
  VuesaxPeopleIcon,
} from '@/components/ui/icons';
import {
  SidebarGroupedNav,
  type NavGroup,
  type NavItem,
} from '../shared/SidebarGroupedNav';

interface ReceptionistSidebarProps {
  isOpen?: boolean;
  isCollapsed?: boolean;
  onClose?: () => void;
  activePath?: string;
}

export const RECEPTIONIST_HOME_ITEM: NavItem = {
  label: 'Tổng quan',
  href: '/receptionist',
  icon: PopHomeAltIcon,
  exactMatch: true,
};

export const RECEPTIONIST_NAV_GROUPS: NavGroup[] = [
  {
    id: 'operations',
    label: 'Vận hành',
    icon: VuesaxBuildingIcon,
    items: [
      {
        label: 'Bán vé lẻ',
        href: '/receptionist/pos',
        icon: PopBagShoppingIcon,
      },
      {
        label: 'Chấm FaceID',
        href: '/receptionist/face-enrollment',
        icon: PopFaceIdIcon,
      },
    ],
  },
  {
    id: 'members-contracts',
    label: 'Hội viên & HĐ',
    icon: VuesaxPeopleIcon,
    items: [
      {
        label: 'Lịch hẹn tư vấn',
        href: '/receptionist/consultations',
        icon: PopClipboardTextIcon,
      },
      {
        label: 'Hội viên',
        href: '/receptionist/members',
        icon: PopUsersIcon,
      },
      {
        label: 'Hợp đồng',
        href: '/receptionist/contracts',
        icon: PopFileCheckIcon,
      },
      {
        label: 'Gia hạn gói',
        href: '/receptionist/renewals',
        icon: ContractReloadIcon,
      },
      {
        label: 'Bảo lưu gói',
        href: '/receptionist/freezes',
        icon: ContractPauseIcon,
      },
      {
        label: 'Sang nhượng',
        href: '/receptionist/transfers',
        icon: ContractLoopIcon,
      },
      {
        label: 'Hủy gói',
        href: '/receptionist/cancellations',
        icon: PopFileMinusIcon,
      },
      {
        label: 'Vi phạm hội viên',
        href: '/receptionist/member-violations',
        icon: PopTriangleExclamationIcon,
      },
    ],
  },
  {
    id: 'packages',
    label: 'Gói & Dịch vụ',
    icon: VuesaxDataIcon,
    items: [
      {
        label: 'Các gói tập',
        href: '/receptionist/packages',
        icon: PopBoxIcon,
      },
      {
        label: 'Danh mục gói',
        href: '/receptionist/package-categories',
        icon: PopLayerIcon,
      },
    ],
  },
  {
    id: 'personal',
    label: 'Cá nhân',
    icon: PopIdCardIcon,
    items: [
      {
        label: 'Lịch làm việc',
        href: '/receptionist/my-schedule',
        icon: PopCalendarIcon,
      },
      {
        label: 'Lịch sử công',
        href: '/receptionist/my-attendance',
        icon: PopClockIcon,
      },
      {
        label: 'Bảng lương',
        href: '/receptionist/my-payroll',
        icon: PopWalletIcon,
      },
      {
        label: 'KPI của tôi',
        href: '/receptionist/my-kpi',
        icon: KpiTargetIcon,
      },
      {
        label: 'Vi phạm',
        href: '/receptionist/my-violations',
        icon: PopTriangleExclamationIcon,
      },
      {
        label: 'Nội quy',
        href: '/receptionist/rules',
        icon: VuesaxNoteIcon,
      },
    ],
  },
];

export function ReceptionistSidebar({
  isOpen,
  isCollapsed = false,
  onClose,
  activePath,
}: ReceptionistSidebarProps) {
  const { user } = useAuthStore();
  const isReceptionistOnly =
    Boolean(user?.roles?.includes('RECEPTIONIST')) && !user?.roles?.includes('ADMIN');
  const isPersonalReceptionist = isReceptionistOnly && user?.hasEmployeeProfile === true;
  const isDeskReceptionist = isReceptionistOnly && user?.hasEmployeeProfile === false;

  const standaloneItems = isPersonalReceptionist ? [] : [RECEPTIONIST_HOME_ITEM];
  const visibleGroups = isPersonalReceptionist
    ? RECEPTIONIST_NAV_GROUPS.filter((g) => g.id === 'personal')
    : isDeskReceptionist
    ? RECEPTIONIST_NAV_GROUPS.filter((g) => g.id !== 'personal')
    : RECEPTIONIST_NAV_GROUPS;
  const defaultExpandedGroupIds = isPersonalReceptionist
    ? ['personal']
    : ['operations', 'members-contracts'];
  const logoHref = isPersonalReceptionist ? '/receptionist/my-schedule' : '/receptionist';

  const effectiveCollapsed = Boolean(isCollapsed && !isOpen);

  return (
    <>
      {isOpen && (
        <div
          onClick={onClose}
          className="fixed inset-0 bg-black/50 z-[35] lg:hidden backdrop-blur-xs transition-opacity"
        />
      )}

      <Sidebar
        className={`border-r border-[#E2E8F0] transition-all duration-300 ease-in-out lg:translate-x-0 ${
          effectiveCollapsed
            ? 'w-[248px] lg:w-[68px] min-[1680px]:w-[72px]'
            : 'w-[248px] lg:w-[236px] min-[1680px]:w-[260px]'
        } ${isOpen ? 'translate-x-0' : '-translate-x-full'}`}
      >
        <SidebarHeader
          className={`pt-2.5 md:pt-3 min-[1680px]:pt-3.5 pb-2.5 md:pb-3 min-[1680px]:pb-3.5 border-b border-[#F1F5F9] flex-row items-center justify-center relative ${
            effectiveCollapsed ? 'px-2' : 'px-4 min-[1680px]:px-6'
          }`}
        >
          <Link
            href={logoHref}
            title="GYMMAX"
            className="h-10 md:h-11 flex items-center justify-center gap-2 group"
          >
            {effectiveCollapsed ? (
              <span className="text-[18px] min-[1680px]:text-[20px] leading-none translate-y-[1px] font-black tracking-tight text-[#0F172A] select-none">
                G<span className="text-[#064343]">M</span>
              </span>
            ) : (
              <span className="text-[20px] min-[1680px]:text-2xl leading-none translate-y-[1px] font-black tracking-tight text-[#0F172A] select-none">
                GYM<span className="text-[#064343]">MAX</span>
              </span>
            )}
          </Link>

          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="lg:hidden absolute right-4 p-1.5 rounded-lg text-[#64748B] hover:bg-[#F1F5F9] transition-colors"
              aria-label="Đóng thanh điều hướng"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </SidebarHeader>

        <SidebarContent
          className={
            effectiveCollapsed
              ? 'p-2 pt-3 min-[1680px]:px-2.5 min-[1680px]:pt-4'
              : 'p-2.5 pt-3 min-[1680px]:p-4 min-[1680px]:pt-5'
          }
        >
          <SidebarGroupedNav
            standaloneItems={standaloneItems}
            groups={visibleGroups}
            activePath={activePath}
            onItemClick={onClose}
            defaultExpandedGroupIds={defaultExpandedGroupIds}
            variant="admin"
            collapsed={effectiveCollapsed}
          />
        </SidebarContent>
      </Sidebar>
    </>
  );
}

export default ReceptionistSidebar;
