'use client';

import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Loader2, X } from 'lucide-react';
import userService, { type MyUserProfile } from '@/lib/api/modules/userService';
import notificationService from '@/lib/api/modules/notificationService';
import { useAuthStore } from '@/lib/store/authStore';
import { useUiStore } from '@/lib/store/uiStore';
import {
  useSettingsStore,
  playNotificationChime,
  type ToastNotificationCategory,
} from '@/lib/store/settingsStore';
import {
  Alert,
  DatePicker,
  Dialog,
  FolderOpenIcon,
  Input,
  PopCameraIcon,
  PopNotificationIcon,
  PopPaperPlaneIcon,
  PopSettingsMinimalIcon,
  PopUndoIcon,
  ProfileOctagonIcon,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  ShieldSecurityIcon,
  Switch,
} from '@/components/ui';
import { getMediaUrl } from '@/lib/utils/media-url';
import { getErrorMessage } from '@/lib/utils/error-helper';
import { cn } from '@/lib/utils';

export type SettingsModalTab = 'profile' | 'security' | 'notifications' | 'workspace';

type CategoryId = 'account' | 'security' | 'notifications' | 'workspace';

interface AdminSettingsModalProps {
  open: boolean;
  initialTab?: SettingsModalTab;
  onClose: () => void;
}

const CATEGORIES: Array<{
  id: CategoryId;
  label: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    id: 'account',
    label: 'Thông tin tài khoản',
    description: 'Cập nhật họ tên, ảnh đại diện, số điện thoại, ngày sinh và địa chỉ liên hệ.',
    icon: ProfileOctagonIcon,
  },
  {
    id: 'security',
    label: 'Bảo mật & Mật khẩu',
    description: 'Thay đổi mật khẩu đăng nhập định kỳ để bảo vệ tài khoản quản trị.',
    icon: ShieldSecurityIcon,
  },
  {
    id: 'notifications',
    label: 'Thông báo thời gian thực',
    description: 'Cài đặt âm thanh và kiểm thử nhận thông báo.',
    icon: PopNotificationIcon,
  },
  {
    id: 'workspace',
    label: 'Vận hành & Thu ngân',
    description: 'Cài đặt thuế VAT mặc định khi thu tiền.',
    icon: PopSettingsMinimalIcon,
  },
];

const NOTIFICATION_CATEGORY_ITEMS: Array<{
  key: ToastNotificationCategory;
  label: string;
  desc: string;
}> = [
  { key: 'PAYMENT', label: 'Thanh toán & POS', desc: 'Đơn vé ngày, VietQR, thu chi và thanh toán hợp đồng' },
  { key: 'SCHEDULE', label: 'Lịch trực & Ca làm', desc: 'Đăng ký ca, duyệt lịch, đổi ca hoặc hủy ca nhân sự' },
  { key: 'DOCUMENT', label: 'Hợp đồng & Phiếu', desc: 'Gia hạn, bảo lưu, chuyển nhượng và hủy hợp đồng' },
  { key: 'PAYROLL', label: 'Lương, KPI & Vi phạm', desc: 'Chốt kỳ lương, thưởng KPI và biên bản vi phạm' },
  { key: 'SYSTEM', label: 'Nhân sự & Hệ thống', desc: 'Tài khoản mới, cập nhật hồ sơ và dữ liệu FaceID' },
];

const SYSTEM_INPUT_CLASS =
  'bg-slate-50 border-slate-200 focus:bg-white focus:border-[#064343] focus:ring-1 focus:ring-[#064343] text-[13px] min-[1680px]:text-[14px]';

const SYSTEM_INPUT_CONTAINER_CLASS = 'gap-1.5 min-[1680px]:gap-2';

const SYSTEM_INPUT_LABEL_CLASS =
  'text-[12px] min-[1680px]:text-[13px] font-medium leading-[16px] min-[1680px]:leading-[18px] text-[#202939]';

const PASSWORD_RULES = [
  { id: 'len', label: 'Tối thiểu 8 ký tự', test: (v: string) => v.length >= 8 },
  { id: 'upper', label: 'Có ít nhất 1 chữ hoa (A-Z)', test: (v: string) => /[A-Z]/.test(v) },
  { id: 'lower', label: 'Có ít nhất 1 chữ thường (a-z)', test: (v: string) => /[a-z]/.test(v) },
  { id: 'num', label: 'Có ít nhất 1 chữ số (0-9)', test: (v: string) => /\d/.test(v) },
  { id: 'special', label: 'Có ít nhất 1 ký tự đặc biệt', test: (v: string) => /[^A-Za-z0-9]/.test(v) },
];

function formatRoleLabel(role: string): string {
  switch (role.trim().toUpperCase()) {
    case 'ADMIN':
      return 'Quản trị viên';
    case 'RECEPTIONIST':
      return 'Lễ tân';
    case 'TRAINER':
      return 'HLV (PT)';
    case 'MEMBER':
      return 'Hội viên';
    default:
      return role;
  }
}

