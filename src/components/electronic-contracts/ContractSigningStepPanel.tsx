'use client';

import React, { useEffect, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  Check,
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  Loader2,
  Mail,
  Radio,
  RefreshCw,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useCopyToClipboard } from '@/lib/hooks';
import type { ElectronicContractSummary } from '@/types/electronicContract';

interface ContractSigningStepPanelProps {
  contract: ElectronicContractSummary;
  memberFullName: string;
  secondaryMemberFullName?: string;
  packageName: string;
  isResending: boolean;
  onResendLink: (signerRole?: 'PRIMARY' | 'SECONDARY') => void;
  onProceedToPayment: () => void;
  onDeferSigning: () => void;
  proceedButtonLabel?: string;
}

export function ContractSigningStepPanel({
  contract,
  memberFullName,
  secondaryMemberFullName,
  packageName,
  isResending,
  onResendLink,
  onProceedToPayment,
  onDeferSigning,
  proceedButtonLabel = 'Tiếp tục sang bước Thanh toán',
}: ContractSigningStepPanelProps) {
  const { copied, copyText } = useCopyToClipboard();
  const [copiedRole, setCopiedRole] = useState<'PRIMARY' | 'SECONDARY' | null>(null);
  const [primaryCooldownUntilMs, setPrimaryCooldownUntilMs] = useState<number>(() => Date.now() + 60_000);
  const [secondaryCooldownUntilMs, setSecondaryCooldownUntilMs] = useState<number>(() => Date.now() + 60_000);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  const isSigned = contract.status === 'SIGNED';
  const isDualSignature = Boolean(contract.requiresDualSignature || contract.documentType === 'TRANSFER');
  const isPrimarySigned = Boolean(contract.primarySignedAtUtc || isSigned);
  const isSecondarySigned = Boolean(contract.secondarySignedAtUtc || isSigned);
  const signingUrl = contract.signingUrl || '';
  const secondarySigningUrl = contract.secondarySigningUrl || '';

  const primaryCooldown = Math.max(0, Math.ceil((primaryCooldownUntilMs - nowMs) / 1000));
  const secondaryCooldown = Math.max(0, Math.ceil((secondaryCooldownUntilMs - nowMs) / 1000));

  useEffect(() => {
    if (primaryCooldown <= 0 && secondaryCooldown <= 0) return;
    const timer = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(timer);
  }, [primaryCooldown, secondaryCooldown]);

  const handleResendClick = (role?: 'PRIMARY' | 'SECONDARY') => {
    const targetMs = Date.now() + 60_000;
    if (!role || role === 'PRIMARY') {
      setPrimaryCooldownUntilMs(targetMs);
    }
    if (!role || role === 'SECONDARY') {
      setSecondaryCooldownUntilMs(targetMs);
    }
    setNowMs(Date.now());
    onResendLink(role);
  };

  const handleCopyUrl = (url: string, role: 'PRIMARY' | 'SECONDARY') => {
    setCopiedRole(role);
    copyText(url);
  };

  const documentLabel =
    contract.documentType === 'RENEWAL'
      ? 'phụ lục gia hạn'
      : contract.documentType === 'TRANSFER'
        ? 'biên bản chuyển nhượng 3 bên'
        : 'hợp đồng điện tử';

  return (
    <div className="p-5 min-[1680px]:p-6 overflow-y-auto space-y-5 flex-1">
      {isSigned ? (
        <div className="rounded-xl border border-emerald-300 bg-emerald-50 p-5 text-center space-y-3">
          <div className="w-12 h-12 rounded-full bg-emerald-600 text-white flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-7 h-7" />
          </div>
          <div className="space-y-1">
            <h4 className="text-base font-bold text-emerald-950">
              {isDualSignature
                ? 'Cả hai bên đã hoàn tất ký số biên bản chuyển nhượng!'
                : 'Hội viên đã hoàn tất ký số thành công!'}
            </h4>
            <p className="text-xs sm:text-sm text-emerald-800">
              Văn bản <strong>{contract.contractNumber}</strong> đã được niêm phong chứng thư số X.509.
            </p>
          </div>
          <Button
            type="button"
            variant="secondary"
            onClick={onProceedToPayment}
            className="bg-[#064343] hover:bg-[#053535] !text-white !text-sm !font-normal shadow-none"
          >
            {proceedButtonLabel}
          </Button>
        </div>
      ) : isDualSignature ? (
        <>
          <div className="rounded-xl border border-emerald-200 bg-[#F0FDFA] p-4 flex items-start gap-3">
            <Radio className="w-5 h-5 text-[#064343] animate-pulse shrink-0 mt-0.5" />
            <div className="space-y-1 text-xs sm:text-sm">
              <p className="font-semibold text-[#064343]">
                Đang chờ 2 hội viên ký {documentLabel} ({Number(isPrimarySigned) + Number(isSecondarySigned)}/2 đã ký)
              </p>
              <p className="text-[#475569]">
                Hệ thống đã gửi Email mời ký tới cả Bên chuyển và Bên nhận cho phiếu{' '}
                <strong>{contract.contractNumber}</strong> ({packageName}). Hai bên có thể quét QR ký song song; ngay khi đủ 2/2 chữ ký, GymX sẽ đóng dấu X.509 và mở bước tiếp theo.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div
              className={`rounded-xl border p-4 space-y-3 ${
                isPrimarySigned ? 'border-emerald-300 bg-emerald-50/60' : 'border-[#E2E8F0] bg-white'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-semibold uppercase text-[#64748B]">Bên B · Chuyển nhượng</p>
                  <p className="text-sm font-semibold text-[#0F172A]">{memberFullName}</p>
                </div>
                {isPrimarySigned ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-1 text-[11px] font-medium text-emerald-800">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Đã ký
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-1 text-[11px] font-medium text-amber-800">
                    <Clock className="w-3.5 h-3.5" />
                    Chờ ký
                  </span>
                )}
              </div>

              {isPrimarySigned ? (
                <div className="py-8 text-center text-xs text-emerald-800 space-y-1">
                  <CheckCircle2 className="w-8 h-8 text-emerald-600 mx-auto" />
                  <p className="font-medium">Đã xác thực OTP &amp; ký thành công</p>
                  {contract.primarySignedAtUtc && (
                    <p className="text-[11px] text-emerald-700">
                      {new Date(contract.primarySignedAtUtc).toLocaleString('vi-VN')}
                    </p>
                  )}
                </div>
              ) : (
                <>
                  <div className="flex flex-col items-center justify-center py-2">
                    {signingUrl ? (
                      <QRCodeSVG value={signingUrl} size={152} level="M" includeMargin />
                    ) : (
                      <div className="w-[152px] h-[152px] flex items-center justify-center text-xs text-[#64748B] text-center border border-dashed rounded-lg">
                        Bấm gửi lại để tạo mã QR mới
                      </div>
                    )}
                    <span className="mt-1.5 text-[11px] text-[#64748B] truncate max-w-full">
                      {contract.memberEmail}
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-1.5 justify-center">
                    {signingUrl && (
                      <>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => handleCopyUrl(signingUrl, 'PRIMARY')}
                          className="gap-1 text-xs h-8"
                        >
                          {copied && copiedRole === 'PRIMARY' ? (
                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                          {copied && copiedRole === 'PRIMARY' ? 'Đã chép' : 'Sao chép'}
                        </Button>
                        <a
                          href={signingUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 h-8 px-2.5 rounded-md border border-[#E2E8F0] bg-white hover:bg-slate-50 text-xs font-medium text-[#0F172A]"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          Mở link
                        </a>
                      </>
                    )}
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={isResending || primaryCooldown > 0}
                      onClick={() => handleResendClick('PRIMARY')}
                      className="gap-1 text-xs h-8"
                    >
                      {isResending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
                      {primaryCooldown > 0 ? `${primaryCooldown}s` : 'Gửi lại'}
                    </Button>
                  </div>
                </>
              )}
            </div>

            <div
              className={`rounded-xl border p-4 space-y-3 ${
                isSecondarySigned ? 'border-emerald-300 bg-emerald-50/60' : 'border-[#E2E8F0] bg-white'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-semibold uppercase text-[#64748B]">Bên C · Nhận chuyển</p>
                  <p className="text-sm font-semibold text-[#0F172A]">{secondaryMemberFullName || 'Hội viên nhận'}</p>
                </div>
                {isSecondarySigned ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-1 text-[11px] font-medium text-emerald-800">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Đã ký
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-1 text-[11px] font-medium text-amber-800">
                    <Clock className="w-3.5 h-3.5" />
                    Chờ ký
                  </span>
                )}
              </div>

              {isSecondarySigned ? (
                <div className="py-8 text-center text-xs text-emerald-800 space-y-1">
                  <CheckCircle2 className="w-8 h-8 text-emerald-600 mx-auto" />
                  <p className="font-medium">Đã xác thực OTP &amp; ký thành công</p>
                  {contract.secondarySignedAtUtc && (
                    <p className="text-[11px] text-emerald-700">
                      {new Date(contract.secondarySignedAtUtc).toLocaleString('vi-VN')}
                    </p>
                  )}
                </div>
              ) : (
                <>
                  <div className="flex flex-col items-center justify-center py-2">
                    {secondarySigningUrl ? (
                      <QRCodeSVG value={secondarySigningUrl} size={152} level="M" includeMargin />
                    ) : (
                      <div className="w-[152px] h-[152px] flex items-center justify-center text-xs text-[#64748B] text-center border border-dashed rounded-lg">
                        Bấm gửi lại để tạo mã QR mới
                      </div>
                    )}
                    <span className="mt-1.5 text-[11px] text-[#64748B] truncate max-w-full">
                      {contract.secondaryMemberEmail || '—'}
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-1.5 justify-center">
                    {secondarySigningUrl && (
                      <>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => handleCopyUrl(secondarySigningUrl, 'SECONDARY')}
                          className="gap-1 text-xs h-8"
                        >
                          {copied && copiedRole === 'SECONDARY' ? (
                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                          {copied && copiedRole === 'SECONDARY' ? 'Đã chép' : 'Sao chép'}
                        </Button>
                        <a
                          href={secondarySigningUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 h-8 px-2.5 rounded-md border border-[#E2E8F0] bg-white hover:bg-slate-50 text-xs font-medium text-[#0F172A]"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          Mở link
                        </a>
                      </>
                    )}
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={isResending || secondaryCooldown > 0}
                      onClick={() => handleResendClick('SECONDARY')}
                      className="gap-1 text-xs h-8"
                    >
                      {isResending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
                      {secondaryCooldown > 0 ? `${secondaryCooldown}s` : 'Gửi lại'}
                    </Button>
                  </div>
                </>
              )}
            </div>
          </div>

          <div className="pt-2 border-t border-[#F1F5F9] flex flex-wrap items-center justify-between gap-2 text-xs text-[#64748B]">
            <span className="inline-flex items-center gap-1.5">
              <Mail className="w-3.5 h-3.5 text-[#064343]" />
              Bên vắng mặt có thể mở Email để ký từ xa bất cứ lúc nào.
            </span>
            <Button type="button" variant="ghost" size="sm" onClick={onDeferSigning}>
              Đóng &amp; Để khách ký sau
            </Button>
          </div>
        </>
      ) : (
        <>
          <div className="rounded-xl border border-emerald-200 bg-[#F0FDFA] p-4 flex items-start gap-3">
            <Radio className="w-5 h-5 text-[#064343] animate-pulse shrink-0 mt-0.5" />
            <div className="space-y-1 text-xs sm:text-sm">
              <p className="font-semibold text-[#064343]">
                Đang chờ hội viên {memberFullName} ký {documentLabel}...
              </p>
              <p className="text-[#475569]">
                Hệ thống đã gửi Email mời ký tới <strong>{contract.memberEmail}</strong> cho mã{' '}
                <strong>{contract.contractNumber}</strong> ({packageName}). Ngay khi khách ký xong, màn hình sẽ tự động chuyển sang bước tiếp theo.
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
                  <span className="text-[#64748B]">Số văn bản</span>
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
                      onClick={() => handleCopyUrl(signingUrl, 'PRIMARY')}
                      className="gap-1.5"
                    >
                      {copied && copiedRole === 'PRIMARY' ? (
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                      {copied && copiedRole === 'PRIMARY' ? 'Đã sao chép' : 'Sao chép liên kết'}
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
                  disabled={isResending || primaryCooldown > 0}
                  onClick={() => handleResendClick('PRIMARY')}
                  className="gap-1.5"
                >
                  {isResending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
                  {primaryCooldown > 0 ? `Gửi lại (${primaryCooldown}s)` : 'Gửi lại Email & QR'}
                </Button>
              </div>
            </div>
          </div>

          <div className="pt-2 border-t border-[#F1F5F9] flex flex-wrap items-center justify-between gap-2 text-xs text-[#64748B]">
            <span className="inline-flex items-center gap-1.5">
              <Mail className="w-3.5 h-3.5 text-[#064343]" />
              Màn hình phụ tại quầy cũng đang hiển thị mã QR ký trực tiếp.
            </span>
            <Button type="button" variant="ghost" size="sm" onClick={onDeferSigning}>
              Đóng &amp; Để khách ký sau
            </Button>
          </div>
        </>
      )}
    </div>
  );
}
