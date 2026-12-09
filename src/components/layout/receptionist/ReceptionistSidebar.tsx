'use client';

import React from 'react';
import { Link, usePathname } from '@/i18n/routing';
import { Dumbbell, X } from 'lucide-react';
import { useLogout } from '@/lib/hooks';
import {
  ConfirmDialog,
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
} from '@/components/ui';
import {
  ContractLoopIcon,
  ContractPauseIcon,
  ContractReloadIcon,
  LogoutSquareLineIcon,
  PopBagShoppingIcon,
  PopCardIcon,
  PopClipboardTextIcon,
  PopFileCheckIcon,
  PopFileMinusIcon,
  PopHomeAltIcon,
  PopMonitorIcon,
  PopUsersIcon,
  SquareCheckIcon,
  VuesaxBuildingIcon,
  VuesaxPeopleIcon,
} from '@/components/ui/icons';
import {
  SidebarGroupedNav,
  type NavGroup,
  type NavItem,
} from '../shared/SidebarGroupedNav';

interface ReceptionistSidebarProps {
  isOpen?: boolean;
  onClose?: () => void;
  activePath?: string;
}

const RECEPTIONIST_HOME_ITEM: NavItem = {
  label: 'Tổng quan',
  href: '/receptionist',
  icon: PopHomeAltIcon,
  exactMatch: true,
};

const RECEPTIONIST_NAV_GROUPS: NavGroup[] = [
  {
    id: 'counter-ops',
    label: 'Quầy lễ tân',
    icon: VuesaxBuildingIcon,
    items: [
      {
        label: 'Check-in hội viên',
        href: '/receptionist/check-in',
        icon: SquareCheckIcon,
      },
      {
        label: 'Bán vé lẻ',
        href: '/receptionist/pos',
        icon: PopBagShoppingIcon,
      },
      {
        label: 'Màn hình POS',
        href: '/receptionist/customer-display',
        icon: PopMonitorIcon,
      },
      {
        label: 'Hàng đợi hôm nay',
        href: '/receptionist/queue',
        icon: PopClipboardTextIcon,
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
        href: '/receptionist/members',
        icon: PopUsersIcon,
      },
      {
        label: 'Đăng ký gói tập',
        href: '/receptionist/register-package',
        icon: PopCardIcon,
      },
      {
        label: 'Hợp đồng',
        href: '/receptionist/contracts',
        icon: PopFileCheckIcon,
      },
      {
        label: 'Phiếu gia hạn',
        href: '/receptionist/renewals',
        icon: ContractReloadIcon,
      },
      {
        label: 'Phiếu bảo lưu',
        href: '/receptionist/freezes',
        icon: ContractPauseIcon,
      },
      {
        label: 'Phiếu sang nhượng',
        href: '/receptionist/transfers',
        icon: ContractLoopIcon,
      },
      {
        label: 'Phiếu hủy gói',
        href: '/receptionist/cancellations',
        icon: PopFileMinusIcon,
      },
    ],
  },
];

export function ReceptionistSidebar({
  isOpen,
  onClose,
  activePath,
}: ReceptionistSidebarProps) {
  const pathname = usePathname() || '';
  const effectivePath =
    activePath && activePath !== '/receptionist'
      ? activePath
      : pathname || '/receptionist';
  const { isLogoutOpen, setIsLogoutOpen, isLoggingOut, handleLogout } =
    useLogout();

  return (
    <>
      {isOpen && (
        <div
          onClick={onClose}
          className="fixed inset-0 bg-black/50 z-[35] lg:hidden backdrop-blur-sm"
        />
      )}

      <Sidebar
        className={`w-64 border-r border-[#E5E7EB] lg:translate-x-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <SidebarHeader className="h-16 px-6 border-b border-[#F3F4F6] flex-row items-center justify-between">
          <Link href="/receptionist" className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-primary flex items-center justify-center shadow-md">
              <Dumbbell className="w-4 h-4 text-primary-foreground stroke-[1.8]" />
            </div>
            <div className="flex flex-col">
              <span className="text-lg font-black tracking-tight text-foreground leading-tight">
                GYM<span className="text-secondary">MAX</span>
              </span>
              <span className="text-[10px] font-bold text-muted-foreground tracking-wider uppercase">
                Lễ tân
              </span>
            </div>
          </Link>

          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="lg:hidden p-1.5 rounded-lg text-muted-foreground hover:bg-[#F3F4F6]"
              aria-label="Đóng thanh điều hướng"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </SidebarHeader>

        <SidebarContent className="p-3 pt-4">
          <SidebarGroupedNav
            standaloneItems={[RECEPTIONIST_HOME_ITEM]}
            groups={RECEPTIONIST_NAV_GROUPS}
            activePath={effectivePath}
            onItemClick={onClose}
            defaultExpandedGroupIds={['counter-ops', 'members-contracts']}
            variant="receptionist"
          />
        </SidebarContent>

        <SidebarFooter className="p-4 border-t border-[#F3F4F6]">
          <button
            type="button"
            onClick={() => setIsLogoutOpen(true)}
            className="flex items-center justify-center gap-2 w-full py-2 px-3 rounded-xl text-[13px] font-normal text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
          >
            <LogoutSquareLineIcon size={17} />
            <span>Đăng xuất</span>
          </button>
        </SidebarFooter>
      </Sidebar>

      <ConfirmDialog
        isOpen={isLogoutOpen}
        onClose={() => setIsLogoutOpen(false)}
        onConfirm={handleLogout}
        state="logout"
        isLoading={isLoggingOut}
      />
    </>
  );
}

export default ReceptionistSidebar;
