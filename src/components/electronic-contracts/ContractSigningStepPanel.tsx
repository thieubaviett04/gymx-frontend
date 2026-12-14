'use client';

import React, { useEffect, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Loader2,
  Mail,
  Radio,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useCopyToClipboard } from '@/lib/hooks';
import type { ElectronicContractSummary } from '@/types/electronicContract';

interface ContractSigningStepPanelProps {
  contract: ElectronicContractSummary;
  memberFullName: string;
  packageName: string;
  isResending: boolean;
  onResendLink: () => void;
  onProceedToPayment: () => void;
  onDeferSigning: () => void;
}

export function ContractSigningStepPanel({
  contract,
  memberFullName,
  packageName,
  isResending,
  onResendLink,
  onProceedToPayment,
  onDeferSigning,
}: ContractSigningStepPanelProps) {
  const { copied, copyText } = useCopyToClipboard();
  const [cooldownUntilMs, setCooldownUntilMs] = useState<number>(() => Date.now() + 60_000);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const isSigned = contract.status === 'SIGNED';
  const signingUrl = contract.signingUrl || '';
  const resendCooldown = Math.max(0, Math.ceil((cooldownUntilMs - nowMs) / 1000));

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(timer);
  }, [resendCooldown]);

  const handleResendClick = () => {
    setCooldownUntilMs(Date.now() + 60_000);
    setNowMs(Date.now());
    onResendLink();
  };

  return (
    <div className="p-5 min-[1680px]:p-6 overflow-y-auto space-y-5 flex-1">
      {isSigned ? (
        <div className="rounded-xl border border-emerald-300 bg-emerald-50 p-5 text-center space-y-3">
          <div className="w-12 h-12 rounded-full bg-emerald-600 text-white flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-7 h-7" />
          </div>
          <div className="space-y-1">
            <h4 className="text-base font-bold text-emerald-950">
              Hội viên đã hoàn tất ký số hợp đồng!
            </h4>
            <p className="text-xs sm:text-sm text-emerald-800">
              Hợp đồng <strong>{contract.contractNumber}</strong> đã được niêm phong X.509. Bạn có thể chuyển sang bước Thanh toán ngay bây giờ.
            </p>
          </div>
          <Button
            type="button"
            onClick={onProceedToPayment}
            className="bg-[#064343] hover:bg-[#053535] text-white"
          >
            Tiếp tục sang bước Thanh toán
          </Button>
        </div>
      ) : (
        <>
          <div className="rounded-xl border border-emerald-200 bg-[#F0FDFA] p-4 flex items-start gap-3">
            <Radio className="w-5 h-5 text-[#064343] animate-pulse shrink-0 mt-0.5" />
            <div className="space-y-1 text-xs sm:text-sm">
              <p className="font-semibold text-[#064343]">
                Đang chờ hội viên {memberFullName} ký hợp đồng điện tử...
              </p>
              <p className="text-[#475569]">
                Hệ thống đã gửi Email mời ký tới <strong>{contract.memberEmail}</strong> cho hợp đồng{' '}
                <strong>{contract.contractNumber}</strong> ({packageName}). Ngay khi khách ký xong, màn hình sẽ tự động mở khóa bước Thanh toán.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
            <div className="md:col-span-5 flex flex-col items-center justify-center p-4 rounded-xl border border-[#E2E8F0] bg-white">
              {signingUrl ? (
                <QRCodeSVG value={signingUrl} size={184} level="M" includeMargin />
              ) : (
                <div className="w-[184px] h-[184px] flex items-center justify-center text-xs text-[#64748B] text-center">
                  Bấm gửi lại để tạo mã QR mới
                </div>
              )}
              <span className="mt-2 text-[11px] font-medium text-[#475569] text-center">
                Quét mã QR tại quầy để ký ngay trên điện thoại
              </span>
            </div>

            <div className="md:col-span-7 space-y-3 text-xs sm:text-sm">
              <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[#64748B]">Số hợp đồng</span>
                  <span className="font-semibold text-[#0F172A]">{contract.contractNumber}</span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[#64748B]">Email nhận OTP &amp; PDF</span>
                  <span className="font-medium text-[#0F172A] truncate max-w-[200px]">{contract.memberEmail}</span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[#64748B]">Hiệu lực liên kết</span>
                  <span className="font-medium text-[#0F172A]">
                    {new Date(contract.signingTokenExpiresAtUtc).toLocaleString('vi-VN')}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                {signingUrl && (
                  <>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => copyText(signingUrl)}
                      className="gap-1.5"
                    >
                      {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                      {copied ? 'Đã sao chép' : 'Sao chép liên kết'}
                    </Button>
                    <a
                      href={signingUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 h-9 px-3 rounded-md border border-[#E2E8F0] bg-white hover:bg-slate-50 text-xs font-medium text-[#0F172A]"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      Mở trang ký
                    </a>
                  </>
                )}
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={isResending || resendCooldown > 0}
                  onClick={handleResendClick}
                  className="gap-1.5"
                >
                  {isResending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
                  {resendCooldown > 0 ? `Gửi lại sau (${resendCooldown}s)` : 'Gửi lại Email & QR'}
                </Button>
              </div>

              <div className="flex items-start gap-2 text-[11.5px] text-[#64748B]">
                <ShieldCheck className="w-4 h-4 text-[#064343] shrink-0 mt-0.5" />
                <span>
                  Quy định bắt buộc: Hệ thống khóa nút Thanh toán cho tới khi hội viên hoàn tất xác thực OTP và ký số X.509.
                </span>
              </div>
            </div>
          </div>

          <div className="pt-3 border-t border-[#F1F5F9] flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex items-center gap-1.5 text-xs text-[#64748B]">
              <Mail className="w-3.5 h-3.5" />
              <span>Hội viên có thể ký từ Email ngay cả khi rời quầy</span>
            </div>
            <Button type="button" variant="outline" size="sm" onClick={onDeferSigning}>
              Đóng (Thu tiền sau khi khách ký)
            </Button>
          </div>
        </>
      )}
    </div>
  );
}
