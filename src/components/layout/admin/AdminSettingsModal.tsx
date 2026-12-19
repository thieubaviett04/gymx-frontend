'use client';

import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Bell, Loader2, X } from 'lucide-react';
import userService from '@/lib/api/modules/userService';
import notificationService from '@/lib/api/modules/notificationService';
import { useUiStore } from '@/lib/store/uiStore';
import { useAuthStore } from '@/lib/store/authStore';
import { useRoleBasePath } from '@/lib/hooks';
import {
  Alert,
  Dialog,
  PopSettingsMinimalIcon,
  ProfileOctagonIcon,
  ShieldSecurityIcon,
} from '@/components/ui';
import { cn } from '@/lib/utils';
import { ProfileSettingsSection, type SettingsFeedback } from './settings/ProfileSettingsSection';
import { SecuritySettingsSection } from './settings/SecuritySettingsSection';
import {
  NotificationsSettingsSection,
  type ConfigSavedSummary,
} from './settings/NotificationsSettingsSection';
import { WorkspaceSettingsSection } from './settings/WorkspaceSettingsSection';

export type SettingsModalTab = 'profile' | 'security' | 'notifications' | 'workspace';

type CategoryId = 'account' | 'security' | 'notifications' | 'workspace';

interface AdminSettingsModalProps {
  open: boolean;
  initialTab?: SettingsModalTab;
  onClose: () => void;
}

const TAB_TO_CATEGORY: Record<SettingsModalTab, CategoryId> = {
  profile: 'account',
  security: 'security',
  notifications: 'notifications',
  workspace: 'workspace',
};

const CATEGORIES: Array<{
  id: CategoryId;
  label: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'account', label: 'Thông tin tài khoản', description: 'Cập nhật họ tên, ảnh đại diện, số điện thoại, ngày sinh và địa chỉ liên hệ.', icon: ProfileOctagonIcon },
  { id: 'security', label: 'Bảo mật & Mật khẩu', description: 'Thay đổi mật khẩu đăng nhập định kỳ để bảo vệ tài khoản quản trị.', icon: ShieldSecurityIcon },
  { id: 'notifications', label: 'Thông báo thời gian thực', description: 'Cài đặt âm thanh và kiểm thử nhận thông báo.', icon: Bell },
  { id: 'workspace', label: 'Vận hành & Thu ngân', description: 'Cài đặt thuế VAT mặc định khi thu tiền.', icon: PopSettingsMinimalIcon },
];

interface AdminSettingsModalInnerProps {
  initialTab: SettingsModalTab;
  onClose: () => void;
  onSuccessAlert: (message: string) => void;
  onConfigSaved: (summary: ConfigSavedSummary) => void;
}

