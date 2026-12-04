'use client';

import React from 'react';
import { Link, usePathname } from '@/i18n/routing';
import {
  ArrowLeftRight,
  CheckSquare,
  ClipboardList,
  CreditCard,
  Dumbbell,
  FileCheck,
  FileX2,
  LayoutDashboard,
  LogOut,
  PauseCircle,
  RefreshCw,
  ShoppingBag,
  Tv,
  Users,
  X,
} from 'lucide-react';
import { useLogout } from '@/lib/hooks';
import { ConfirmDialog } from '@/components/ui';

interface ReceptionistSidebarProps {
  isOpen?: boolean;
  onClose?: () => void;
  activePath?: string;
}

const navItems = [
  { label: 'Tổng quan', href: '/receptionist', icon: LayoutDashboard },
  { label: 'Check-in hội viên', href: '/receptionist/check-in', icon: CheckSquare },
  { label: 'Bán vé lẻ', href: '/receptionist/pos', icon: ShoppingBag },
  { label: 'Danh sách hội viên', href: '/receptionist/members', icon: Users },
  { label: 'Đăng ký gói tập', href: '/receptionist/register-package', icon: CreditCard },
  { label: 'Quản lý hợp đồng', href: '/receptionist/contracts', icon: FileCheck },
  { label: 'Phiếu gia hạn', href: '/receptionist/renewals', icon: RefreshCw },
  { label: 'Phiếu bảo lưu', href: '/receptionist/freezes', icon: PauseCircle },
  { label: 'Phiếu sang nhượng', href: '/receptionist/transfers', icon: ArrowLeftRight },
  { label: 'Phiếu hủy hợp đồng', href: '/receptionist/cancellations', icon: FileX2 },
  { label: 'Màn hình phụ (POS)', href: '/receptionist/customer-display', icon: Tv },
  { label: 'Hàng đợi hôm nay', href: '/receptionist/queue', icon: ClipboardList },
];

export function ReceptionistSidebar({ isOpen, onClose, activePath }: ReceptionistSidebarProps) {
  const pathname = usePathname() || '';
  const effectivePath = activePath && activePath !== '/receptionist' ? activePath : pathname || '/receptionist';
  const { isLogoutOpen, setIsLogoutOpen, isLoggingOut, handleLogout } = useLogout();

  return (
    <>
      {isOpen && (
        <div
          onClick={onClose}
          className="fixed inset-0 bg-black/50 z-40 lg:hidden backdrop-blur-sm"
        />
      )}

      <aside
        className={`fixed top-0 left-0 bottom-0 z-50 w-64 bg-white border-r border-[#E5E7EB] flex flex-col justify-between transition-transform duration-300 lg:translate-x-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div>
          <div className="h-16 px-6 border-b border-[#F3F4F6] flex items-center justify-between">
            <Link href="/receptionist" className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-primary flex items-center justify-center shadow-md">
                <Dumbbell className="w-4 h-4 text-primary-foreground" />
              </div>
              <div className="flex flex-col">
                <span className="text-lg font-black tracking-tight text-foreground font-heading leading-tight">
                  GYM<span className="text-secondary">MAX</span>
                </span>
                <span className="text-[10px] font-bold text-muted-foreground tracking-wider uppercase">
                  Lễ tân
                </span>
              </div>
            </Link>

            {onClose && (
              <button onClick={onClose} className="lg:hidden p-1.5 rounded-lg text-muted-foreground hover:bg-[#F3F4F6]">
                <X className="w-5 h-5" />
              </button>
            )}
          </div>

          <div className="p-4 space-y-1">
            <span className="px-3 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
              Lễ tân
            </span>
            <nav className="pt-2 space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive =
                  item.href === '/receptionist'
                    ? effectivePath === '/receptionist'
                    : effectivePath === item.href || effectivePath.startsWith(`${item.href}/`);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                      isActive
                        ? 'bg-secondary text-white shadow-sm'
                        : 'text-[#1F2937] hover:bg-slate-100 hover:text-black'
                    }`}
                  >
                    <Icon className={`w-4 h-4 ${isActive ? 'text-primary' : 'text-[#4B5563]'}`} />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>
          </div>
        </div>

        <div className="p-4 border-t border-[#F3F4F6]">
          <button
            type="button"
            onClick={() => setIsLogoutOpen(true)}
            className="flex items-center justify-center gap-2 w-full py-2 px-3 rounded-xl text-xs font-bold text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Đăng xuất</span>
          </button>
        </div>
      </aside>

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
