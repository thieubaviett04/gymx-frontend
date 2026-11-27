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
  if (raw === null || raw === undefined) return 60;

  if (typeof raw === 'number') {
    if (raw > 1_000_000_000_000) {
      const diff = Math.round((raw - Date.now()) / 1000);
      return Math.max(0, diff);
    }
    if (raw > 1_000_000_000) {
      const diff = Math.round((raw * 1000 - Date.now()) / 1000);
      return Math.max(0, diff);
    }
    return raw >= 0 ? raw : 60;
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
  return 60;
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
    Math.max(0, (Math.max(0, timeLeft) / (totalSeconds || 60)) * 100)
  );

  const formatCountdown = (seconds: number) => {
    const s = Math.max(0, seconds);
    const m = Math.floor(s / 60);
    const rem = s % 60;
    return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  };

  // Giữ SignalR và Polling hoạt động trong 60s và thêm 35s grace period
  // để bắt kết quả phút chót hoặc sự kiện PaymentCancelled từ ExpiredPaymentCleanupService
  const isSyncActive = timeLeft > -35;

  useOrderPaymentSync({
    orderCode: paymentInfo.orderCode,
    enabled: isSyncActive,
    onPaid,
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
      {/* QR Code Presentation */}
      <div className="flex flex-col items-center justify-center pt-1 pb-1">
        {/* Khối hiển thị QR Code phóng to */}
        <div className="p-3.5 bg-white rounded-[14px] border border-[#E2E8F0] relative overflow-hidden">
          {qrDataUrl ? (
            <img
              src={qrDataUrl}
              alt={`VietQR Order ${paymentInfo.orderCode}`}
              className={
                compact
                  ? 'w-[180px] h-[180px] object-contain rounded-[6px]'
                  : 'w-[220px] h-[220px] object-contain rounded-[6px]'
              }
            />
          ) : (
            <div
              className={`flex flex-col items-center justify-center bg-slate-50 rounded-[6px] text-slate-400 gap-2 ${
                compact ? 'w-[180px] h-[180px]' : 'w-[220px] h-[220px]'
              }`}
            >
              <QrCode className="w-12 h-12 animate-pulse text-[#064343]" />
              <span className="text-[12px] text-slate-500">Đang tạo mã QR...</span>
            </div>
          )}

          {/* Lớp phủ khi mã QR hết hạn (60s) */}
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

        {/* Thanh load time QR (đẩy xuống dưới QR và trên dòng text) */}
        <div
          className={cn(
            'w-full space-y-1.5 mt-3 mb-1.5',
            compact ? 'max-w-[200px]' : 'max-w-[240px]'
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

        {/* Dòng text hướng dẫn quét mã */}
        <p className="text-[12px] text-[#64748B] text-center mt-1 leading-snug">
          Mở ứng dụng Ngân hàng hoặc Ví điện tử để quét mã thanh toán
        </p>
      </div>

      {/* Thông tin hóa đơn thanh toán - Style đồng bộ Khối thông tin gói tập ở trên */}
      <div className="space-y-3 pt-3 border-t border-dashed border-[#E2E8F0]">
        <div className="flex items-center justify-between gap-3">
          <span className="text-[13px] text-[#64748B]">Số tiền thanh toán</span>
          <span className="text-[14px] font-medium text-[#202939]">
            {formatSalaryNumber(paymentInfo.amount)} ₫
          </span>
        </div>

        <div className="flex items-center justify-between gap-3">
          <span className="text-[13px] text-[#64748B]">Mã đơn hàng</span>
          <button
            type="button"
            onClick={() => handleCopy(String(paymentInfo.orderCode), 'orderCode')}
            className="inline-flex items-center gap-1.5 text-[14px] font-medium text-[#202939] hover:text-[#064343] cursor-pointer"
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
          <span className="text-[13px] text-[#64748B]">Mã hóa đơn</span>
          <span className="text-[14px] font-medium text-[#202939]">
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