function AdminSettingsModalInner({
  initialTab,
  onClose,
  onSuccessAlert,
  onConfigSaved,
}: AdminSettingsModalInnerProps) {
  const { isAdmin } = useRoleBasePath();
  const userId = useAuthStore((s) => s.user?.id);
  const visibleCategories = isAdmin
    ? CATEGORIES
    : CATEGORIES.filter((cat) => cat.id !== 'workspace');
  const initialCat = TAB_TO_CATEGORY[initialTab] ?? 'account';
  const [activeCategory, setActiveCategory] = useState<CategoryId>(
    !isAdmin && initialCat === 'workspace' ? 'account' : initialCat,
  );
  const [feedback, setFeedback] = useState<SettingsFeedback | null>(null);

  const resolvedCategory: CategoryId =
    !isAdmin && activeCategory === 'workspace' ? 'account' : activeCategory;

  const { data: profile, isLoading: isLoadingProfile } = useQuery({
    queryKey: ['my-user-profile', userId],
    queryFn: () => userService.getMyProfile(),
    enabled: Boolean(userId),
  });

  const currentCategory =
    visibleCategories.find((c) => c.id === resolvedCategory) ?? visibleCategories[0];
  const profileFormKey = profile
    ? `${profile.id}-${profile.fullName}-${profile.phoneNumber ?? ''}-${profile.gender ?? ''}-${profile.dateOfBirth ?? ''}-${profile.address ?? ''}-${profile.employeeInfo?.nationalId ?? ''}`
    : 'loading';

  return (
    <div className="flex flex-col sm:flex-row h-[88vh] sm:h-[min(540px,86vh)] min-[1680px]:h-[min(600px,86vh)] w-full bg-white text-[#011010] font-sans overflow-hidden">
      <aside className="sm:w-[214px] min-[1680px]:w-[238px] shrink-0 border-b sm:border-b-0 sm:border-r border-[#E2E8F0] bg-white flex flex-col">
        <div className="px-4 min-[1680px]:px-5 pt-3.5 sm:pt-4 min-[1680px]:pt-6 pb-2.5 sm:pb-3 min-[1680px]:pb-4 flex items-center justify-between">
          <h2 className="font-heading text-[17px] min-[1680px]:text-[20px] leading-[24px] min-[1680px]:leading-[28px] tracking-[-0.02em] font-bold text-[#011010]">
            Cài đặt
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng cài đặt"
            className="sm:hidden w-8 h-8 rounded-full bg-white border border-[#E2E8F0] flex items-center justify-center text-[#525252] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <nav className="sm:flex-1 px-2.5 min-[1680px]:px-3 pb-2.5 sm:pb-3 min-[1680px]:pb-4 flex sm:flex-col gap-1 overflow-x-auto sm:overflow-y-auto scrollbar-none">
          {visibleCategories.map((cat) => {
            const Icon = cat.icon;
            const isSelected = resolvedCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => {
                  setActiveCategory(cat.id);
                  setFeedback(null);
                }}
                className={cn(
                  'group shrink-0 sm:w-full flex items-center justify-between gap-2 min-[1680px]:gap-2.5 px-2.5 min-[1680px]:px-3 py-1.5 sm:py-2 min-[1680px]:py-2.5 rounded-[10px] text-left text-[12.5px] min-[1680px]:text-[13.5px] leading-[18px] min-[1680px]:leading-[20px] transition-all duration-150 cursor-pointer whitespace-nowrap sm:whitespace-normal',
                  isSelected
                    ? 'bg-[#064343]/[0.11] text-[#064343] font-medium'
                    : 'bg-transparent text-[#0F172A] hover:bg-[#F3F4F6] font-normal',
                )}
              >
                <span className="flex items-center gap-2 min-[1680px]:gap-2.5 min-w-0">
                  <Icon
                    className={cn(
                      'w-4 h-4 min-[1680px]:w-[17px] min-[1680px]:h-[17px] shrink-0 transition-colors',
                      isSelected ? 'text-[#064343]' : 'text-[#1E293B]',
                    )}
                  />
                  <span className="truncate">{cat.label}</span>
                </span>
                {isSelected && (
                  <span
                    aria-hidden="true"
                    className="hidden sm:inline-block w-1.5 h-1.5 rounded-full bg-[#10B981] shrink-0"
                  />
                )}
              </button>
            );
          })}
        </nav>
      </aside>

      <section className="flex-1 min-h-0 flex flex-col min-w-0 bg-white">
        <header className="px-4 sm:px-5 min-[1680px]:px-6 pt-3.5 sm:pt-4 min-[1680px]:pt-5 pb-0 bg-white shrink-0">
          <div className="pb-3 min-[1680px]:pb-4 border-b border-[#E2E8F0]/70 flex items-start justify-between gap-4">
            <div className="min-w-0">
              <h3 className="font-heading text-[15.5px] sm:text-[16px] min-[1680px]:text-[18px] leading-[22px] min-[1680px]:leading-[24px] tracking-[-0.015em] font-bold text-[#011010] truncate">
                {currentCategory.label}
              </h3>
              <p className="font-sans text-[12px] min-[1680px]:text-[12.5px] leading-[17px] min-[1680px]:leading-[18px] text-[#64748B] mt-0.5">
                {currentCategory.description}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng"
              className="hidden sm:flex w-8 h-8 rounded-full bg-[#F5F5F5] hover:bg-[#E5E5E5] items-center justify-center text-[#525252] transition-colors shrink-0 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </header>

        <div className="flex-1 min-h-0 overflow-y-auto px-4 sm:px-5 min-[1680px]:px-6 pt-3.5 sm:pt-4 min-[1680px]:pt-5 pb-3.5 min-[1680px]:pb-4 flex flex-col gap-4 min-[1680px]:gap-5 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
          {feedback && feedback.type === 'error' && (
            <Alert size="sm" variant="danger" onClose={() => setFeedback(null)}>
              {feedback.message}
            </Alert>
          )}

          {resolvedCategory === 'account' &&
            (isLoadingProfile ? (
              <div className="h-60 flex flex-col items-center justify-center gap-2 text-[#64748B]">
                <Loader2 className="w-6 h-6 animate-spin text-[#064343]" />
                <span className="text-[13px]">Đang tải hồ sơ tài khoản...</span>
              </div>
            ) : (
              <ProfileSettingsSection
                key={profileFormKey}
                profile={profile}
                onFeedback={setFeedback}
                onSuccess={onSuccessAlert}
                onCancel={onClose}
              />
            ))}

          {resolvedCategory === 'security' && (
            <SecuritySettingsSection onFeedback={setFeedback} onSuccess={onSuccessAlert} onCancel={onClose} />
          )}

          {resolvedCategory === 'notifications' && (
            <NotificationsSettingsSection
              onFeedback={setFeedback}
              onSuccessAlert={onSuccessAlert}
              onConfigSaved={onConfigSaved}
            />
          )}

          {isAdmin && resolvedCategory === 'workspace' && (
            <WorkspaceSettingsSection onConfigSaved={onConfigSaved} onClose={onClose} />
          )}
        </div>
      </section>
    </div>
  );
}

