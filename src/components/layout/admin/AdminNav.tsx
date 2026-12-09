'use client';

import React from 'react';
import { Link, usePathname } from '@/i18n/routing';
import {
  ContractLoopIcon,
  ContractPauseIcon,
  ContractReloadIcon,
  FinanceReceiptIcon,
  KpiTargetIcon,
  PopBagShoppingIcon,
  PopBoxIcon,
  PopCalculatorIcon,
  PopCalendarIcon,
  PopChartLineUpIcon,
  PopClockIcon,
  PopFaceIdIcon,
  PopFileCheckIcon,
  PopFileMinusIcon,
  PopHomeAltIcon,
  PopIdCardIcon,
  PopLayerIcon,
  PopMedalStarIcon,
  PopTriangleExclamationIcon,
  PopUserCheckIcon,
  PopUsersIcon,
  PopWalletIcon,
  VuesaxBuildingIcon,
  VuesaxBuildings2Icon,
  VuesaxDataIcon,
  VuesaxNoteIcon,
  VuesaxPeopleIcon,
} from '@/components/ui/icons';
import { cn } from '@/lib/utils';
import {
  SidebarGroupedNav,
  isNavHrefActive,
  type NavGroup,
  type NavItem,
} from '../shared/SidebarGroupedNav';

export type { NavItem, NavGroup };

export const ADMIN_HOME_ITEM: NavItem = {
  label: 'Tổng quan',
  href: '/admin',
  icon: PopHomeAltIcon,
};

export const ADMIN_NAV_GROUPS: NavGroup[] = [
  {
    id: 'operations',
    label: 'Vận hành',
    icon: VuesaxBuildingIcon,
    items: [
      {
        label: 'Bán vé lẻ',
        href: '/admin/pos',
        icon: PopBagShoppingIcon,
      },
      {
        label: 'Chấm công FaceID',
        href: '/admin/face-enrollment',
        icon: PopFaceIdIcon,
      },
      {
        label: 'Lịch sử chấm công',
        href: '/admin/attendance',
        icon: PopClockIcon,
      },
      {
        label: 'Xử lý vi phạm',
        href: '/admin/violations',
        icon: PopTriangleExclamationIcon,
      },
      {
        label: 'Nội quy phòng tập',
        href: '/admin/rules',
        icon: VuesaxNoteIcon,
      },
    ],
  },
  {
    id: 'members-contracts',
    label: 'Hội viên & Hợp đồng',
    icon: VuesaxPeopleIcon,
    items: [
      {
        label: 'Hội viên',
        href: '/admin/members',
        icon: PopUsersIcon,
      },
      {
        label: 'Hợp đồng',
        href: '/admin/contracts',
        icon: PopFileCheckIcon,
      },
      {
        label: 'Phiếu gia hạn',
        href: '/admin/renewals',
        icon: ContractReloadIcon,
      },
      {
        label: 'Phiếu bảo lưu',
        href: '/admin/freezes',
        icon: ContractPauseIcon,
      },
      {
        label: 'Phiếu sang nhượng',
        href: '/admin/transfers',
        icon: ContractLoopIcon,
      },
      {
        label: 'Phiếu hủy gói',
        href: '/admin/cancellations',
        icon: PopFileMinusIcon,
      },
    ],
  },
  {
    id: 'packages',
    label: 'Gói tập & Dịch vụ',
    icon: VuesaxDataIcon,
    items: [
      {
        label: 'Danh sách gói tập',
        href: '/admin/packages',
        icon: PopBoxIcon,
      },
      {
        label: 'Danh mục gói',
        href: '/admin/package-categories',
        icon: PopLayerIcon,
      },
    ],
  },
  {
    id: 'hr-payroll',
    label: 'Nhân sự & Lương',
    icon: PopIdCardIcon,
    items: [
      {
        label: 'Nhân viên',
        href: '/admin/employees',
        icon: PopUserCheckIcon,
      },
      {
        label: 'Lịch làm việc',
        href: '/admin/schedules',
        icon: PopCalendarIcon,
      },
      {
        label: 'Công thức lương',
        href: '/admin/payroll/formulas',
        icon: PopCalculatorIcon,
      },
      {
        label: 'Bảng lương',
        href: '/admin/payroll',
        icon: PopWalletIcon,
        exactMatch: true,
      },
      {
        label: 'KPI nhân viên',
        href: '/admin/kpi',
        icon: KpiTargetIcon,
      },
      {
        label: 'Khen thưởng',
        href: '/admin/payroll/rewards',
        icon: PopMedalStarIcon,
      },
    ],
  },
  {
    id: 'finance',
    label: 'Tài chính',
    icon: VuesaxBuildings2Icon,
    items: [
      {
        label: 'Khoản thu & chi',
        href: '/admin/finance',
        icon: FinanceReceiptIcon,
        exactMatch: true,
      },
      {
        label: 'Thống kê doanh thu',
        href: '/admin/finance/analytics',
        icon: PopChartLineUpIcon,
      },
    ],
  },
];

