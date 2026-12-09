'use client';

import React, { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Loader2 } from 'lucide-react';
import userService from '@/lib/api/modules/userService';
import { Input, ShieldSecurityIcon } from '@/components/ui';
import { getErrorMessage } from '@/lib/utils/error-helper';
import { cn } from '@/lib/utils';
import {
  SYSTEM_INPUT_CLASS,
  SYSTEM_INPUT_CONTAINER_CLASS,
  SYSTEM_INPUT_LABEL_CLASS,
  type SettingsFeedback,
} from './ProfileSettingsSection';

const PASSWORD_RULES = [
  { id: 'len', label: 'Tối thiểu 8 ký tự', test: (v: string) => v.length >= 8 },
  { id: 'upper', label: 'Có ít nhất 1 chữ hoa (A-Z)', test: (v: string) => /[A-Z]/.test(v) },
  { id: 'lower', label: 'Có ít nhất 1 chữ thường (a-z)', test: (v: string) => /[a-z]/.test(v) },
  { id: 'num', label: 'Có ít nhất 1 chữ số (0-9)', test: (v: string) => /\d/.test(v) },
  { id: 'special', label: 'Có ít nhất 1 ký tự đặc biệt', test: (v: string) => /[^A-Za-z0-9]/.test(v) },
];

interface SecuritySettingsSectionProps {
  onFeedback: (fb: SettingsFeedback | null) => void;
  onSuccess: (message: string) => void;
  onCancel: () => void;
}

export function SecuritySettingsSection({
  onFeedback,
  onSuccess,
  onCancel,
}: SecuritySettingsSectionProps) {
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
