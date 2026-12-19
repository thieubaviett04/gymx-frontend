'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Copy,
  ExternalLink,
  QrCode,
  RotateCw,
  Timer,
} from 'lucide-react';
import { Progress } from '@/components/ui';
import { paymentService } from '@/lib/api';
import {
  generateQrDataUrl,
  markOrderHandledInPopup,
  useOrderPaymentSync,
} from '@/lib/payments';
import { cn, formatSalaryNumber } from '@/lib/utils';
import type { PaymentGatewayInfo, PaymentNotificationPayload } from '@/types/payment';

interface GatewayPaymentPanelProps {
  paymentInfo: PaymentGatewayInfo;
  onPaid: (payload: PaymentNotificationPayload) => void;
  onCancelled: (payload?: Partial<PaymentNotificationPayload>) => void;
  onQrReady?: (qrDataUrl: string) => void;
  compact?: boolean;
}

function parseExpireSeconds(raw: unknown): number {
  if (raw === null || raw === undefined) return 300;

  if (typeof raw === 'number') {
    if (raw > 1_000_000_000_000) {
      const diff = Math.round((raw - Date.now()) / 1000);
      return Math.max(0, diff);
    }
    if (raw > 1_000_000_000) {
      const diff = Math.round((raw * 1000 - Date.now()) / 1000);
      return Math.max(0, diff);
    }
    return raw >= 0 ? raw : 300;
  }
  if (typeof raw === 'string') {
    if (raw.includes('T') || raw.includes('-') || raw.includes(':')) {
      const dt = new Date(raw).getTime();
      if (!isNaN(dt)) {
        const diff = Math.round((dt - Date.now()) / 1000);
        return Math.max(0, diff);
      }
    }
    const num = Number(raw);
    if (!isNaN(num) && num > 0) {
      return parseExpireSeconds(num);
    }
  }
  return 300;
}