function normalizeGenderValue(gender?: string | null): string {
  const raw = (gender || '').trim().toUpperCase();
  if (raw === 'NAM' || raw === 'MALE') return 'MALE';
  if (raw === 'NỮ' || raw === 'FEMALE') return 'FEMALE';
  if (raw === 'KHÁC' || raw === 'OTHER') return 'OTHER';
  return '';
}

function mapInitialState(initialTab: SettingsModalTab): CategoryId {
  switch (initialTab) {
    case 'security':
      return 'security';
    case 'notifications':
      return 'notifications';
    case 'workspace':
      return 'workspace';
    case 'profile':
    default:
      return 'account';
  }
}

function ProfileInfoDetail({
  profile,
  onFeedback,
  onSuccess,
  onCancel,
}: {
  profile?: MyUserProfile;
  onFeedback: (fb: { type: 'success' | 'error'; message: string } | null) => void;
  onSuccess: (message: string) => void;
  onCancel: () => void;
}) {
  const queryClient = useQueryClient();
  const { user, updateUser } = useAuthStore();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [fullName, setFullName] = useState(profile?.fullName || '');
  const [phoneNumber, setPhoneNumber] = useState(profile?.phoneNumber || '');
  const [gender, setGender] = useState(normalizeGenderValue(profile?.gender));
  const [dateOfBirth, setDateOfBirth] = useState(
    profile?.dateOfBirth ? profile.dateOfBirth.slice(0, 10) : '',
  );
  const [address, setAddress] = useState(profile?.address || '');
  const [errors, setErrors] = useState<{
    fullName?: string;
    phoneNumber?: string;
    dateOfBirth?: string;
    address?: string;
  }>({});

  const clearAllErrors = () => {
    if (Object.keys(errors).length > 0) setErrors({});
  };

  const updateProfileMutation = useMutation({
    mutationFn: userService.updateMyProfile,
    onSuccess: (res) => {
      updateUser({ fullName: res.data.fullName, avatarUrl: res.data.avatarUrl });
      void queryClient.invalidateQueries({ queryKey: ['my-user-profile'] });
      void queryClient.invalidateQueries({ queryKey: ['notifications'] });
      void queryClient.invalidateQueries({ queryKey: ['notifications-unread-count'] });
      onSuccess(res.message || 'Cập nhật thông tin tài khoản thành công.');
    },
    onError: (err) => {
      onFeedback({
        type: 'error',
        message: getErrorMessage(err) || 'Không thể cập nhật thông tin tài khoản.',
      });
    },
  });

  const uploadAvatarMutation = useMutation({
    mutationFn: userService.uploadAvatar,
    onSuccess: (res) => {
      if (res.avatarUrl) {
        updateUser({ avatarUrl: res.avatarUrl });
      }
      void queryClient.invalidateQueries({ queryKey: ['my-user-profile'] });
      void queryClient.invalidateQueries({ queryKey: ['notifications'] });
      void queryClient.invalidateQueries({ queryKey: ['notifications-unread-count'] });
      onSuccess(res.message || 'Cập nhật ảnh đại diện thành công.');
    },
    onError: (err) => {
      onFeedback({
        type: 'error',
        message: getErrorMessage(err) || 'Tải ảnh đại diện thất bại.',
      });
    },
  });

  const displayAvatar = profile?.avatarUrl ?? user?.avatarUrl;
  const displayName = profile?.fullName || user?.fullName || 'Quản trị viên';
  const displayEmail = profile?.email || user?.email || 'admin@gymx.vn';
  const displayRoles = profile?.roles?.length ? profile.roles : user?.roles || ['ADMIN'];
  const initials =
    displayName
      .trim()
      .split(' ')
      .filter(Boolean)
      .slice(-2)
      .map((w) => w[0].toUpperCase())
      .join('') || 'AD';

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      onFeedback({ type: 'error', message: 'Vui lòng chọn tệp hình ảnh (.jpg, .png, .webp).' });
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      onFeedback({ type: 'error', message: 'Dung lượng ảnh đại diện không vượt quá 5MB.' });
      return;
    }

    onFeedback(null);
    uploadAvatarMutation.mutate(file);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onFeedback(null);

    const nextErrors: typeof errors = {};
    const trimmedName = fullName.trim();
    const cleanPhone = phoneNumber.replace(/\s+/g, '').trim();
    const trimmedAddress = address.trim();

    if (!trimmedName) {
      nextErrors.fullName = 'Vui lòng nhập họ và tên.';
    } else if (trimmedName.length < 2) {
      nextErrors.fullName = 'Họ và tên phải có ít nhất 2 ký tự.';
    } else if (trimmedName.length > 100) {
      nextErrors.fullName = 'Họ và tên không được vượt quá 100 ký tự.';
    }

    if (cleanPhone && !/^(0|\+84)(3|5|7|8|9)\d{8}$/.test(cleanPhone)) {
      nextErrors.phoneNumber = 'Số điện thoại không đúng định dạng (VD: 0987654321).';
    }

    if (dateOfBirth) {
      const dob = new Date(`${dateOfBirth}T00:00:00`);
      const today = new Date();
      today.setHours(23, 59, 59, 999);
      if (Number.isNaN(dob.getTime()) || dob > today || dob.getFullYear() < 1900) {
        nextErrors.dateOfBirth = 'Ngày sinh không hợp lệ hoặc vượt quá ngày hiện tại.';
      }
    }

    if (trimmedAddress.length > 255) {
      nextErrors.address = 'Địa chỉ liên hệ không được vượt quá 255 ký tự.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    updateProfileMutation.mutate({
      fullName: trimmedName,
      phoneNumber: cleanPhone || null,
      gender: gender || null,
      dateOfBirth: dateOfBirth || null,
      address: trimmedAddress || null,
    });
  };

  return (
    <form noValidate onSubmit={handleSubmit} className="flex-1 flex flex-col justify-between gap-4 min-[1680px]:gap-6 font-sans">
      <div className="space-y-4 min-[1680px]:space-y-5">
        {/* Khối trên: Ảnh đại diện & Vai trò bên trái */}
        <div className="pb-3.5 min-[1680px]:pb-4 border-b border-[#F1F5F9] flex items-center gap-3.5 min-[1680px]:gap-4">
          <div className="relative shrink-0">
            <div className="relative w-14 h-14 min-[1680px]:w-16 min-[1680px]:h-16 rounded-full overflow-hidden bg-[#064343] text-white flex items-center justify-center font-heading font-bold text-[14px] min-[1680px]:text-[16px] ring-2 ring-[#E2E8F0] shadow-xs">
              <span>{initials}</span>
              {displayAvatar && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={getMediaUrl(displayAvatar)}
                  alt={displayName}
                  onError={(e) => {
                    (e.target as HTMLElement).style.display = 'none';
                  }}
                  className="absolute inset-0 w-full h-full object-cover"
                />
              )}
            </div>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploadAvatarMutation.isPending}
              className="absolute -bottom-1 -right-1 w-6 h-6 min-[1680px]:w-7 min-[1680px]:h-7 rounded-full bg-[#064343] hover:bg-[#053737] text-white border-2 border-white shadow-xs flex items-center justify-center transition-colors cursor-pointer disabled:opacity-60"
              title="Thay ảnh đại diện"
              aria-label="Thay ảnh đại diện"
            >
              {uploadAvatarMutation.isPending ? (
                <Loader2 className="w-3 h-3 min-[1680px]:w-3.5 min-[1680px]:h-3.5 animate-spin text-white" />
              ) : (
                <PopCameraIcon size={13} className="w-3 h-3 min-[1680px]:w-3.5 min-[1680px]:h-3.5 text-white" />
              )}
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={handleAvatarChange}
              className="hidden"
            />
          </div>

          <div className="flex items-center gap-1.5 text-[12.5px] min-[1680px]:text-[13.5px]">
            <span className="font-sans font-normal text-[#64748B]">Vai trò:</span>
            <span className="font-sans font-medium text-[#011010]">
              {displayRoles.map(formatRoleLabel).join(', ')}
            </span>
          </div>
        </div>

        {/* Khối nhập liệu — Layout 2 cột x 3 hàng chuẩn component Input hệ thống */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 min-[1680px]:gap-x-5 gap-y-3 min-[1680px]:gap-y-4">
          <Input
            id="profile-fullname"
            label="Họ và tên"
            required
            value={fullName}
            error={errors.fullName}
            onFocus={clearAllErrors}
            onPointerDown={clearAllErrors}
            onChange={(e) => {
              setFullName(e.target.value);
              if (errors.fullName) setErrors((prev) => ({ ...prev, fullName: undefined }));
            }}
            placeholder="Nhập họ và tên"
            containerClassName={SYSTEM_INPUT_CONTAINER_CLASS}
            labelClassName={SYSTEM_INPUT_LABEL_CLASS}
            className={cn('h-[38px] min-[1680px]:h-[42px]', errors.fullName ? 'bg-[#FFF5F5] text-[13px] min-[1680px]:text-[14px]' : SYSTEM_INPUT_CLASS)}
          />

          <Input
            id="profile-email"
            label="Email đăng nhập"
            type="email"
            value={displayEmail}
            readOnly
            tabIndex={-1}
            containerClassName={SYSTEM_INPUT_CONTAINER_CLASS}
            labelClassName={SYSTEM_INPUT_LABEL_CLASS}
            className="h-[38px] min-[1680px]:h-[42px] text-[13px] min-[1680px]:text-[14px] bg-slate-50 border-slate-200 text-[#475569] cursor-not-allowed focus:bg-slate-50 focus:border-slate-200 focus:ring-0 hover:border-slate-200"
          />

          <Input
            id="profile-phone"
            label="Số điện thoại"
            type="tel"
            value={phoneNumber}
            error={errors.phoneNumber}
            onFocus={clearAllErrors}
            onPointerDown={clearAllErrors}
            onChange={(e) => {
              setPhoneNumber(e.target.value);
              if (errors.phoneNumber) setErrors((prev) => ({ ...prev, phoneNumber: undefined }));
            }}
            placeholder="09xx xxx xxx"
            containerClassName={SYSTEM_INPUT_CONTAINER_CLASS}
            labelClassName={SYSTEM_INPUT_LABEL_CLASS}
            className={cn('h-[38px] min-[1680px]:h-[42px]', errors.phoneNumber ? 'bg-[#FFF5F5] text-[13px] min-[1680px]:text-[14px]' : SYSTEM_INPUT_CLASS)}
          />

          <div className="flex flex-col gap-1.5 min-[1680px]:gap-2 w-full min-w-0">
            <label className={SYSTEM_INPUT_LABEL_CLASS}>Giới tính</label>
            <Select
              value={gender || 'UNSPECIFIED'}
              onValueChange={(v) => setGender(v === 'UNSPECIFIED' ? '' : v)}
            >
              <SelectTrigger
                onPointerDown={clearAllErrors}
                className="h-[38px] min-[1680px]:h-[42px] text-[13px] min-[1680px]:text-[14px] bg-slate-50 border-slate-200 focus:bg-white focus:border-[#064343] focus:ring-1 focus:ring-[#064343]"
              >
                <SelectValue placeholder="Chọn giới tính" />
              </SelectTrigger>
              <SelectContent className="z-[220] bg-white border-[#E2E8F0] shadow-lg rounded-lg">
                <SelectItem value="UNSPECIFIED">Chưa chọn</SelectItem>
                <SelectItem value="MALE">Nam</SelectItem>
                <SelectItem value="FEMALE">Nữ</SelectItem>
                <SelectItem value="OTHER">Khác</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="flex flex-col gap-1.5 min-[1680px]:gap-2 w-full min-w-0" onPointerDown={clearAllErrors}>
            <label
              className={cn(
                SYSTEM_INPUT_LABEL_CLASS,
                errors.dateOfBirth && 'text-danger',
              )}
            >
              Ngày sinh
            </label>
            <DatePicker
              value={dateOfBirth}
              onFocus={clearAllErrors}
              onChange={(val) => {
                setDateOfBirth(val);
                if (errors.dateOfBirth) setErrors((prev) => ({ ...prev, dateOfBirth: undefined }));
              }}
              hasError={Boolean(errors.dateOfBirth)}
              placeholder="Chọn ngày sinh"
              disabledDays={(date) => date > new Date()}
              className="h-[38px] min-[1680px]:h-[42px] text-[13px] min-[1680px]:text-[14px] bg-slate-50 border-slate-200"
            />
            {errors.dateOfBirth && (
              <p className="text-[11.5px] min-[1680px]:text-xs font-normal text-danger leading-tight mt-0.5">
                {errors.dateOfBirth}
              </p>
            )}
          </div>

          <Input
            id="profile-address"
            label="Địa chỉ liên hệ"
            value={address}
            error={errors.address}
            onFocus={clearAllErrors}
            onPointerDown={clearAllErrors}
            onChange={(e) => {
              setAddress(e.target.value);
              if (errors.address) setErrors((prev) => ({ ...prev, address: undefined }));
            }}
            placeholder="Nhập địa chỉ liên hệ..."
            containerClassName={SYSTEM_INPUT_CONTAINER_CLASS}
            labelClassName={SYSTEM_INPUT_LABEL_CLASS}
            className={cn('h-[38px] min-[1680px]:h-[42px]', errors.address ? 'bg-[#FFF5F5] text-[13px] min-[1680px]:text-[14px]' : SYSTEM_INPUT_CLASS)}
          />
        </div>
      </div>

      <div className="pt-3.5 min-[1680px]:pt-4 pb-1.5 min-[1680px]:pb-2 border-t border-[#F1F5F9] flex items-center justify-end gap-2.5 min-[1680px]:gap-3 mt-auto">
        <button
          type="button"
          onClick={onCancel}
          disabled={updateProfileMutation.isPending}
          className="h-[36px] min-[1680px]:h-[42px] px-4 min-[1680px]:px-5 bg-white hover:bg-slate-50 border border-[#E2E8F0] text-[#2F3D50] text-[12.5px] min-[1680px]:text-[14px] font-medium leading-[20px] rounded-[10px] shadow-2xs transition-all cursor-pointer inline-flex items-center justify-center active:scale-[0.98] disabled:opacity-50"
        >
          <span>Hủy bỏ</span>
        </button>

        <button
          type="submit"
          disabled={updateProfileMutation.isPending}
          className="h-[36px] min-[1680px]:h-[42px] px-4 min-[1680px]:px-5 bg-[#064343] hover:bg-[#053737] text-white text-[12.5px] min-[1680px]:text-[14px] font-medium leading-[20px] tracking-[0.01em] rounded-[10px] shadow-2xs transition-all cursor-pointer inline-flex items-center gap-1.5 min-[1680px]:gap-2 active:scale-[0.98] disabled:opacity-60 disabled:cursor-not-allowed"
        >
          {updateProfileMutation.isPending ? (
            <>
              <Loader2 className="w-4 h-4 min-[1680px]:w-5 min-[1680px]:h-5 animate-spin text-white" />
              <span>Đang lưu...</span>
            </>
          ) : (
            <>
              <FolderOpenIcon className="w-4 h-4 min-[1680px]:w-5 min-[1680px]:h-5 text-white" />
              <span>Lưu lại</span>
            </>
          )}
        </button>
      </div>
    </form>
  );
}

