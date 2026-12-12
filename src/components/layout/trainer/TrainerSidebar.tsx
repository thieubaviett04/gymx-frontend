'use client';

import React from 'react';
import { Link } from '@/i18n/routing';
import { X } from 'lucide-react';
import { Sidebar, SidebarContent, SidebarHeader } from '@/components/ui';
import {
  KpiTargetIcon,
  PopCalendarIcon,
  PopClockIcon,
  PopHomeAltIcon,
  PopIdCardIcon,
  PopMedalStarIcon,
  PopTriangleExclamationIcon,
  PopUsersIcon,
  PopWalletIcon,
  VuesaxNoteIcon,
  VuesaxPeopleIcon,
} from '@/components/ui/icons';
import {
  SidebarGroupedNav,
  type NavGroup,
  type NavItem,
} from '../shared/SidebarGroupedNav';

interface TrainerSidebarProps {
  isOpen?: boolean;
  isCollapsed?: boolean;
  onClose?: () => void;
  activePath?: string;
}

export const TRAINER_HOME_ITEM: NavItem = {
  label: 'Tổng quan',
  href: '/trainer',
  icon: PopHomeAltIcon,
  exactMatch: true,
};

export const TRAINER_NAV_GROUPS: NavGroup[] = [
  {
    id: 'training',
    label: 'Huấn luyện',
    icon: VuesaxPeopleIcon,
    items: [
      {
        label: 'Học viên PT',
        href: '/trainer/clients',
        icon: PopUsersIcon,
      },
      {
        label: 'Chứng chỉ',
        href: '/trainer/certificates',
        icon: PopMedalStarIcon,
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
        href: '/trainer/my-schedule',
        icon: PopCalendarIcon,
      },
      {
        label: 'Lịch sử công',
        href: '/trainer/my-attendance',
        icon: PopClockIcon,
      },
      {
        label: 'Bảng lương',
        href: '/trainer/my-payroll',
        icon: PopWalletIcon,
      },
      {
        label: 'KPI của tôi',
        href: '/trainer/my-kpi',
        icon: KpiTargetIcon,
      },
      {
        label: 'Vi phạm',
        href: '/trainer/my-violations',
        icon: PopTriangleExclamationIcon,
      },
      {
        label: 'Nội quy',
        href: '/trainer/rules',
        icon: VuesaxNoteIcon,
      },
    ],
  },
];

export function TrainerSidebar({
  isOpen,
  isCollapsed = false,
  onClose,
  activePath,
}: TrainerSidebarProps) {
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
            href="/trainer"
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
            standaloneItems={[TRAINER_HOME_ITEM]}
            groups={TRAINER_NAV_GROUPS}
            activePath={activePath}
            onItemClick={onClose}
            defaultExpandedGroupIds={['training', 'personal']}
            variant="admin"
            collapsed={effectiveCollapsed}
          />
        </SidebarContent>
      </Sidebar>
    </>
  );
}

export default TrainerSidebar;