export function AdminSettingsModal({ open, initialTab = 'profile', onClose }: AdminSettingsModalProps) {
  const queryClient = useQueryClient();
  const isSidebarOpen = useUiStore((s) => s.isSidebarOpen);
  const [floatingSuccess, setFloatingSuccess] = useState<string | null>(null);
  const pendingConfigRef = useRef<ConfigSavedSummary | null>(null);

  useEffect(() => {
    if (!floatingSuccess) return;
    const timer = setTimeout(() => setFloatingSuccess(null), 4500);
    return () => clearTimeout(timer);
  }, [floatingSuccess]);

  const handleSuccessAlert = (message: string) => {
    pendingConfigRef.current = null;
    setFloatingSuccess(message);
    onClose();
  };

  const handleRequestClose = () => {
    const pending = pendingConfigRef.current;
    pendingConfigRef.current = null;
    onClose();

    if (pending) {
      setFloatingSuccess(pending.alertMessage);
      void notificationService
        .sendTestNotification({
          title: pending.notifTitle,
          content: pending.notifContent,
          notificationType: 'SYSTEM',
        })
        .then(() => {
          void queryClient.invalidateQueries({ queryKey: ['notifications'] });
          void queryClient.invalidateQueries({ queryKey: ['notifications-unread-count'] });
        })
        .catch(() => {});
    }
  };

  return (
    <>
      <Dialog
        isOpen={open}
        onClose={handleRequestClose}
        showCloseButton={false}
        className="!max-w-[760px] min-[1680px]:!max-w-[880px] rounded-[14px] min-[1680px]:rounded-[16px] border-[#E2E8F0] shadow-[0_24px_64px_rgba(1,16,16,0.22)]"
      >
        <AdminSettingsModalInner
          key={initialTab}
          initialTab={initialTab}
          onClose={handleRequestClose}
          onSuccessAlert={handleSuccessAlert}
          onConfigSaved={(summary) => {
            pendingConfigRef.current = summary;
          }}
        />
      </Dialog>

      {floatingSuccess &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className={cn(
              'fixed top-3.5 md:top-4 -translate-x-1/2 z-[210] w-auto max-w-[90%] sm:min-w-[340px] pointer-events-auto animate-in fade-in slide-in-from-top-3 duration-200',
              isSidebarOpen
                ? 'left-1/2 lg:left-[calc(50%+118px)] min-[1680px]:left-[calc(50%+130px)]'
                : 'left-1/2 lg:left-[calc(50%+34px)] min-[1680px]:left-[calc(50%+36px)]',
            )}
          >
            <Alert size="sm" variant="success" onClose={() => setFloatingSuccess(null)} className="shadow-md">
              {floatingSuccess}
            </Alert>
          </div>,
          document.body,
        )}
    </>
  );
}

export default AdminSettingsModal;
