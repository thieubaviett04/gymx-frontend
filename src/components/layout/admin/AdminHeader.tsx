'use client';

import React, { useState, useRef, useEffect } from 'react';
import {
  ChevronRight,
  FileText,
  Menu,
  Settings,
} from 'lucide-react';
import {
  LogoutSquareLineIcon,
  ProfileOctagonIcon,
  ShieldSecurityIcon,
} from '@/components/ui/icons';
import { NotificationBell } from '@/components/shared';
import {
  AdminSettingsModal,
  type SettingsModalTab,
} from './AdminSettingsModal';
import {
  Breadcrumb,
  BreadcrumbList,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbPage,
  BreadcrumbSeparator,
  type BreadcrumbItemData,
  ConfirmDialog,
} from '@/components/ui';
import { getMediaUrl } from '@/lib/utils/media-url';
import { useAuthStore } from '@/lib/store/authStore';
import { useUiStore } from '@/lib/store/uiStore';
import { useLogout } from '@/lib/hooks';

export interface AdminHeaderProps {
  onToggleSidebar?: () => void;
  title?: string;
  breadcrumbs?: BreadcrumbItemData[];
  showSearch?: boolean;
  actions?: React.ReactNode;
}

export function AdminHeader({
  onToggleSidebar,
  title = 'Tổng quan hệ thống',
  breadcrumbs = [{ label: 'Tổng quan' }],
  actions,
}: AdminHeaderProps) {
  const { user } = useAuthStore();
  const { headerRightContent } = useUiStore();
  const { isLogoutOpen, setIsLogoutOpen, isLoggingOut, handleLogout } = useLogout();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [settingsModal, setSettingsModal] = useState<{ open: boolean; tab: SettingsModalTab }>({
    open: false,
    tab: 'profile',
  });
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsMenuOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setIsMenuOpen(false);
      }
    }

    if (isMenuOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isMenuOpen]);

  const initials = user?.fullName
    ? user.fullName
        .trim()
        .split(' ')
        .filter(Boolean)
        .slice(-2)
        .map((w) => w[0].toUpperCase())
        .join('')
    : 'AD';

  return (
    <>
      <header className="sticky top-0 z-30 bg-transparent px-4 md:px-5 lg:px-6 2xl:px-8 pt-3 md:pt-3.5 pb-0 transition-all">
        <div className="flex items-center justify-between gap-4">
          <div className="flex flex-col gap-2 min-w-0">
            <div className="flex items-center gap-2 min-w-0">
              {onToggleSidebar && (
                <button
                  type="button"
                  onClick={onToggleSidebar}
                  className="p-1 -ml-1 text-white hover:bg-white/10 rounded-lg transition-colors shrink-0 cursor-pointer"
                  aria-label="Toggle navigation menu"
                >
                  <Menu className="w-6 h-6 text-white" />
                </button>
              )}

              <h1 className="text-[18px] md:text-[20px] font-bold tracking-tight text-white font-heading truncate drop-shadow-xs leading-[24px] flex items-center">
                {title}
              </h1>
            </div>

            {breadcrumbs && breadcrumbs.length > 0 && (
              <div className="flex items-center gap-2 min-w-0">
                <FileText className="w-[18px] h-[18px] text-white/85 shrink-0" />
                <Breadcrumb>
                  <BreadcrumbList className="text-[13px] sm:text-[14px] font-normal !font-normal gap-1.5 sm:gap-2 flex-nowrap overflow-x-auto">
                    {breadcrumbs.map((crumb, index) => {
                      const isLast = index === breadcrumbs.length - 1;
                      return (
                        <React.Fragment key={crumb.label}>
                          {index > 0 && (
                            <BreadcrumbSeparator className="text-white/50 [&>svg]:size-3.5">
                              <ChevronRight className="w-3.5 h-3.5 text-white/50" />
                            </BreadcrumbSeparator>
                          )}
                          <BreadcrumbItem>
                            {crumb.href && !isLast ? (
                              <BreadcrumbLink
                                href={crumb.href}
                                className="text-white hover:text-white/80 font-normal !font-normal transition-colors"
                              >
                                {crumb.label}
                              </BreadcrumbLink>
                            ) : (
                              <BreadcrumbPage className="text-[#B1B5C3] font-normal !font-normal">
                                {crumb.label}
                              </BreadcrumbPage>
                            )}
                          </BreadcrumbItem>
                        </React.Fragment>
                      );
                    })}
                  </BreadcrumbList>
                </Breadcrumb>
              </div>
            )}
          </div>

          <div className="flex items-center gap-3 sm:gap-4 shrink-0">
            {headerRightContent ? (
              <div className="flex items-center gap-3">{headerRightContent}</div>
            ) : (
              <>
                {actions && <div className="flex items-center gap-2.5">{actions}</div>}

                <div className="flex items-center">
                  <NotificationBell className="text-white hover:text-white hover:bg-white/10" />
                </div>

                <div className="relative" ref={menuRef}>
                  <button
                    type="button"
                    onClick={() => setIsMenuOpen((prev) => !prev)}
                    className="w-10 h-10 md:w-11 md:h-11 rounded-full cursor-pointer focus:outline-none focus:ring-2 focus:ring-white/30 transition-transform hover:scale-105"
                    aria-expanded={isMenuOpen}
                    aria-haspopup="true"
                    aria-label="Menu tài khoản quản trị"
                  >
                    <div className="relative w-full h-full rounded-full overflow-hidden p-[1.5px] bg-gradient-to-tr from-[#064343] via-[#BAFD00] to-[#71E1E1] shadow-xs">
                      <div className="relative w-full h-full rounded-full overflow-hidden bg-[#064343] flex items-center justify-center">
                        <span className="font-bold text-xs text-[#BAFD00]">
                          {initials}
                        </span>
                        <img
                          src={user?.avatarUrl ? getMediaUrl(user.avatarUrl) : '/images/avatar-user.png'}
                          alt={user?.fullName || 'Admin Avatar'}
                          onError={(e) => {
                            (e.target as HTMLElement).style.display = 'none';
                          }}
                          className="absolute inset-0 w-full h-full object-cover"
                        />
                      </div>
                    </div>
                  </button>

                  {isMenuOpen && (
                    <div className="absolute right-0 top-full mt-2 w-[224px] bg-[#FCFCFD] rounded-xl shadow-[0_12px_36px_-4px_rgba(15,23,42,0.22),0_4px_12px_-2px_rgba(15,23,42,0.12)] border border-[#E2E8F0] p-3.5 z-50 animate-in fade-in zoom-in-95 duration-150">
                      {/* Top right speech pointer */}
                      <span
                        aria-hidden="true"
                        className="absolute right-4 -top-1.5 w-2.5 h-2.5 rotate-45 bg-[#FCFCFD] border-l border-t border-[#E2E8F0]"
                      />

                      <div className="flex flex-col gap-2.5">
                        {/* Group 1: Thông tin cá nhân / Chi tiết tài khoản */}
                        <button
                          type="button"
                          onClick={() => {
                            setIsMenuOpen(false);
                            setSettingsModal({ open: true, tab: 'profile' });
                          }}
                          className="group w-full text-left flex items-start gap-2 cursor-pointer"
                        >
                          <ProfileOctagonIcon className="w-[18px] h-[18px] mt-0.5 text-[#777E90] group-hover:text-[#064343] transition-colors shrink-0" />
                          <span className="flex flex-col">
                            <span className="text-[13px] leading-[20px] font-semibold text-[#353945] group-hover:text-[#064343] transition-colors">
                              Thông tin cá nhân
                            </span>
                            <span className="text-[11.5px] leading-[17px] text-[#777E90] group-hover:text-[#064343] transition-colors">
                              Chi tiết tài khoản
                            </span>
                          </span>
                        </button>

                        <div className="h-px w-full bg-[#E6E8EC] scale-y-[0.6] origin-center shrink-0" />

                        {/* Group 2: Đổi mật khẩu / Thay đổi mật khẩu */}
                        <button
                          type="button"
                          onClick={() => {
                            setIsMenuOpen(false);
                            setSettingsModal({ open: true, tab: 'security' });
                          }}
                          className="group w-full text-left flex items-start gap-2 cursor-pointer"
                        >
                          <ShieldSecurityIcon className="w-[18px] h-[18px] mt-0.5 text-[#777E90] group-hover:text-[#064343] transition-colors shrink-0" />
                          <span className="flex flex-col">
                            <span className="text-[13px] leading-[20px] font-semibold text-[#353945] group-hover:text-[#064343] transition-colors">
                              Đổi mật khẩu
                            </span>
                            <span className="text-[11.5px] leading-[17px] text-[#777E90] group-hover:text-[#064343] transition-colors">
                              Thay đổi mật khẩu
                            </span>
                          </span>
                        </button>

                        <div className="h-px w-full bg-[#E6E8EC] scale-y-[0.6] origin-center shrink-0" />

                        {/* Group 3: Cài đặt / Thông báo & hệ thống */}
                        <button
                          type="button"
                          onClick={() => {
                            setIsMenuOpen(false);
                            setSettingsModal({ open: true, tab: 'notifications' });
                          }}
                          className="group w-full text-left flex items-start gap-2 cursor-pointer"
                        >
                          <Settings className="w-[18px] h-[18px] mt-0.5 text-[#777E90] group-hover:text-[#064343] transition-colors shrink-0 stroke-[1.6]" />
                          <span className="flex flex-col">
                            <span className="text-[13px] leading-[20px] font-semibold text-[#353945] group-hover:text-[#064343] transition-colors">
                              Cài đặt
                            </span>
                            <span className="text-[11.5px] leading-[17px] text-[#777E90] group-hover:text-[#064343] transition-colors">
                              Thông báo &amp; hệ thống
                            </span>
                          </span>
                        </button>

                        <div className="h-px w-full bg-[#E6E8EC] scale-y-[0.6] origin-center shrink-0" />

                        {/* Group 4: Đăng xuất */}
                        <button
                          type="button"
                          onClick={() => {
                            setIsMenuOpen(false);
                            setIsLogoutOpen(true);
                          }}
                          className="group w-full flex items-center gap-2 text-[13px] leading-[20px] font-semibold text-[#353945] hover:text-[#EE464C] transition-colors cursor-pointer"
                        >
                          <LogoutSquareLineIcon className="w-[18px] h-[18px] text-[#777E90] group-hover:text-[#EE464C] transition-colors shrink-0" />
                          <span>Đăng xuất</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      </header>

      <AdminSettingsModal
        open={settingsModal.open}
        initialTab={settingsModal.tab}
        onClose={() => setSettingsModal((prev) => ({ ...prev, open: false }))}
      />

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

export default AdminHeader;