export const ADMIN_NAV_ITEMS: NavItem[] = [
  ADMIN_HOME_ITEM,
  ...ADMIN_NAV_GROUPS.flatMap((group) => group.items),
];

const EXACT_MATCH_PATHS = ['/admin/payroll', '/admin/finance'] as const;

export interface AdminNavProps {
  items?: NavItem[];
  groups?: NavGroup[];
  activePath?: string;
  onItemClick?: () => void;
  collapsed?: boolean;
  className?: string;
}

export function AdminNav({
  items,
  groups = ADMIN_NAV_GROUPS,
  activePath,
  onItemClick,
  collapsed = false,
  className,
}: AdminNavProps) {
  const currentPathname = usePathname() || '';
  const effectivePath = activePath ?? currentPathname;

  // Fallback for custom flat item lists passed explicitly by callers
  if (items && items !== ADMIN_NAV_ITEMS) {
    return (
      <nav className={cn('flex flex-col gap-1 min-[1680px]:gap-1.5 w-full', className)}>
        {items.map((item) => {
          const Icon = item.icon;
          const active = isNavHrefActive(
            effectivePath,
            item.href,
            item.exactMatch,
            EXACT_MATCH_PATHS
          );

          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onItemClick}
              className={cn(
                'group relative flex items-center gap-2.5 px-3 py-2 min-[1680px]:py-2.5 rounded-lg text-[13.5px] min-[1680px]:text-[14.5px] leading-[20px] min-[1680px]:leading-[22px] font-normal transition-all duration-150 outline-none select-none',
                active
                  ? 'bg-[#064343]/[0.11] text-[#064343] font-medium'
                  : 'text-[#0F172A] hover:bg-[#F3F4F6] hover:text-black font-normal'
              )}
            >
              <Icon
                size={18}
                className={cn(
                  'w-[18px] h-[18px] shrink-0 transition-transform duration-150 group-hover:scale-105',
                  active ? 'text-[#064343]' : 'text-[#1E293B]'
                )}
              />
              <span className="truncate flex-1 tracking-[-0.01em]">{item.label}</span>
              {active && (
                <span
                  className="w-4 h-4 flex items-center justify-center shrink-0"
                  aria-hidden="true"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-[#10B981]" />
                </span>
              )}
            </Link>
          );
        })}
      </nav>
    );
  }

  return (
    <SidebarGroupedNav
      standaloneItems={[ADMIN_HOME_ITEM]}
      groups={groups}
      activePath={activePath}
      onItemClick={onItemClick}
      defaultExpandedGroupIds={['operations', 'members-contracts']}
      exactPaths={EXACT_MATCH_PATHS}
      variant="admin"
      collapsed={collapsed}
      className={className}
    />
  );
}

export default AdminNav;
