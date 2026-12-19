'use client';

import React, { useState, useRef, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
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
  BreadcrumbEllipsis,
  BreadcrumbList,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbPage,
  BreadcrumbSeparator,
  type BreadcrumbItemData,
  ConfirmDialog,
} from '@/components/ui';
import userService from '@/lib/api/modules/userService';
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
  const { user, updateUser } = useAuthStore();
  const { headerRightContent, isSidebarOpen, isMobileMenuOpen } = useUiStore();
  const { isLogoutOpen, setIsLogoutOpen, isLoggingOut, handleLogout } = useLogout();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [settingsModal, setSettingsModal] = useState<{ open: boolean; tab: SettingsModalTab }>({
    open: false,
    tab: 'profile',
  });
  const [failedAvatarKey, setFailedAvatarKey] = useState<string | null>(null);
  const [avatarRetryTick, setAvatarRetryTick] = useState(0);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 8);
    };
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const { data: myProfile, dataUpdatedAt: profileUpdatedAt } = useQuery({
    queryKey: ['my-user-profile', user?.id],
    queryFn: () => userService.getMyProfile(),
    enabled: Boolean(user?.id),
    staleTime: 60_000,
    retry: 1,
  });

  useEffect(() => {
    if (!myProfile) return;
    const nextAvatar = myProfile.avatarUrl ?? null;
    const nextName = myProfile.fullName;
    if (nextAvatar !== (user?.avatarUrl ?? null) || (nextName && nextName !== user?.fullName)) {
      updateUser({
        avatarUrl: nextAvatar,
        ...(nextName ? { fullName: nextName } : {}),
      });
    }
  }, [myProfile, user?.avatarUrl, user?.fullName, updateUser]);

  const resolvedAvatarUrl = myProfile?.avatarUrl ?? user?.avatarUrl;
  const avatarSrc = resolvedAvatarUrl ? getMediaUrl(resolvedAvatarUrl) : '/images/avatar-user.png';
  const avatarLoadKey = `${avatarSrc}|${profileUpdatedAt}|${avatarRetryTick}`;
  const isAvatarFailed = failedAvatarKey === avatarLoadKey;

  useEffect(() => {
    if (!isAvatarFailed) return;
    const retry = () => setAvatarRetryTick((prev) => prev + 1);
    const timer = window.setTimeout(retry, 5000);
    window.addEventListener('focus', retry);
    window.addEventListener('online', retry);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('focus', retry);
      window.removeEventListener('online', retry);
    };
  }, [isAvatarFailed]);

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

  const displayBreadcrumbs = React.useMemo<BreadcrumbItemData[]>(() => {
    if (!breadcrumbs || breadcrumbs.length === 0) return [];
    return breadcrumbs;
  }, [breadcrumbs]);

  const collapsedBreadcrumbs = React.useMemo<Array<BreadcrumbItemData | { isEllipsis: true }>>(() => {
    if (displayBreadcrumbs.length <= 3) return displayBreadcrumbs;
    return [displayBreadcrumbs[0], { isEllipsis: true }, ...displayBreadcrumbs.slice(-2)];
  }, [displayBreadcrumbs]);

  return (
    <>
      <header
        className={`sticky top-0 z-30 px-3 sm:px-4 lg:px-5 min-[1680px]:px-8 transition-all duration-200 ${
          isScrolled
            ? 'bg-[#011010]/78 backdrop-blur-md border-b border-white/[0.08] shadow-[0_8px_24px_rgba(0,0,0,0.28)] py-2.5 md:py-3'
            : 'bg-transparent pt-2.5 md:pt-3 min-[1680px]:pt-3.5 pb-0 border-b border-transparent'
        }`}
      >
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 min-w-0">
            {onToggleSidebar && (
              <button
                type="button"
                onClick={onToggleSidebar}
                className="group/navtoggle w-8 h-8 rounded-[8px] bg-white/[0.08] hover:bg-white/[0.16] border border-white/[0.14] backdrop-blur-md text-white/85 hover:text-white active:scale-95 transition-all duration-200 shrink-0 cursor-pointer inline-flex items-center justify-center shadow-[0_2px_10px_rgba(0,0,0,0.16)]"
                aria-label="Bật/tắt thanh điều hướng"
                title="Bật/tắt thanh điều hướng"
              >
                {/* Desktop sidebar state */}
                <span className="hidden lg:inline-flex relative items-center justify-center w-4 h-4">
                  <ChevronsLeft
                    className={`w-4 h-4 stroke-[1.75] absolute transition-all duration-200 group-hover/navtoggle:-translate-x-0.5 ${
                      isSidebarOpen
                        ? 'opacity-100 scale-100 rotate-0'
                        : 'opacity-0 scale-75 -rotate-12 pointer-events-none'
                    }`}
                  />
                  <ChevronsRight
                    className={`w-4 h-4 stroke-[1.75] absolute transition-all duration-200 group-hover/navtoggle:translate-x-0.5 ${
                      !isSidebarOpen
                        ? 'opacity-100 scale-100 rotate-0'
                        : 'opacity-0 scale-75 rotate-12 pointer-events-none'
                    }`}
                  />
                </span>

                {/* Mobile drawer state */}
                <span className="inline-flex lg:hidden relative items-center justify-center w-4 h-4">
                  <ChevronsLeft
                    className={`w-4 h-4 stroke-[1.75] absolute transition-all duration-200 ${
                      isMobileMenuOpen
                        ? 'opacity-100 scale-100 rotate-0'
                        : 'opacity-0 scale-75 -rotate-12 pointer-events-none'
                    }`}
                  />
                  <ChevronsRight
                    className={`w-4 h-4 stroke-[1.75] absolute transition-all duration-200 ${
                      !isMobileMenuOpen
                        ? 'opacity-100 scale-100 rotate-0'
                        : 'opacity-0 scale-75 rotate-12 pointer-events-none'
                    }`}
                  />
                </span>
              </button>
            )}

            <Breadcrumb className="min-w-0">
              <BreadcrumbList className="h-8 px-3 min-[1680px]:px-3.5 rounded-[8px] bg-white/[0.07] border border-white/[0.12] backdrop-blur-md shadow-[0_2px_12px_rgba(0,0,0,0.16)] font-heading text-[12.5px] min-[1680px]:text-[13.5px] leading-[18px] tracking-[-0.01em] gap-1 flex-nowrap overflow-x-auto scrollbar-none">
                {collapsedBreadcrumbs.length > 0 ? (
                  collapsedBreadcrumbs.map((entry, index) => {
                    const isLast = index === collapsedBreadcrumbs.length - 1;
                    if ('isEllipsis' in entry) {
                      return (
                        <React.Fragment key={`ellipsis-${index}`}>
                          <BreadcrumbSeparator className="text-white/35 w-4 h-4">
                            <ChevronRight className="w-3.5 h-3.5 text-white/40 stroke-[1.75]" />
                          </BreadcrumbSeparator>
                          <BreadcrumbItem>
                            <BreadcrumbEllipsis className="text-white/70 w-4 h-4" />
                          </BreadcrumbItem>
                        </React.Fragment>
                      );
                    }
                    return (
                      <React.Fragment key={`${entry.label}-${index}`}>
                        {index > 0 && (
                          <BreadcrumbSeparator className="text-white/35 w-4 h-4">
                            <ChevronRight className="w-3.5 h-3.5 text-white/40 stroke-[1.75]" />
                          </BreadcrumbSeparator>
                        )}
                        <BreadcrumbItem>
                          {entry.href && !isLast ? (
                            <BreadcrumbLink
                              href={entry.href}
                              className="text-white/70 hover:text-white font-normal transition-colors whitespace-nowrap"
                            >
                              {entry.label}
                            </BreadcrumbLink>
                          ) : (
                            <BreadcrumbPage className="text-white font-medium whitespace-nowrap">
                              {entry.label}
                            </BreadcrumbPage>
                          )}
                        </BreadcrumbItem>
                      </React.Fragment>
                    );
                  })
                ) : (
                  <BreadcrumbItem>
                    <BreadcrumbPage className="text-white font-medium whitespace-nowrap">
                      {title}
                    </BreadcrumbPage>
                  </BreadcrumbItem>
                )}
              </BreadcrumbList>
            </Breadcrumb>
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
                    <div className="relative w-full h-full rounded-full overflow-hidden p-[2px] bg-[#064343] ring-1 ring-[#14907C]/45 shadow-xs">
                      <div className="relative w-full h-full rounded-full overflow-hidden bg-[#064343] flex items-center justify-center">
                        <span className="font-bold text-xs text-white">
                          {initials}
                        </span>
                        {!isAvatarFailed && (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            key={avatarLoadKey}
                            src={avatarSrc}
                            alt={user?.fullName || 'Admin Avatar'}
                            onError={() => setFailedAvatarKey(avatarLoadKey)}
                            className="absolute inset-0 w-full h-full object-cover"
                          />
                        )}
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
