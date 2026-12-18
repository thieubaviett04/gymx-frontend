'use client';

import React, { useRef, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Loader2 } from 'lucide-react';
import userService, { type MyUserProfile } from '@/lib/api/modules/userService';
import { useAuthStore } from '@/lib/store/authStore';
import {
  DatePicker,
  FolderOpenIcon,
  Input,
  PopCameraIcon,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui';
import { getMediaUrl } from '@/lib/utils/media-url';
import { getErrorMessage } from '@/lib/utils/error-helper';
import { formatDate } from '@/lib/utils/formatters';
import { cn } from '@/lib/utils';

export interface SettingsFeedback {
  type: 'success' | 'error';
  message: string;
}

export const SYSTEM_INPUT_CLASS =
  'bg-slate-50 border-slate-200 focus:bg-white focus:border-[#064343] focus:ring-1 focus:ring-[#064343] text-[13px] min-[1680px]:text-[14px]';

export const SYSTEM_INPUT_CONTAINER_CLASS = 'gap-1.5 min-[1680px]:gap-2';

export const SYSTEM_INPUT_LABEL_CLASS =
  'text-[12px] min-[1680px]:text-[13px] font-medium leading-[16px] min-[1680px]:leading-[18px] text-[#202939]';

function formatRoleLabel(role: string): string {
  switch (role.trim().toUpperCase()) {
    case 'ADMIN':
      return 'Quản trị viên';
    case 'RECEPTIONIST':
      return 'Lễ tân';
    case 'TRAINER':
      return 'Huấn luyện viên';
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

interface ProfileSettingsSectionProps {
  profile?: MyUserProfile;
  onFeedback: (fb: SettingsFeedback | null) => void;
  onSuccess: (message: string) => void;
  onCancel: () => void;
}

export function ProfileSettingsSection({
  profile,
  onFeedback,
  onSuccess,
  onCancel,
}: ProfileSettingsSectionProps) {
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
  const [nationalId, setNationalId] = useState(profile?.employeeInfo?.nationalId || '');
  const [failedAvatarSrc, setFailedAvatarSrc] = useState<string | null>(null);
  const [errors, setErrors] = useState<{
    fullName?: string;
    phoneNumber?: string;
    dateOfBirth?: string;
    address?: string;
    nationalId?: string;
  }>({});

  const clearAllErrors = () => {
    if (Object.keys(errors).length > 0) setErrors({});
  };

  const updateProfileMutation = useMutation({
    mutationFn: async (vars: {
      userPayload: Parameters<typeof userService.updateMyProfile>[0];
      nationalIdPayload?: string | null;
      shouldUpdateEmployee: boolean;
    }) => {
      const res = await userService.updateMyProfile(vars.userPayload);
      if (vars.shouldUpdateEmployee) {
        await userService.updateMyEmployeeProfile({ nationalId: vars.nationalIdPayload ?? null });
      }
      return res;
    },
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
  const displayAvatarSrc = displayAvatar ? getMediaUrl(displayAvatar) : null;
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

    const trimmedNationalId = nationalId.replace(/\s+/g, '').trim();
    if (profile?.employeeInfo && trimmedNationalId && !/^\d{9,12}$/.test(trimmedNationalId)) {
      nextErrors.nationalId = 'Số CCCD / CMND phải gồm 9 đến 12 chữ số.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    const initialNationalId = (profile?.employeeInfo?.nationalId || '').trim();
    const shouldUpdateEmployee =
      Boolean(profile?.employeeInfo) && trimmedNationalId !== initialNationalId;

    setErrors({});
    updateProfileMutation.mutate({
      userPayload: {
        fullName: trimmedName,
        phoneNumber: cleanPhone || null,
        gender: gender || null,
        dateOfBirth: dateOfBirth || null,
        address: trimmedAddress || null,
      },
      nationalIdPayload: trimmedNationalId || null,
      shouldUpdateEmployee,
    });
  };

  return (
    <form noValidate onSubmit={handleSubmit} className="flex-1 flex flex-col justify-between gap-4 min-[1680px]:gap-6 font-sans">
      <div className="space-y-4 min-[1680px]:space-y-5">
        <div className="pb-3.5 min-[1680px]:pb-4 border-b border-[#F1F5F9] flex items-center gap-3.5 min-[1680px]:gap-4">
          <div className="relative shrink-0">
            <div className="relative w-14 h-14 min-[1680px]:w-16 min-[1680px]:h-16 rounded-full overflow-hidden bg-[#064343] text-white flex items-center justify-center font-heading font-bold text-[14px] min-[1680px]:text-[16px] ring-2 ring-[#E2E8F0] shadow-xs">
              <span>{initials}</span>
              {displayAvatarSrc && failedAvatarSrc !== displayAvatarSrc && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  key={displayAvatarSrc}
                  src={displayAvatarSrc}
                  alt={displayName}
                  onError={() => setFailedAvatarSrc(displayAvatarSrc)}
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

          {profile?.employeeInfo && (
            <>
              <Input
                id="profile-national-id"
                label="Số CCCD / CMND"
                value={nationalId}
                error={errors.nationalId}
                onFocus={clearAllErrors}
                onPointerDown={clearAllErrors}
                onChange={(e) => {
                  setNationalId(e.target.value);
                  if (errors.nationalId) setErrors((prev) => ({ ...prev, nationalId: undefined }));
                }}
                placeholder="Nhập 9–12 chữ số..."
                containerClassName={SYSTEM_INPUT_CONTAINER_CLASS}
                labelClassName={SYSTEM_INPUT_LABEL_CLASS}
                className={cn(
                  'h-[38px] min-[1680px]:h-[42px]',
                  errors.nationalId ? 'bg-[#FFF5F5] text-[13px] min-[1680px]:text-[14px]' : SYSTEM_INPUT_CLASS,
                )}
              />

              <Input
                id="profile-employee-code"
                label="Mã nhân viên"
                value={profile.employeeInfo.employeeCode || '—'}
                readOnly
                tabIndex={-1}
                containerClassName={SYSTEM_INPUT_CONTAINER_CLASS}
                labelClassName={SYSTEM_INPUT_LABEL_CLASS}
                className="h-[38px] min-[1680px]:h-[42px] text-[13px] min-[1680px]:text-[14px] bg-slate-50 border-slate-200 text-[#475569] cursor-not-allowed focus:bg-slate-50 focus:border-slate-200 focus:ring-0 hover:border-slate-200"
              />

              <Input
                id="profile-hired-at"
                label="Ngày vào làm"
                value={profile.employeeInfo.hiredAt ? formatDate(profile.employeeInfo.hiredAt) : '—'}
                readOnly
                tabIndex={-1}
                containerClassName={SYSTEM_INPUT_CONTAINER_CLASS}
                labelClassName={SYSTEM_INPUT_LABEL_CLASS}
                className="h-[38px] min-[1680px]:h-[42px] text-[13px] min-[1680px]:text-[14px] bg-slate-50 border-slate-200 text-[#475569] cursor-not-allowed focus:bg-slate-50 focus:border-slate-200 focus:ring-0 hover:border-slate-200"
              />
            </>
          )}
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