function ChangePasswordDetail({
  onFeedback,
  onSuccess,
  onCancel,
}: {
  onFeedback: (fb: { type: 'success' | 'error'; message: string } | null) => void;
  onSuccess: (message: string) => void;
  onCancel: () => void;
}) {
  const queryClient = useQueryClient();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errors, setErrors] = useState<{
    currentPassword?: string;
    newPassword?: string;
    confirmPassword?: string;
  }>({});

  const clearAllErrors = () => {
    if (Object.keys(errors).length > 0) setErrors({});
  };

  const changePasswordMutation = useMutation({
    mutationFn: userService.changePassword,
    onSuccess: (res) => {
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setErrors({});
      void queryClient.invalidateQueries({ queryKey: ['notifications'] });
      void queryClient.invalidateQueries({ queryKey: ['notifications-unread-count'] });
      onSuccess(res.message || 'Đổi mật khẩu thành công.');
    },
    onError: (err) => {
      const message = getErrorMessage(err) || 'Không thể đổi mật khẩu. Vui lòng kiểm tra lại.';
      if (message.toLowerCase().includes('mật khẩu hiện tại') || message.toLowerCase().includes('không đúng')) {
        setErrors((prev) => ({ ...prev, currentPassword: message }));
      } else {
        onFeedback({ type: 'error', message });
      }
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onFeedback(null);

    const nextErrors: typeof errors = {};

    if (!currentPassword) {
      nextErrors.currentPassword = 'Vui lòng nhập mật khẩu hiện tại.';
    }

    if (!newPassword) {
      nextErrors.newPassword = 'Vui lòng nhập mật khẩu mới.';
    } else {
      const failedRule = PASSWORD_RULES.find((r) => !r.test(newPassword));
      if (failedRule) {
        nextErrors.newPassword = `Mật khẩu mới cần có ${failedRule.label.toLowerCase()}.`;
      } else if (currentPassword && newPassword === currentPassword) {
        nextErrors.newPassword = 'Mật khẩu mới không được trùng mật khẩu hiện tại.';
      }
    }

    if (!confirmPassword) {
      nextErrors.confirmPassword = 'Vui lòng nhập lại mật khẩu mới.';
    } else if (newPassword && confirmPassword !== newPassword) {
      nextErrors.confirmPassword = 'Xác nhận mật khẩu mới không khớp.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    changePasswordMutation.mutate({
      currentPassword,
      newPassword,
      confirmPassword,
    });
  };

  return (
    <form noValidate onSubmit={handleSubmit} className="flex-1 flex flex-col justify-between gap-4 min-[1680px]:gap-6 font-sans">
      <div className="space-y-3.5 min-[1680px]:space-y-5">
        <Input
          id="current-password"
          label="Mật khẩu hiện tại"
          required
          type="password"
          autoComplete="new-password"
          showPasswordToggle
          value={currentPassword}
          error={errors.currentPassword}
          onFocus={clearAllErrors}
          onPointerDown={clearAllErrors}
          onChange={(e) => {
            setCurrentPassword(e.target.value);
            if (errors.currentPassword) setErrors((prev) => ({ ...prev, currentPassword: undefined }));
          }}
          placeholder="Nhập mật khẩu hiện tại"
          containerClassName={SYSTEM_INPUT_CONTAINER_CLASS}
          labelClassName={SYSTEM_INPUT_LABEL_CLASS}
          className={cn('h-[38px] min-[1680px]:h-[42px]', errors.currentPassword ? 'bg-[#FFF5F5] text-[13px] min-[1680px]:text-[14px]' : SYSTEM_INPUT_CLASS)}
        />

        <Input
          id="new-password"
          label="Mật khẩu mới"
          required
          type="password"
          autoComplete="new-password"
          showPasswordToggle
          value={newPassword}
          error={errors.newPassword}
          onFocus={clearAllErrors}
          onPointerDown={clearAllErrors}
          onChange={(e) => {
            setNewPassword(e.target.value);
            if (errors.newPassword) setErrors((prev) => ({ ...prev, newPassword: undefined }));
          }}
          placeholder="Nhập mật khẩu mới"
          containerClassName={SYSTEM_INPUT_CONTAINER_CLASS}
          labelClassName={SYSTEM_INPUT_LABEL_CLASS}
          className={cn('h-[38px] min-[1680px]:h-[42px]', errors.newPassword ? 'bg-[#FFF5F5] text-[13px] min-[1680px]:text-[14px]' : SYSTEM_INPUT_CLASS)}
        />

        <Input
          id="confirm-password"
          label="Xác nhận mật khẩu mới"
          required
          type="password"
          autoComplete="new-password"
          showPasswordToggle
          value={confirmPassword}
          error={errors.confirmPassword}
          onFocus={clearAllErrors}
          onPointerDown={clearAllErrors}
          onChange={(e) => {
            setConfirmPassword(e.target.value);
            if (errors.confirmPassword) setErrors((prev) => ({ ...prev, confirmPassword: undefined }));
          }}
          placeholder="Nhập lại mật khẩu mới"
          containerClassName={SYSTEM_INPUT_CONTAINER_CLASS}
          labelClassName={SYSTEM_INPUT_LABEL_CLASS}
          className={cn('h-[38px] min-[1680px]:h-[42px]', errors.confirmPassword ? 'bg-[#FFF5F5] text-[13px] min-[1680px]:text-[14px]' : SYSTEM_INPUT_CLASS)}
        />
      </div>

      <div className="pt-3.5 min-[1680px]:pt-4 pb-1.5 min-[1680px]:pb-2 border-t border-[#F1F5F9] flex items-center justify-end gap-2.5 min-[1680px]:gap-3 mt-auto">
        <button
          type="button"
          onClick={onCancel}
          disabled={changePasswordMutation.isPending}
          className="h-[36px] min-[1680px]:h-[42px] px-4 min-[1680px]:px-5 bg-white hover:bg-slate-50 border border-[#E2E8F0] text-[#2F3D50] text-[12.5px] min-[1680px]:text-[14px] font-medium leading-[20px] rounded-[10px] shadow-2xs transition-all cursor-pointer inline-flex items-center justify-center active:scale-[0.98] disabled:opacity-50"
        >
          <span>Hủy bỏ</span>
        </button>

        <button
          type="submit"
          disabled={changePasswordMutation.isPending}
          className="h-[36px] min-[1680px]:h-[42px] px-4 min-[1680px]:px-5 bg-[#064343] text-white text-[12.5px] min-[1680px]:text-[14px] font-medium leading-[20px] tracking-[0.01em] rounded-[10px] shadow-2xs cursor-pointer inline-flex items-center gap-1.5 min-[1680px]:gap-2 active:scale-[0.98] disabled:opacity-60 disabled:cursor-not-allowed"
        >
          {changePasswordMutation.isPending ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin text-white" />
              <span>Đang cập nhật...</span>
            </>
          ) : (
            <>
              <ShieldSecurityIcon className="w-4 h-4" color="#FFFFFF" />
              <span>Cập nhật mật khẩu</span>
            </>
          )}
        </button>
      </div>
    </form>
  );
}

