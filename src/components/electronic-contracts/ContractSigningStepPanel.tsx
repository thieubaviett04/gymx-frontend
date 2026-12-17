'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { PopPaperPlaneIcon } from '@/components/ui';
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
  isZeroFee?: boolean;
}

interface SummaryRow {
  label: string;
  value: string;
  tone?: 'default' | 'brand' | 'signed';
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
  proceedButtonLabel = 'Chuyển sang Thanh toán',
  isZeroFee = false,
}: ContractSigningStepPanelProps) {
  const [cooldownUntilMs, setCooldownUntilMs] = useState<number>(() => Date.now() + 60_000);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const autoAdvancedRef = useRef(false);
  const onProceedRef = useRef(onProceedToPayment);

  useEffect(() => {
    onProceedRef.current = onProceedToPayment;
  }, [onProceedToPayment]);

  const isSigned = contract.status === 'SIGNED';
  const isDualSignature = Boolean(contract.requiresDualSignature || contract.documentType === 'TRANSFER');
  const isPrimarySigned = Boolean(contract.primarySignedAtUtc || isSigned);
  const isSecondarySigned = Boolean(contract.secondarySignedAtUtc || isSigned);

  const cooldownSeconds = Math.max(0, Math.ceil((cooldownUntilMs - nowMs) / 1000));

  useEffect(() => {
    if (cooldownSeconds <= 0) return;
    const timer = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldownSeconds]);

  useEffect(() => {
    if (!isSigned) {
      autoAdvancedRef.current = false;
      return;
    }
    if (autoAdvancedRef.current) return;
    autoAdvancedRef.current = true;

    const timer = window.setTimeout(() => {
      onProceedRef.current();
    }, 900);
    return () => window.clearTimeout(timer);
  }, [isSigned]);

  const handleResendClick = () => {
    setCooldownUntilMs(Date.now() + 60_000);
    setNowMs(Date.now());
    if (!isDualSignature) {
      onResendLink('PRIMARY');
      return;
    }
    if (isPrimarySigned && !isSecondarySigned) {
      onResendLink('SECONDARY');
      return;
    }
    if (!isPrimarySigned && isSecondarySigned) {
      onResendLink('PRIMARY');
      return;
    }
    onResendLink(undefined);
  };

  const formatSignedStatus = (signed: boolean, signedAtUtc?: string | null) => {
    if (!signed) return 'Chờ ký';
    return signedAtUtc ? `Đã ký (${new Date(signedAtUtc).toLocaleString('vi-VN')})` : 'Đã ký';
  };

  const codeLabel =
    contract.documentType === 'RENEWAL'
      ? 'Mã phiếu gia hạn'
      : contract.documentType === 'TRANSFER'
        ? 'Mã phiếu sang nhượng'
        : 'Mã hợp đồng';

  const rows: SummaryRow[] = isDualSignature
    ? [
        { label: codeLabel, value: contract.contractNumber, tone: 'brand' },
        { label: 'Gói dịch vụ', value: packageName },
        { label: 'Bên A (Chuyển nhượng)', value: memberFullName },
        { label: 'Email Bên A', value: contract.memberEmail },
        {
          label: 'Trạng thái Bên A',
          value: formatSignedStatus(isPrimarySigned, contract.primarySignedAtUtc),
          tone: isPrimarySigned ? 'signed' : 'default',
        },
        { label: 'Bên B (Nhận chuyển)', value: secondaryMemberFullName || 'Hội viên nhận' },
        { label: 'Email Bên B', value: contract.secondaryMemberEmail || '—' },
        {
          label: 'Trạng thái Bên B',
          value: formatSignedStatus(isSecondarySigned, contract.secondarySignedAtUtc),
          tone: isSecondarySigned ? 'signed' : 'default',
        },
      ]
    : [
        { label: codeLabel, value: contract.contractNumber, tone: 'brand' },
        { label: 'Gói dịch vụ', value: packageName },
        { label: 'Hội viên', value: memberFullName },
        { label: 'Email nhận ký', value: contract.memberEmail },
        {
          label: 'Trạng thái ký',
          value: formatSignedStatus(isPrimarySigned, contract.primarySignedAtUtc || contract.signedAtUtc),
          tone: isPrimarySigned ? 'signed' : 'default',
        },
      ];

  const resendButtonLabel =
    cooldownSeconds > 0
      ? `Gửi lại (${cooldownSeconds}s)`
      : isDualSignature && (isPrimarySigned !== isSecondarySigned)
        ? 'Gửi lại bên chưa ký'
        : 'Gửi lại Email';

  return (
    <div className="flex flex-col flex-1 overflow-hidden">
      <div className="p-5 min-[1680px]:p-6 overflow-y-auto flex-1">
        <div className="space-y-3 min-[1680px]:space-y-3.5 text-[12.5px] min-[1680px]:text-[13.5px]">
          {rows.map((row) => (
            <div key={row.label} className="flex items-center justify-between gap-3">
              <span className="text-[#64748B] shrink-0">{row.label}</span>
              <span
                className={
                  row.tone === 'brand' || row.tone === 'signed'
                    ? 'text-right truncate max-w-[62%] font-semibold text-[#064343]'
                    : 'text-right truncate max-w-[62%] font-normal text-[#0A0A0A]'
                }
              >
                {row.value}
              </span>
            </div>
          ))}
        </div>
      </div>

      <div className="py-5 min-[1680px]:py-6 px-5 min-[1680px]:px-6 bg-[#F8FAFC] border-t border-[#E2E8F0] flex flex-nowrap items-center justify-between gap-3 shrink-0">
        {isSigned ? (
          <span className="text-[12.5px] min-[1680px]:text-[13px] text-[#064343] font-medium truncate">
            {isZeroFee
              ? 'Đã ký đủ · Đang hoàn tất...'
              : 'Đã ký đủ · Đang chuyển sang Thanh toán...'}
          </span>
        ) : (
          <span />
        )}

        <div className="flex flex-nowrap items-center justify-end gap-2.5 shrink-0">
          {isSigned ? (
            <button
              type="button"
              onClick={onProceedToPayment}
              className="h-[36px] min-[1680px]:h-[40px] px-4 min-[1680px]:px-5 bg-[#064343] hover:bg-[#053737] rounded-[8px] text-[12.5px] min-[1680px]:text-[13px] font-normal text-white shadow-none transition-colors cursor-pointer inline-flex items-center justify-center whitespace-nowrap active:scale-[0.98]"
            >
              {proceedButtonLabel}
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={onDeferSigning}
                className="h-[36px] min-[1680px]:h-[40px] px-4 min-[1680px]:px-5 bg-white border border-[#E2E8F0] rounded-[8px] text-[12.5px] min-[1680px]:text-[13px] font-normal text-[#202939] hover:bg-slate-50 shadow-none transition-colors cursor-pointer inline-flex items-center justify-center whitespace-nowrap active:scale-[0.98]"
              >
                Để khách ký sau
              </button>

              <button
                type="button"
                disabled={isResending || cooldownSeconds > 0}
                onClick={handleResendClick}
                className="h-[36px] min-[1680px]:h-[40px] px-4 min-[1680px]:px-5 bg-[#064343] hover:bg-[#053737] disabled:opacity-50 disabled:cursor-not-allowed rounded-[8px] text-[12.5px] min-[1680px]:text-[13px] font-normal text-white shadow-none transition-colors cursor-pointer inline-flex items-center justify-center gap-2 whitespace-nowrap active:scale-[0.98]"
              >
                {isResending ? (
                  <Loader2 className="w-4 h-4 animate-spin text-white" />
                ) : (
                  <PopPaperPlaneIcon size={15} className="text-white" />
                )}
                <span>{resendButtonLabel}</span>
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