export function GatewayPaymentPanel({
  paymentInfo,
  onPaid,
  onCancelled,
  onQrReady,
  compact = false,
}: GatewayPaymentPanelProps) {
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [copiedField, setCopiedField] = useState<string | null>(null);

  const onQrReadyRef = useRef(onQrReady);
  onQrReadyRef.current = onQrReady;

  const rawExpire =
    paymentInfo.expiresAt ??
    paymentInfo.expireAt ??
    paymentInfo.expiredAt ??
    paymentInfo.exprieAt;

  const totalSeconds = useMemo(() => parseExpireSeconds(rawExpire), [rawExpire]);
  const [timeLeft, setTimeLeft] = useState<number>(totalSeconds);

  useEffect(() => {
    setTimeLeft(totalSeconds);
  }, [totalSeconds, paymentInfo.orderCode]);

  useEffect(() => {
    if (timeLeft <= -35) return;

    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= -35) {
          clearInterval(timer);
          return -35;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [timeLeft]);

  const isExpired = timeLeft <= 0;
  const progressPercentage = Math.min(
    100,
    Math.max(0, (Math.max(0, timeLeft) / (totalSeconds || 300)) * 100)
  );

  const formatCountdown = (seconds: number) => {
    const s = Math.max(0, seconds);
    const m = Math.floor(s / 60);
    const rem = s % 60;
    return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  };

  const isSyncActive = timeLeft > -35;

  useOrderPaymentSync({
    orderCode: paymentInfo.orderCode,
    enabled: isSyncActive,
    onPaid: (payload) => {
      markOrderHandledInPopup(payload?.orderCode || paymentInfo.orderCode);
      onPaid(payload);
    },
    onCancelled,
  });

  const handleCreateNewQr = () => {
    if (paymentInfo.orderCode) {
      paymentService.cancel(paymentInfo.orderCode).catch(() => {});
    }
    onCancelled?.({
      orderCode: paymentInfo.orderCode,
      status: 'EXPIRED',
    });
  };

  useEffect(() => {
    let cancelled = false;
    const rawQr = paymentInfo.qrCode || paymentInfo.checkoutUrl;
    if (!rawQr) return;

    generateQrDataUrl(rawQr).then((url) => {
      if (cancelled || !url) return;
      setQrDataUrl(url);
      onQrReadyRef.current?.(url);
    });

    return () => {
      cancelled = true;
    };
  }, [paymentInfo.orderCode, paymentInfo.qrCode, paymentInfo.checkoutUrl]);

  const handleCopy = (text: string, field: string) => {
    if (navigator?.clipboard) {
      navigator.clipboard.writeText(text);
      setCopiedField(field);
      setTimeout(() => setCopiedField(null), 2000);
    }
  };

  return (
    <div className="space-y-4 pt-1">
      <div className="w-full flex flex-col items-center justify-center pt-1 pb-1">
        <div className="mx-auto relative overflow-hidden flex flex-col items-center bg-white rounded-[12px] px-6 py-4 shadow-[0px_4px_20px_rgba(15,23,42,0.06)]">
          <div className="relative flex items-center justify-center">
            {qrDataUrl ? (
              <>
                <img
                  src={qrDataUrl}
                  alt={`VietQR Order ${paymentInfo.orderCode}`}
                  className={
                    compact
                      ? 'w-[220px] h-[220px] object-contain'
                      : 'w-[260px] h-[260px] object-contain'
                  }
                />
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                  <div className="w-11 h-11 rounded-[10px] bg-white shadow-xs flex items-center justify-center">
                    <svg viewBox="0 0 32 32" className="w-7 h-7" fill="none">
                      <path
                        d="M5 7L14.2 25H17.8L27 7H22.2L16 19.6L9.8 7H5Z"
                        fill="#E11D48"
                      />
                    </svg>
                  </div>
                </div>
              </>
            ) : (
              <div
                className={`flex flex-col items-center justify-center bg-slate-50 rounded-[6px] text-slate-400 gap-2 ${
                  compact ? 'w-[220px] h-[220px]' : 'w-[260px] h-[260px]'
                }`}
              >
                <QrCode className="w-12 h-12 animate-pulse text-[#064343]" />
                <span className="text-[12px] text-slate-500">Đang tạo mã QR...</span>
              </div>
            )}
          </div>

          <div className="flex items-center justify-center gap-3 mt-3 select-none">
            <div className="flex items-center gap-0.5">
              <span className="inline-flex items-center justify-center w-4 h-4 rounded-[3px] bg-[#E11D48] text-white font-black text-[10px] leading-none">
                V
              </span>
              <span className="text-[12px] font-extrabold tracking-tight text-[#0A4A7A]">
                IET<span className="text-[#E11D48]">QR</span>
              </span>
            </div>
            <span className="w-[1px] h-3.5 bg-slate-200" />
            <span className="text-[11.5px] font-bold text-[#0A4A7A]">
              napas <span className="text-[#16A34A]">247</span>
            </span>
          </div>

          {isExpired && (
            <div className="absolute inset-0 bg-white/95 backdrop-blur-[2px] flex flex-col items-center justify-center p-3 text-center z-10 transition-all rounded-[14px]">
              <div className="w-10 h-10 rounded-full bg-rose-50 border border-rose-200 flex items-center justify-center text-rose-500 mb-2">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <p className="text-[13px] font-bold text-slate-900 leading-tight">
                Mã QR đã hết hạn
              </p>
              <p className="text-[11px] text-[#64748B] mt-1 mb-3 max-w-[180px] leading-snug">
                Thời gian quét mã thanh toán (60s) đã kết thúc. Vui lòng tạo mã mới.
              </p>
              <button
                type="button"
                onClick={handleCreateNewQr}
                className="px-3.5 py-1.5 bg-[#064343] hover:bg-[#053737] text-white text-[12px] font-semibold rounded-[8px] transition-colors flex items-center gap-1.5 shadow-xs cursor-pointer"
              >
                <RotateCw className="w-3.5 h-3.5" />
                <span>Tạo mã QR mới</span>
              </button>
            </div>
          )}
        </div>

        <div
          className={cn(
            'mx-auto w-full space-y-1.5 mt-3 mb-2',
            compact ? 'max-w-[220px]' : 'max-w-[260px]'
          )}
        >
          <div className="flex items-center justify-between text-[12px]">
            <Timer
              className={cn(
                'w-4 h-4 transition-colors',
                isExpired || timeLeft <= 15
                  ? 'text-rose-500 animate-pulse'
                  : 'text-[#064343]'
              )}
            />
            <span
              className={cn(
                'font-semibold text-[13px] px-2 py-0.5 rounded-[4px] transition-colors',
                isExpired
                  ? 'bg-rose-100 text-rose-700 font-bold'
                  : timeLeft <= 15
                  ? 'bg-rose-50 text-rose-600 font-bold animate-pulse'
                  : 'bg-[#F0F5F5] text-[#064343]'
              )}
            >
              {formatCountdown(timeLeft)}
            </span>
          </div>
          <Progress
            value={progressPercentage}
            className="h-1.5 bg-slate-100"
            indicatorClassName={
              isExpired || timeLeft <= 15
                ? 'bg-rose-500'
                : timeLeft <= 30
                ? 'bg-amber-500'
                : 'bg-[#064343]'
            }
          />
        </div>
      </div>

      <div className="space-y-2.5 min-[1680px]:space-y-3 pt-3 border-t border-dashed border-[#E2E8F0]">
        <div className="flex items-center justify-between gap-3">
          <span className="text-[12px] min-[1680px]:text-[13px] text-[#64748B]">Số tiền thanh toán</span>
          <span className="text-[13px] min-[1680px]:text-[14px] font-medium text-[#202939]">
            {formatSalaryNumber(paymentInfo.amount)} ₫
          </span>
        </div>

        <div className="flex items-center justify-between gap-3">
          <span className="text-[12px] min-[1680px]:text-[13px] text-[#64748B]">Mã đơn hàng</span>
          <button
            type="button"
            onClick={() => handleCopy(String(paymentInfo.orderCode), 'orderCode')}
            className="inline-flex items-center gap-1.5 text-[13px] min-[1680px]:text-[14px] font-medium text-[#202939] hover:text-[#064343] cursor-pointer"
            title="Sao chép mã đơn"
          >
            <span>#{paymentInfo.orderCode}</span>
            {copiedField === 'orderCode' ? (
              <Check className="w-3.5 h-3.5 text-[#06D7A0] shrink-0" />
            ) : (
              <Copy className="w-3.5 h-3.5 text-[#64748B] shrink-0" />
            )}
          </button>
        </div>

        <div className="flex items-center justify-between gap-3">
          <span className="text-[12px] min-[1680px]:text-[13px] text-[#64748B]">Mã hóa đơn</span>
          <span className="text-[13px] min-[1680px]:text-[14px] font-medium text-[#202939]">
            {paymentInfo.invoiceNumber}
          </span>
        </div>

        {paymentInfo.checkoutUrl && (
          <div className="pt-0.5 flex justify-end">
            <a
              href={paymentInfo.checkoutUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[12.5px] font-medium text-[#064343] hover:underline inline-flex items-center gap-1 transition-colors"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>Mở cổng thanh toán</span>
            </a>
          </div>
        )}
      </div>
    </div>
  );
}

export default GatewayPaymentPanel;

