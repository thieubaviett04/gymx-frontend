'use client';

import React from 'react';
import { useSettingsStore } from '@/lib/store/settingsStore';
import { PopUndoIcon, Switch } from '@/components/ui';
import { cn } from '@/lib/utils';
import type { SettingsFeedback } from './ProfileSettingsSection';
import type { ConfigSavedSummary } from './NotificationsSettingsSection';

const VAT_RATE_OPTIONS = [0, 5, 8, 10] as const;

interface WorkspaceSettingsSectionProps {
  onFeedback: (fb: SettingsFeedback | null) => void;
  onConfigSaved: (summary: ConfigSavedSummary) => void;
}

export function WorkspaceSettingsSection({
  onFeedback,
  onConfigSaved,
}: WorkspaceSettingsSectionProps) {
  const { posDefaultApplyVat, posDefaultVatPercent, setPosVatDefaults, resetDefaults } =
    useSettingsStore();

  return (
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
              onFeedback({ type: 'success', message: 'Đã lưu cấu hình VAT.' });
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
            {VAT_RATE_OPTIONS.map((pct) => {
              const isActive = posDefaultVatPercent === pct;
              return (
                <button
                  key={pct}
                  type="button"
                  onClick={() => {
                    setPosVatDefaults(posDefaultApplyVat, pct);
                    onFeedback({ type: 'success', message: `Đã chọn mức VAT ${pct}%.` });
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
            onFeedback({ type: 'success', message: 'Đã đặt lại mặc định.' });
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
  );
}
