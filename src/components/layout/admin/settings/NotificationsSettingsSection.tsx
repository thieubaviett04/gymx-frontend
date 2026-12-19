'use client';

import React from 'react';
import { useMutation } from '@tanstack/react-query';
import { Loader2 } from 'lucide-react';
import notificationService from '@/lib/api/modules/notificationService';
import {
  useSettingsStore,
  playNotificationChime,
  type ToastNotificationCategory,
} from '@/lib/store/settingsStore';
import { useAuthStore } from '@/lib/store/authStore';
import { getAllowedNotificationTypes } from '@/lib/utils/notificationPermissions';
import { PopPaperPlaneIcon, Switch } from '@/components/ui';
import { getErrorMessage } from '@/lib/utils/error-helper';
import { cn } from '@/lib/utils';
import type { SettingsFeedback } from './ProfileSettingsSection';

export interface ConfigSavedSummary {
  alertMessage: string;
  notifTitle: string;
  notifContent: string;
}

const NOTIFICATION_CATEGORY_ITEMS: Array<{
  key: ToastNotificationCategory;
  label: string;
  desc: string;
  trainerLabel?: string;
  trainerDesc?: string;
}> = [
  { key: 'CONSULTATION', label: 'Tư vấn & Lịch hẹn', desc: 'Yêu cầu đặt lịch hẹn tư vấn mới từ khách hàng' },
  { key: 'PAYMENT', label: 'Thanh toán & POS', desc: 'Đơn vé ngày, VietQR, thu chi và thanh toán hợp đồng' },
  { key: 'SCHEDULE', label: 'Lịch trực & Ca làm', desc: 'Đăng ký ca, duyệt lịch, đổi ca hoặc hủy ca nhân sự' },
  {
    key: 'DOCUMENT',
    label: 'Hợp đồng & Phiếu',
    desc: 'Gia hạn, bảo lưu, chuyển nhượng, hủy hợp đồng và chứng chỉ',
    trainerLabel: 'Chứng chỉ & Hợp đồng PT',
    trainerDesc: 'Kết quả duyệt chứng chỉ hành nghề và phân công học viên PT',
  },
  { key: 'PAYROLL', label: 'Lương, KPI & Vi phạm', desc: 'Chốt kỳ lương, mở khóa phiếu lương, thưởng KPI và vi phạm' },
  { key: 'SYSTEM', label: 'Tài khoản & Hệ thống', desc: 'Cập nhật hồ sơ, bảo mật tài khoản và thông báo hệ thống' },
];

interface NotificationsSettingsSectionProps {
  onFeedback: (fb: SettingsFeedback | null) => void;
  onSuccessAlert: (message: string) => void;
  onConfigSaved: (summary: ConfigSavedSummary) => void;
}

export function NotificationsSettingsSection({
  onFeedback,
  onSuccessAlert,
  onConfigSaved,
}: NotificationsSettingsSectionProps) {
  const { user } = useAuthStore();
  const { soundEnabled, enabledToastTypes, setSoundEnabled, toggleToastType } = useSettingsStore();

  const allowedTypes = React.useMemo(() => getAllowedNotificationTypes(user), [user]);
  const isTrainerOnly = Boolean(
    user?.roles?.includes('TRAINER') && !user?.roles?.includes('ADMIN'),
  );
  const visibleCategories = React.useMemo(
    () => NOTIFICATION_CATEGORY_ITEMS.filter((item) => allowedTypes.includes(item.key)),
    [allowedTypes],
  );

  const testPushMutation = useMutation({
    mutationFn: () =>
      notificationService.sendTestNotification({
        title: 'Kiểm thử thông báo thời gian thực',
        content: 'Tín hiệu kết nối thông báo thời gian thực hoạt động ổn định.',
        notificationType: 'SYSTEM',
      }),
    onSuccess: () => {
      if (soundEnabled && enabledToastTypes.includes('SYSTEM')) playNotificationChime();
      onSuccessAlert('Đã gửi thông báo thử nghiệm thành công.');
    },
    onError: (err) => {
      onFeedback({
        type: 'error',
        message: getErrorMessage(err) || 'Không thể gửi thông báo thử nghiệm.',
      });
    },
  });

  return (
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
                ? 'Bạn đã bật âm thanh báo hiệu thông báo.'
                : 'Bạn đã tắt âm thanh báo hiệu thông báo.',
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
          {visibleCategories.map((item) => {
            const enabled = enabledToastTypes.includes(item.key);
            const itemLabel = isTrainerOnly && item.trainerLabel ? item.trainerLabel : item.label;
            const itemDesc = isTrainerOnly && item.trainerDesc ? item.trainerDesc : item.desc;
            return (
              <div key={item.key} className="px-3.5 min-[1680px]:px-4 py-2.5 min-[1680px]:py-3 flex items-center justify-between gap-3">
                <div>
                  <p className="text-[12.5px] min-[1680px]:text-[13.5px] font-semibold text-[#011010]">{itemLabel}</p>
                  <p className="text-[11.5px] min-[1680px]:text-[12px] text-[#64748B] mt-0.5">{itemDesc}</p>
                </div>
                <Switch
                  checked={soundEnabled && enabled}
                  disabled={!soundEnabled}
                  onCheckedChange={() => {
                    toggleToastType(item.key);
                    onConfigSaved({
                      alertMessage: 'Đã cập nhật nhóm chức năng nhận thông báo.',
                      notifTitle: 'Cập nhật cấu hình thông báo',
                      notifContent: `Bạn đã điều chỉnh nhóm thông báo "${itemLabel}".`,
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
  );
}