function AdminSettingsModalInner({
  initialTab,
  onClose,
  onSuccessAlert,
  onConfigSaved,
}: {
  initialTab: SettingsModalTab;
  onClose: () => void;
  onSuccessAlert: (message: string) => void;
  onConfigSaved: (summary: { alertMessage: string; notifTitle: string; notifContent: string }) => void;
}) {
  const initialCategory = mapInitialState(initialTab);
  const {
    soundEnabled,
    enabledToastTypes,
    posDefaultApplyVat,
    posDefaultVatPercent,
    setSoundEnabled,
    toggleToastType,
    setPosVatDefaults,
    resetDefaults,
  } = useSettingsStore();

  const [activeCategory, setActiveCategory] = useState<CategoryId>(initialCategory);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(
    null,
  );

  const { data: profile, isLoading: isLoadingProfile } = useQuery({
    queryKey: ['my-user-profile'],
    queryFn: () => userService.getMyProfile(),
  });

  const testPushMutation = useMutation({
    mutationFn: () =>
      notificationService.sendTestNotification({
        title: 'Kiểm thử thông báo thời gian thực',
        content: 'Tín hiệu kết nối từ tài khoản quản trị hoạt động ổn định.',
        notificationType: 'SYSTEM',
      }),
    onSuccess: () => {
      if (soundEnabled && enabledToastTypes.includes('SYSTEM')) playNotificationChime();
      onSuccessAlert('Đã gửi thông báo thử nghiệm thành công.');
    },
    onError: (err) => {
      setFeedback({
        type: 'error',
        message: getErrorMessage(err) || 'Không thể gửi thông báo thử nghiệm.',
      });
    },
  });

  const currentCategory = CATEGORIES.find((c) => c.id === activeCategory) ?? CATEGORIES[0];

  const profileFormKey = profile
    ? `${profile.id}-${profile.fullName}-${profile.phoneNumber ?? ''}-${profile.gender ?? ''}-${profile.dateOfBirth ?? ''}-${profile.address ?? ''}`
    : 'loading';

  return (
    <div className="flex flex-col sm:flex-row h-[88vh] sm:h-[min(540px,86vh)] min-[1680px]:h-[min(600px,86vh)] w-full bg-white text-[#011010] font-sans overflow-hidden">
      {/* Cột trái: Danh mục Cài đặt */}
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
          {CATEGORIES.map((cat) => {
            const Icon = cat.icon;
            const isSelected = activeCategory === cat.id;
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

      {/* Cột phải: Nội dung chi tiết */}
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
          {feedback && (
            <Alert
              size="sm"
              variant={feedback.type === 'success' ? 'success' : 'danger'}
              onClose={() => setFeedback(null)}
            >
              {feedback.message}
            </Alert>
          )}

          {/* Mục 1: Thông tin tài khoản */}
          {activeCategory === 'account' &&
            (isLoadingProfile ? (
              <div className="h-60 flex flex-col items-center justify-center gap-2 text-[#64748B]">
                <Loader2 className="w-6 h-6 animate-spin text-[#064343]" />
                <span className="text-[13px]">Đang tải hồ sơ tài khoản...</span>
              </div>
            ) : (
              <ProfileInfoDetail
                key={profileFormKey}
                profile={profile}
                onFeedback={setFeedback}
                onSuccess={onSuccessAlert}
                onCancel={onClose}
              />
            ))}

          {/* Mục 2: Bảo mật & Mật khẩu */}
          {activeCategory === 'security' && (
            <ChangePasswordDetail
              onFeedback={setFeedback}
              onSuccess={onSuccessAlert}
              onCancel={onClose}
            />
          )}

          {/* Mục 2: Thông báo thời gian thực */}
          {activeCategory === 'notifications' && (
            <div className="flex-1 flex flex-col gap-4 min-[1680px]:gap-5">
              <div className="rounded-[12px] border border-[#E2E8F0] bg-white p-3.5 min-[1680px]:p-4 flex items-center justify-between gap-3.5 min-[1680px]:gap-4">
                <div>
                  <p className="text-[12.5px] min-[1680px]:text-[13.5px] font-semibold text-[#011010]">
                    Âm thanh báo hiệu
                  </p>
                  <p className="text-[11.5px] min-[1680px]:text-[12.5px] text-[#64748B] mt-0.5">
                    Bật chuông báo khi có thông báo mới từ các nhóm chức năng bên dưới
                  </p>
                </div>
                <Switch
                  checked={soundEnabled}
                  onCheckedChange={(checked) => {
                    setSoundEnabled(checked);
                    if (checked) playNotificationChime();
                    onConfigSaved({
                      alertMessage: checked
                        ? 'Đã bật âm thanh thông báo thời gian thực.'
                        : 'Đã tắt âm thanh thông báo thời gian thực.',
                      notifTitle: 'Cập nhật cấu hình thông báo',
                      notifContent: checked
                        ? 'Quản trị viên đã bật âm thanh báo hiệu thông báo.'
                        : 'Quản trị viên đã tắt âm thanh báo hiệu thông báo.',
                    });
                  }}
                />
              </div>

              <div className="space-y-1.5 min-[1680px]:space-y-2">
                <h4 className="font-heading text-[12px] min-[1680px]:text-[13px] font-bold text-[#011010] uppercase tracking-wide">
                  Nhóm chức năng nhận báo hiệu
                </h4>
                <div
                  className={cn(
                    'divide-y divide-[#E2E8F0]/70 rounded-[12px] border border-[#E2E8F0] transition-opacity',
                    soundEnabled ? 'bg-white' : 'bg-[#F8FAFC]/70 opacity-75',
                  )}
                >
                  {NOTIFICATION_CATEGORY_ITEMS.map((item) => {
                    const enabled = enabledToastTypes.includes(item.key);
                    return (
                      <div key={item.key} className="px-3.5 min-[1680px]:px-4 py-2.5 min-[1680px]:py-3 flex items-center justify-between gap-3">
                        <div>
                          <p className="text-[12.5px] min-[1680px]:text-[13.5px] font-semibold text-[#011010]">{item.label}</p>
                          <p className="text-[11.5px] min-[1680px]:text-[12px] text-[#64748B] mt-0.5">{item.desc}</p>
                        </div>
                        <Switch
                          checked={soundEnabled && enabled}
                          disabled={!soundEnabled}
                          onCheckedChange={() => {
                            toggleToastType(item.key);
                            onConfigSaved({
                              alertMessage: 'Đã cập nhật nhóm chức năng nhận thông báo.',
                              notifTitle: 'Cập nhật cấu hình thông báo',
                              notifContent: `Quản trị viên đã điều chỉnh nhóm thông báo "${item.label}".`,
                            });
                          }}
                        />
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="p-3.5 min-[1680px]:p-4 rounded-[12px] bg-[#F0F5F5] flex flex-wrap items-center justify-between gap-3.5 min-[1680px]:gap-4">
                <div>
                  <p className="font-heading text-[12.5px] min-[1680px]:text-[13.5px] font-bold text-[#011010]">
                    Kiểm tra thông báo
                  </p>
                  <p className="text-[11.5px] min-[1680px]:text-[12.5px] text-[#475569] mt-0.5">
                    Gửi thông báo thử nghiệm tới tài khoản và chuông báo.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={testPushMutation.isPending}
                  onClick={() => testPushMutation.mutate()}
                  className="h-[34px] min-[1680px]:h-[38px] px-3.5 min-[1680px]:px-4 rounded-[8px] bg-[#064343] text-white text-[12.5px] min-[1680px]:text-[13px] font-medium shadow-xs cursor-pointer inline-flex items-center gap-1.5 min-[1680px]:gap-2 active:scale-[0.98] disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {testPushMutation.isPending ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-white" />
                  ) : (
                    <PopPaperPlaneIcon
                      size={14}
                      stroke="currentColor"
                      strokeWidth={0.25}
                      className="w-3.5 h-3.5 text-white"
                    />
                  )}
                  <span>Gửi kiểm thử</span>
                </button>
              </div>
            </div>
          )}

          {/* Mục 3: Vận hành & Thu ngân */}
          {activeCategory === 'workspace' && (
            <div className="flex-1 flex flex-col justify-between gap-4 min-[1680px]:gap-6">
              <div className="rounded-[12px] border border-[#E2E8F0] bg-white p-3.5 min-[1680px]:p-4 space-y-3.5 min-[1680px]:space-y-4">
                <div className="flex items-center justify-between gap-3.5 min-[1680px]:gap-4">
                  <div>
                    <p className="text-[12.5px] min-[1680px]:text-[13.5px] font-semibold text-[#011010]">
                      Áp dụng VAT mặc định
                    </p>
                    <p className="text-[11.5px] min-[1680px]:text-[12.5px] text-[#64748B] mt-0.5">
                      Tự động bật VAT tại quầy POS và phiếu hợp đồng
                    </p>
                  </div>
                  <Switch
                    checked={posDefaultApplyVat}
                    onCheckedChange={(checked) => {
                      setPosVatDefaults(checked, posDefaultVatPercent);
                      setFeedback({ type: 'success', message: 'Đã lưu cấu hình VAT.' });
                      onConfigSaved({
                        alertMessage: `Đã lưu cấu hình VAT mặc định (${checked ? 'Bật' : 'Tắt'} - ${posDefaultVatPercent}%).`,
                        notifTitle: 'Cập nhật cấu hình thu ngân',
                        notifContent: `Quản trị viên đã ${checked ? 'bật' : 'tắt'} áp dụng VAT mặc định (${posDefaultVatPercent}%) tại POS và hợp đồng.`,
                      });
                    }}
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2.5 min-[1680px]:gap-3 pt-3 min-[1680px]:pt-3.5 border-t border-[#E2E8F0]/70">
                  <span className="text-[12.5px] min-[1680px]:text-[13px] font-medium text-[#202939]">Mức thuế VAT</span>
                  <div className="flex flex-wrap items-center gap-1.5 min-[1680px]:gap-2">
                    {[0, 5, 8, 10].map((pct) => {
                      const isActive = posDefaultVatPercent === pct;
                      return (
                        <button
                          key={pct}
                          type="button"
                          onClick={() => {
                            setPosVatDefaults(posDefaultApplyVat, pct);
                            setFeedback({ type: 'success', message: `Đã chọn mức VAT ${pct}%.` });
                            onConfigSaved({
                              alertMessage: `Đã lưu mức thuế VAT mặc định là ${pct}%.`,
                              notifTitle: 'Cập nhật mức thuế VAT',
                              notifContent: `Quản trị viên đã đặt mức thuế VAT mặc định thành ${pct}%.`,
                            });
                          }}
                          className={cn(
                            'h-[32px] min-[1680px]:h-[36px] min-w-[46px] min-[1680px]:min-w-[52px] px-3 min-[1680px]:px-3.5 rounded-[8px] text-[12.5px] min-[1680px]:text-[13px] font-medium border transition-colors cursor-pointer',
                            isActive
                              ? 'bg-[#064343] text-white border-[#064343]'
                              : 'bg-white text-[#202939] border-[#E2E8F0] hover:bg-slate-50',
                          )}
                        >
                          {pct}%
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="pt-3.5 min-[1680px]:pt-4 pb-1.5 min-[1680px]:pb-2 border-t border-[#F1F5F9] flex items-center justify-end gap-2.5 min-[1680px]:gap-3 mt-auto">
                <button
                  type="button"
                  onClick={() => {
                    resetDefaults();
                    setFeedback({ type: 'success', message: 'Đã đặt lại mặc định.' });
                    onConfigSaved({
                      alertMessage: 'Đã khôi phục cấu hình vận hành & thông báo về mặc định.',
                      notifTitle: 'Khôi phục cấu hình mặc định',
                      notifContent: 'Quản trị viên vừa đặt lại cấu hình thông báo và thuế VAT về giá trị mặc định.',
                    });
                  }}
                  className="h-[36px] min-[1680px]:h-[42px] px-4 min-[1680px]:px-5 bg-white hover:bg-slate-50 border border-[#E2E8F0] text-[#2F3D50] text-[12.5px] min-[1680px]:text-[14px] font-medium leading-[20px] rounded-[10px] shadow-2xs transition-all inline-flex items-center gap-1.5 min-[1680px]:gap-2 cursor-pointer active:scale-[0.98]"
                >
                  <PopUndoIcon size={15} className="w-[15px] h-[15px] text-[#64748B]" />
                  <span>Đặt lại mặc định</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

export function AdminSettingsModal({
  open,
  initialTab = 'profile',
  onClose,
}: AdminSettingsModalProps) {
  const queryClient = useQueryClient();
  const isSidebarOpen = useUiStore((s) => s.isSidebarOpen);
  const [floatingSuccess, setFloatingSuccess] = useState<string | null>(null);
  const pendingConfigRef = useRef<{
    alertMessage: string;
    notifTitle: string;
    notifContent: string;
  } | null>(null);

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
        .catch(() => {
          // Keep top-center alert visible even if push notification request fails
        });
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
            <Alert
              size="sm"
              variant="success"
              onClose={() => setFloatingSuccess(null)}
              className="shadow-md"
            >
              {floatingSuccess}
            </Alert>
          </div>,
          document.body,
        )}
    </>
  );
}

export default AdminSettingsModal;
