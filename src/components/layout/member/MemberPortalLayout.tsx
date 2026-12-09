'use client';

import React from 'react';
import { Link } from '@/i18n/routing';
import {
  Calendar,
  CreditCard,
  Dumbbell,
  LayoutDashboard,
  LogOut,
  QrCode,
  User,
} from 'lucide-react';
import { useRouter } from '@/i18n/routing';
import { useAuthStore } from '@/lib/store/authStore';
import { useLogout } from '@/lib/hooks';
import { NotificationBell } from '@/components/shared';
import { ConfirmDialog } from '@/components/ui';

interface MemberPortalLayoutProps {
  children: React.ReactNode;
  activePath?: string;
}

const memberNavItems = [
  { label: 'Tiến độ tập', href: '/member/dashboard', icon: LayoutDashboard },
  { label: 'Lịch tập & Lớp', href: '/member/schedule', icon: Calendar },
  { label: 'Mã Check-in', href: '/member/check-in', icon: QrCode },
  { label: 'Gói thành viên', href: '/member/subscription', icon: CreditCard },
  { label: 'Hồ sơ cá nhân', href: '/member/profile', icon: User },
];

export function MemberPortalLayout({
  children,
  activePath = '/member/dashboard',
}: MemberPortalLayoutProps) {
  const { user } = useAuthStore();
  const { isLogoutOpen, setIsLogoutOpen, isLoggingOut, handleLogout } = useLogout();

  return (
    <div className="min-h-screen bg-[#F9FAFB] text-[#101828] flex flex-col">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 bg-white border-b border-[#E5E7EB]">
        <div className="px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-4 md:gap-8 min-w-0">
            <Link href="/member/dashboard" className="flex items-center gap-2.5 shrink-0">
              <div className="w-8 h-8 rounded-xl bg-primary flex items-center justify-center shadow-md">
                <Dumbbell className="w-4 h-4 text-primary-foreground" />
              </div>
              <span className="text-lg font-black tracking-tight text-foreground font-heading">
                GYM<span className="text-secondary">MAX</span>
              </span>
            </Link>

            <nav className="hidden md:flex items-center gap-1">
              {memberNavItems.map((item) => {
                const Icon = item.icon;
                const isActive = activePath === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all whitespace-nowrap ${
                      isActive
                        ? 'bg-secondary text-white shadow-sm'
                        : 'text-[#1F2937] hover:text-black hover:bg-slate-100'
                    }`}
                  >
                    <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-primary' : 'text-[#4B5563]'}`} />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <NotificationBell />
            <div className="flex items-center gap-2 pl-2 border-l border-[#E5E7EB]">
              <div className="w-8 h-8 rounded-full bg-secondary text-white flex items-center justify-center text-xs font-bold">
                HV
              </div>
              <button
                type="button"
                onClick={() => setIsLogoutOpen(true)}
                className="text-xs text-[#6A7282] hover:text-red-600 p-1 rounded-lg cursor-pointer transition-colors"
                title="Đăng xuất"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        <nav className="md:hidden border-t border-[#F1F5F9] px-3 py-2 flex items-center gap-1.5 overflow-x-auto scrollbar-none">
          {memberNavItems.map((item) => {
            const Icon = item.icon;
            const isActive = activePath === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap shrink-0 ${
                  isActive
                    ? 'bg-secondary text-white shadow-xs'
                    : 'text-[#1F2937] bg-slate-50 hover:bg-slate-100'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 shrink-0 ${isActive ? 'text-primary' : 'text-[#4B5563]'}`} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </header>

      {/* Pop Up xác nhận đăng xuất chuẩn Figma 51:401 */}
      <ConfirmDialog
        isOpen={isLogoutOpen}
        onClose={() => setIsLogoutOpen(false)}
        onConfirm={handleLogout}
        state="logout"
        isLoading={isLoggingOut}
      />

      {/* Main Content */}
      <main className="flex-1 min-w-0 max-w-[1280px] w-full mx-auto p-4 sm:p-6 md:p-8">
        {children}
      </main>

      {/* Footer */}
      <footer className="border-t border-[#E5E7EB] bg-white py-6 text-center text-xs text-[#99A1AF]">
        © 2025 Gym Max Member Portal. Bứt phá giới hạn mỗi ngày.
      </footer>
    </div>
  );
}

export default MemberPortalLayout;
