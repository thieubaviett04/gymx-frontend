'use client';

import React, { useState, useEffect } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  CheckCircle2,
  QrCode,
  Banknote,
  Scan,
  ShieldCheck,
  Wifi,
  Phone,
  Sparkles,
  Dumbbell,
  Clock,
  Mail,
  Radio,
} from 'lucide-react';
import { EditPencilIcon } from '@/components/ui';
import { useOrderPaymentSync } from '@/lib/payments';
import { useContractSigningSync } from '@/lib/hooks';
import { formatSalaryNumber } from '@/lib/utils';
import type {
  ContractSignedRealtimePayload,
  ContractSigningDisplayPayload,
} from '@/types/electronicContract';

interface PosPaymentData {
  orderCode?: number;
  memberName: string;
  memberCode?: string;
  packageName: string;
  packageCode?: string;
  amount: number;
  paymentMethod: 'CASH' | 'VIETQR' | string;
  cashGiven?: number;
  changeAmount?: number;
  qrUrl?: string;
  transferContent?: string;
  bankName?: string;
  accountNo?: string;
  accountName?: string;
  invoiceCode?: string;
}

type DisplayState = 'STANDBY' | 'CONTRACT_SIGNING' | 'CONTRACT_SIGNED' | 'PAYMENT' | 'SUCCESS';

export default function CustomerDisplayPage() {
  const [displayState, setDisplayState] = useState<DisplayState>('STANDBY');
  const [paymentData, setPaymentData] = useState<PosPaymentData | null>(null);
  const [contractSigningData, setContractSigningData] = useState<ContractSigningDisplayPayload | null>(null);
  const [contractSignedData, setContractSignedData] = useState<ContractSignedRealtimePayload | null>(null);
  const [countdown, setCountdown] = useState<number>(5);
  const [currentTime, setCurrentTime] = useState<string>('');
  const [currentDate, setCurrentDate] = useState<string>('');

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setCurrentTime(
        now.toLocaleTimeString('vi-VN', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          hour12: false,
        })
      );
      setCurrentDate(
        now.toLocaleDateString('vi-VN', {
          weekday: 'long',
          day: '2-digit',
          month: '2-digit',
          year: 'numeric',
        })
      );
    };

    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    let channel: BroadcastChannel | null = null;
    try {
      channel = new BroadcastChannel('gymx_pos_display');
      channel.onmessage = (event) => {
        const { type, data } = event.data || {};
        if (type === 'CONTRACT_SIGNING' && data) {
          setContractSigningData(data);
          setContractSignedData(null);
          setDisplayState('CONTRACT_SIGNING');
        } else if (type === 'CONTRACT_SIGNED' && data) {
          setContractSignedData(data);
          setDisplayState('CONTRACT_SIGNED');
          setCountdown(6);
        } else if (type === 'PAYMENT_PENDING' && data) {
          setPaymentData(data);
          setDisplayState('PAYMENT');
        } else if (type === 'PAYMENT_SUCCESS') {
          setPaymentData((prev) => (prev ? { ...prev, ...data } : data));
          setDisplayState('SUCCESS');
          setCountdown(5);
        } else if (type === 'RESET_STANDBY') {
          setDisplayState('STANDBY');
          setPaymentData(null);
          setContractSigningData(null);
          setContractSignedData(null);
        }
      };
    } catch {}

    return () => {
      if (channel) {
        channel.close();
      }
    };
  }, []);

  useOrderPaymentSync({
    orderCode: displayState === 'PAYMENT' ? paymentData?.orderCode : null,
    enabled: displayState === 'PAYMENT' && Boolean(paymentData?.orderCode),
    onPaid: (payload) => {
      setPaymentData((prev) =>
        prev
          ? {
              ...prev,
              invoiceCode: payload.invoiceNumber || prev.invoiceCode,
              amount: payload.amount || prev.amount,
            }
          : null
      );
      setDisplayState('SUCCESS');
      setCountdown(5);
    },
    onCancelled: () => {
      setDisplayState('STANDBY');
      setPaymentData(null);
    },
  });

  useContractSigningSync({
    joinCustomerDisplayGroup: true,
    enabled: true,
    onSigningRequested: (payload) => {
      setContractSigningData(payload);
      setContractSignedData(null);
      setDisplayState('CONTRACT_SIGNING');
    },
    onPartiallySigned: (payload) => {
      setContractSigningData((prev) =>
        prev && prev.electronicContractId === payload.electronicContractId
          ? {
              ...prev,
              primarySignedAtUtc: payload.primarySignedAtUtc ?? prev.primarySignedAtUtc,
              secondarySignedAtUtc: payload.secondarySignedAtUtc ?? prev.secondarySignedAtUtc,
            }
          : prev
      );
    },
    onSigned: (payload) => {
      setContractSignedData(payload);
      setDisplayState('CONTRACT_SIGNED');
      setCountdown(6);
    },
  });

  useEffect(() => {
    if (displayState !== 'SUCCESS' && displayState !== 'CONTRACT_SIGNED') return;

    const timer = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          setDisplayState('STANDBY');
          setPaymentData(null);
          setContractSigningData(null);
          setContractSignedData(null);
          return 5;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [displayState]);

  return (
    <div className="fixed inset-0 z-[9999] bg-[#021B1B] text-white flex flex-col justify-between overflow-hidden select-none font-sans">
      <header className="min-h-[76px] py-3 px-4 sm:px-12 bg-[#042626]/80 backdrop-blur-md border-b border-[#064343]/60 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-[12px] bg-[#064343] border border-emerald-400/30 flex items-center justify-center shadow-lg shadow-emerald-950/40 shrink-0">
            <Dumbbell className="w-5 h-5 sm:w-6 sm:h-6 text-emerald-300 stroke-[2.2]" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[18px] sm:text-[20px] font-black tracking-tight text-white font-heading">
                GYM<span className="text-emerald-400">MAX</span>
              </span>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 tracking-wider uppercase whitespace-nowrap">
                Customer Display
              </span>
            </div>
            <p className="text-[11px] text-emerald-200/70 font-medium tracking-wide truncate">
              Hệ thống Dịch vụ &amp; Tiếp đón Khách hàng
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 sm:gap-6 ml-auto">
          <div className="hidden md:flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-950/60 border border-emerald-500/30 text-emerald-300 text-[12px] font-semibold">
            <Radio className="w-3.5 h-3.5 text-emerald-400 animate-pulse" />
            <span>POS Đồng bộ trực tiếp</span>
          </div>

          <div className="text-right">
            <div className="text-[16px] sm:text-[18px] font-mono font-bold text-white flex items-center justify-end gap-1.5">
              <Clock className="w-4 h-4 text-emerald-400" />
              <span>{currentTime}</span>
            </div>
            <p className="text-[10.5px] sm:text-[11px] text-emerald-200/60 capitalize font-medium">{currentDate}</p>
          </div>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center p-4 sm:p-8 lg:p-12 overflow-y-auto">
        {displayState === 'STANDBY' && (
          <div className="w-full max-w-4xl flex flex-col items-center text-center space-y-8 animate-in fade-in duration-300">
            <div className="relative">
              <div className="w-44 h-44 rounded-full bg-gradient-to-tr from-[#064343] to-emerald-500/20 border border-emerald-500/30 flex items-center justify-center p-2 relative shadow-2xl shadow-emerald-900/50">
                <div className="w-full h-full rounded-full border-2 border-dashed border-emerald-400/40 flex items-center justify-center animate-spin-slow">
                  <Scan className="w-20 h-20 text-emerald-300 stroke-[1.8]" />
                </div>
                <div className="absolute inset-0 rounded-full bg-emerald-400/10 animate-ping opacity-30" />
              </div>
              <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full bg-emerald-500 text-slate-950 text-[11px] font-black uppercase tracking-wider shadow-md">
                Camera AI Sẵn sàng
              </div>
            </div>

            <div className="space-y-3 max-w-2xl">
              <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#064343]/60 border border-emerald-400/30 text-emerald-300 text-[13px] font-medium">
                <Sparkles className="w-4 h-4 text-emerald-300" />
                <span>Trạm Check-in &amp; Kiosk Thanh toán Tự động</span>
              </div>
              <h2 className="text-[36px] sm:text-[44px] font-black tracking-tight text-white leading-tight">
                Chào mừng Quý hội viên đến với <span className="text-emerald-400">GymX</span>
              </h2>
              <p className="text-[16px] sm:text-[18px] text-emerald-100/70 leading-relaxed font-light">
                Vui lòng đứng trước camera để nhận diện Check-in khuôn mặt hoặc theo dõi thông tin thanh toán từ quầy Lễ tân.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 w-full max-w-3xl pt-4">
              <div className="p-4 rounded-[12px] bg-[#042626]/60 border border-[#064343] text-left space-y-1">
                <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-400">Face Check-in</span>
                <p className="text-[13px] text-white font-semibold">Tự động nhận diện 0.5s</p>
                <p className="text-[11px] text-emerald-200/60">Không cần mang theo thẻ vật lý</p>
              </div>

              <div className="p-4 rounded-[12px] bg-[#042626]/60 border border-[#064343] text-left space-y-1">
                <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-400">Thanh toán VietQR</span>
                <p className="text-[13px] text-white font-semibold">Chính xác &amp; Nhanh chóng</p>
                <p className="text-[11px] text-emerald-200/60">Quét mã kích hoạt tức thì</p>
              </div>

              <div className="p-4 rounded-[12px] bg-[#042626]/60 border border-[#064343] text-left space-y-1">
                <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-400">Dịch vụ 5 sao</span>
                <p className="text-[13px] text-white font-semibold">Hỗ trợ tận tình tại quầy</p>
                <p className="text-[11px] text-emerald-200/60">Lễ tân luôn sẵn sàng hỗ trợ</p>
              </div>
            </div>
          </div>
        )}

        {displayState === 'CONTRACT_SIGNING' && contractSigningData && (
          <div className="w-full max-w-5xl bg-[#042626]/90 border border-emerald-500/30 rounded-[16px] p-6 sm:p-10 shadow-2xl shadow-emerald-950/80 backdrop-blur-md animate-in fade-in zoom-in-95 duration-200">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-7 space-y-6">
                <div>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-[12px] font-semibold border border-emerald-500/30">
                    <EditPencilIcon className="w-4 h-4 text-emerald-400" color="currentColor" />
                    <span>
                      {contractSigningData.documentType === 'RENEWAL'
                        ? 'Ký phụ lục gia hạn X.509'
                        : contractSigningData.documentType === 'TRANSFER'
                          ? 'Ký biên bản chuyển nhượng 3 bên X.509'
                          : 'Ký hợp đồng điện tử X.509'}
                    </span>
                  </span>
                  <h3 className="text-[28px] sm:text-[34px] font-black text-white mt-2 leading-tight">
                    {contractSigningData.packageName}
                  </h3>
                  <p className="text-[14px] text-emerald-200/80 mt-1">
                    {contractSigningData.documentType === 'TRANSFER' ? 'Bên chuyển: ' : 'Hội viên: '}
                    <span className="font-bold text-white">{contractSigningData.memberFullName}</span>
                    {contractSigningData.memberCode && (
                      <span className="ml-2 font-mono text-emerald-400">({contractSigningData.memberCode})</span>
                    )}
                  </p>
                  {contractSigningData.documentType === 'TRANSFER' && contractSigningData.secondaryMemberFullName && (
                    <p className="text-[14px] text-emerald-200/80 mt-0.5">
                      Bên nhận:{' '}
                      <span className="font-bold text-white">{contractSigningData.secondaryMemberFullName}</span>
                      {contractSigningData.secondaryMemberCode && (
                        <span className="ml-2 font-mono text-emerald-400">({contractSigningData.secondaryMemberCode})</span>
                      )}
                    </p>
                  )}
                </div>

                <div className="p-5 rounded-[12px] bg-[#021B1B] border border-[#064343] space-y-2">
                  <div className="flex items-center justify-between text-[13px]">
                    <span className="text-emerald-200/70">Số hợp đồng:</span>
                    <span className="font-mono font-bold text-white">{contractSigningData.contractNumber}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[12px] font-bold uppercase tracking-wider text-emerald-400">
                      Giá trị hợp đồng
                    </span>
                    <span className="text-[28px] sm:text-[34px] font-black text-emerald-300 tracking-tight leading-none">
                      {formatSalaryNumber(contractSigningData.finalTotalAmount)} ₫
                    </span>
                  </div>
                </div>

                <div className="p-4 rounded-[12px] bg-[#021B1B]/70 border border-emerald-500/20 text-[13.5px] text-emerald-100/85 space-y-1.5">
                  <p className="font-semibold text-white">Hướng dẫn ký nhanh qua Email:</p>
                  <p>1. Mở Email mời ký điện tử từ GymX trên điện thoại của Quý khách.</p>
                  <p>2. Đọc kỹ điều khoản, vẽ chữ ký tay và tick xác nhận đồng ý.</p>
                  <p>3. Bấm Xác nhận &amp; Ký để hệ thống niêm phong PDF bằng chứng thư số X.509.</p>
                </div>
              </div>

              <div className="lg:col-span-5 flex flex-col items-center justify-center">
                {contractSigningData.documentType === 'TRANSFER' ? (
                  <div className="grid grid-cols-2 gap-3 w-full">
                    <div className="p-4 rounded-[14px] bg-white text-slate-900 flex flex-col items-center justify-center shadow-xl min-h-[210px] text-center">
                      <span className="text-[11px] font-bold text-[#064343] uppercase mb-3">
                        Bên A · Chuyển nhượng
                      </span>
                      {contractSigningData.primarySignedAtUtc ? (
                        <div className="flex flex-col items-center justify-center text-emerald-700 gap-1.5">
                          <CheckCircle2 className="w-10 h-10 text-emerald-600" />
                          <span className="text-xs font-bold">Đã ký xong</span>
                        </div>
                      ) : (
                        <div className="flex flex-col items-center justify-center text-slate-600 gap-1.5">
                          <Mail className="w-9 h-9 text-[#064343]" />
                          <span className="text-xs font-semibold text-slate-800">Kiểm tra Email để ký</span>
                        </div>
                      )}
                      <p className="text-[11px] font-semibold text-slate-800 mt-3 truncate max-w-full">
                        {contractSigningData.memberFullName}
                      </p>
                    </div>
                    <div className="p-4 rounded-[14px] bg-white text-slate-900 flex flex-col items-center justify-center shadow-xl min-h-[210px] text-center">
                      <span className="text-[11px] font-bold text-[#064343] uppercase mb-3">
                        Bên B · Nhận chuyển
                      </span>
                      {contractSigningData.secondarySignedAtUtc ? (
                        <div className="flex flex-col items-center justify-center text-emerald-700 gap-1.5">
                          <CheckCircle2 className="w-10 h-10 text-emerald-600" />
                          <span className="text-xs font-bold">Đã ký xong</span>
                        </div>
                      ) : (
                        <div className="flex flex-col items-center justify-center text-slate-600 gap-1.5">
                          <Mail className="w-9 h-9 text-[#064343]" />
                          <span className="text-xs font-semibold text-slate-800">Kiểm tra Email để ký</span>
                        </div>
                      )}
                      <p className="text-[11px] font-semibold text-slate-800 mt-3 truncate max-w-full">
                        {contractSigningData.secondaryMemberFullName}
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="w-full max-w-[340px] p-6 rounded-[16px] bg-white text-slate-900 flex flex-col items-center text-center shadow-2xl ring-4 ring-emerald-500/30 space-y-4">
                    <div className="w-full flex items-center justify-between pb-3 border-b border-slate-200">
                      <span className="text-[12px] font-bold text-slate-700 uppercase tracking-wider">GymX e-Contract</span>
                      <span className="text-[11px] font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-[4px]">
                        X.509 Email Link
                      </span>
                    </div>
                    <div className="w-16 h-16 rounded-full bg-emerald-50 border border-emerald-200 flex items-center justify-center">
                      <Mail className="w-8 h-8 text-[#064343]" />
                    </div>
                    <div className="space-y-1">
                      <p className="text-[15px] font-bold text-slate-900">Vui lòng kiểm tra Email để ký</p>
                      <p className="text-[12px] text-slate-500 leading-relaxed">
                        Liên kết ký bảo mật đã được gửi riêng tới hộp thư cá nhân của Quý khách.
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {displayState === 'CONTRACT_SIGNED' && contractSignedData && (
          <div className="w-full max-w-2xl bg-[#042626]/90 border border-emerald-400/40 rounded-[20px] p-8 sm:p-10 text-center space-y-5 shadow-2xl animate-in fade-in zoom-in-95 duration-200">
            <div className="w-20 h-20 rounded-full bg-emerald-500/20 border-2 border-emerald-400 text-emerald-300 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-11 h-11" />
            </div>
            <div className="space-y-2">
              <h3 className="text-[28px] sm:text-[34px] font-black text-white">
                Đã ký số hợp đồng thành công!
              </h3>
              <p className="text-[15px] text-emerald-100/80">
                Cảm ơn <strong className="text-white">{contractSignedData.memberFullName}</strong> đã hoàn tất ký hợp đồng{' '}
                <strong className="text-emerald-300">{contractSignedData.contractNumber}</strong>.
              </p>
              <p className="text-[13px] text-emerald-200/70">
                Bản PDF có chữ ký số X.509 đang được gửi về Email của Quý khách. Vui lòng tiếp tục bước thanh toán tại quầy.
              </p>
            </div>
            <p className="text-xs text-emerald-300/70">Tự động quay về màn hình chờ sau {countdown}s...</p>
          </div>
        )}

        {displayState === 'PAYMENT' && paymentData && (
          <div className="w-full max-w-5xl bg-[#042626]/90 border border-emerald-500/30 rounded-[16px] p-6 sm:p-10 shadow-2xl shadow-emerald-950/80 backdrop-blur-md animate-in fade-in zoom-in-95 duration-200">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-7 space-y-6">
                <div>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-[12px] font-semibold border border-emerald-500/30">
                    <ShieldCheck className="w-4 h-4 text-emerald-400" />
                    <span>Thông tin thanh toán dịch vụ</span>
                  </span>
                  <h3 className="text-[28px] sm:text-[34px] font-black text-white mt-2 leading-tight">
                    {paymentData.packageName}
                  </h3>
                  <p className="text-[14px] text-emerald-200/70 mt-1">
                    Hội viên: <span className="font-bold text-white">{paymentData.memberName}</span>
                    {paymentData.memberCode && (
                      <span className="ml-2 font-mono text-emerald-400">({paymentData.memberCode})</span>
                    )}
                  </p>
                </div>

                <div className="p-5 rounded-[12px] bg-[#021B1B] border border-[#064343] space-y-2">
                  <span className="text-[12px] font-bold uppercase tracking-wider text-emerald-400">
                    Số tiền cần thanh toán
                  </span>
                  <div className="text-[36px] sm:text-[44px] font-black text-emerald-300 tracking-tight leading-none">
                    {formatSalaryNumber(paymentData.amount)} <span className="text-[26px]">₫</span>
                  </div>
                </div>

                {(paymentData.paymentMethod === 'VIETQR' ||
                  paymentData.paymentMethod === 'ONLINE_GATEWAY') && (
                  <div className="space-y-2.5 text-[14px] p-4 rounded-[12px] bg-[#021B1B]/60 border border-emerald-500/20">
                    <div className="flex items-center justify-between pb-2 border-b border-emerald-900/40">
                      <span className="text-emerald-200/60">Ngân hàng thụ hưởng:</span>
                      <span className="font-bold text-white">{paymentData.bankName || 'MB Bank (Quân Đội)'}</span>
                    </div>

                    <div className="flex items-center justify-between pb-2 border-b border-emerald-900/40">
                      <span className="text-emerald-200/60">Số tài khoản:</span>
                      <span className="font-mono font-bold text-emerald-300 text-[16px]">
                        {paymentData.accountNo || '0901234567'}
                      </span>
                    </div>

                    <div className="flex items-center justify-between pb-2 border-b border-emerald-900/40">
                      <span className="text-emerald-200/60">Chủ tài khoản:</span>
                      <span className="font-bold text-white uppercase">
                        {paymentData.accountName || 'GYMX FITNESS AND YOGA'}
                      </span>
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="text-emerald-200/60">Nội dung chuyển khoản:</span>
                      <span className="font-mono font-bold text-white bg-emerald-900/60 px-2.5 py-1 rounded-[6px] border border-emerald-500/30">
                        {paymentData.transferContent}
                      </span>
                    </div>
                  </div>
                )}

                {paymentData.paymentMethod === 'CASH' && (
                  <div className="p-5 rounded-[12px] bg-[#021B1B]/80 border border-emerald-500/30 space-y-4">
                    <div className="flex items-center gap-3 text-emerald-300">
                      <Banknote className="w-6 h-6 stroke-[2.2]" />
                      <span className="text-[16px] font-bold">Hình thức: Tiền mặt tại quầy</span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-emerald-900/60">
                      <div>
                        <span className="text-[12px] text-emerald-200/60">Tiền khách đưa:</span>
                        <p className="text-[20px] font-bold text-white mt-0.5">
                          {paymentData.cashGiven ? `${formatSalaryNumber(paymentData.cashGiven)} ₫` : 'Đang nhập...'}
                        </p>
                      </div>

                      <div>
                        <span className="text-[12px] text-emerald-200/60">Tiền thối lại:</span>
                        <p className="text-[20px] font-bold text-emerald-400 mt-0.5">
                          {paymentData.changeAmount !== undefined && paymentData.changeAmount >= 0
                            ? `${formatSalaryNumber(paymentData.changeAmount)} ₫`
                            : '—'}
                        </p>
                      </div>
                    </div>

                    <p className="text-[12px] text-emerald-200/60 italic">
                      Quý khách vui lòng kiểm tra kỹ tiền thừa trước khi rời quầy Lễ tân.
                    </p>
                  </div>
                )}
              </div>

              <div className="lg:col-span-5 flex flex-col items-center justify-center">
                {(paymentData.paymentMethod === 'VIETQR' ||
                  paymentData.paymentMethod === 'ONLINE_GATEWAY') && (
                  <div className="w-full max-w-[340px] p-5 rounded-[16px] bg-white text-slate-900 flex flex-col items-center shadow-2xl ring-4 ring-emerald-500/30">
                    <div className="w-full flex items-center justify-between pb-3 border-b border-slate-200 mb-3">
                      <span className="text-[12px] font-bold text-slate-700 uppercase tracking-wider">VietQR 24/7</span>
                      <span className="text-[11px] font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-[4px]">
                        Napas 247
                      </span>
                    </div>

                    <div className="w-[260px] h-[260px] relative flex items-center justify-center p-1 bg-white">
                      {paymentData.qrUrl ? (
                        <img
                          src={paymentData.qrUrl}
                          alt="VietQR Sharp"
                          className="w-full h-full object-contain"
                        />
                      ) : (
                        <QrCode className="w-32 h-32 text-slate-400 animate-pulse" />
                      )}
                    </div>

                    <div className="w-full text-center mt-3 pt-3 border-t border-slate-200">
                      <p className="text-[13px] font-bold text-slate-900">Quét mã bằng mọi App Ngân hàng</p>
                      <p className="text-[11px] text-slate-500 mt-0.5">Hệ thống tự động điền số tiền &amp; nội dung</p>
                    </div>
                  </div>
                )}

                {paymentData.paymentMethod === 'CASH' && (
                  <div className="w-full max-w-[340px] p-8 rounded-[16px] bg-[#021B1B] border border-emerald-500/30 flex flex-col items-center text-center space-y-4">
                    <div className="w-20 h-20 rounded-full bg-emerald-500/20 text-emerald-300 flex items-center justify-center">
                      <Banknote className="w-10 h-10 stroke-[2]" />
                    </div>
                    <div>
                      <h4 className="text-[18px] font-bold text-white">Thanh toán trực tiếp</h4>
                      <p className="text-[13px] text-emerald-200/70 mt-1">
                        Vui lòng gửi tiền mặt cho nhân viên Lễ tân để hoàn tất kích hoạt gói tập.
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {displayState === 'SUCCESS' && paymentData && (
          <div className="w-full max-w-2xl bg-[#042626]/90 border border-emerald-400/40 rounded-[20px] p-8 sm:p-12 text-center space-y-6 shadow-2xl shadow-emerald-900/60 backdrop-blur-md animate-in zoom-in-95 duration-300">
            <div className="relative w-24 h-24 mx-auto">
              <div className="w-full h-full rounded-full bg-emerald-500 text-slate-950 flex items-center justify-center shadow-lg shadow-emerald-500/40">
                <CheckCircle2 className="w-14 h-14 stroke-[2.8]" />
              </div>
              <div className="absolute inset-0 rounded-full bg-emerald-400 animate-ping opacity-40" />
            </div>

            <div className="space-y-2">
              <h2 className="text-[32px] sm:text-[38px] font-black text-white tracking-tight">
                GIAO DỊCH THÀNH CÔNG!
              </h2>
              <p className="text-[16px] text-emerald-200/80 font-medium">
                Cảm ơn Quý hội viên <span className="font-bold text-white">{paymentData.memberName}</span>!
              </p>
            </div>

            <div className="p-5 rounded-[12px] bg-[#021B1B] border border-[#064343] space-y-3 text-[14px]">
              <div className="flex items-center justify-between">
                <span className="text-emerald-200/60">Dịch vụ:</span>
                <span className="font-bold text-white">{paymentData.packageName}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-emerald-200/60">Số tiền:</span>
                <span className="font-black text-emerald-300 text-[16px]">
                  {formatSalaryNumber(paymentData.amount)} ₫
                </span>
              </div>
              {paymentData.invoiceCode && (
                <div className="flex items-center justify-between">
                  <span className="text-emerald-200/60">Mã hóa đơn:</span>
                  <span className="font-mono font-bold text-white">{paymentData.invoiceCode}</span>
                </div>
              )}
            </div>

            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-emerald-950/80 border border-emerald-500/30 text-emerald-300 text-[13px] font-semibold">
              <Clock className="w-4 h-4 text-emerald-400" />
              <span>Trở về màn hình chờ sau {countdown} giây...</span>
            </div>
          </div>
        )}
      </main>

      <footer className="h-[60px] px-8 sm:px-12 bg-[#042626]/80 backdrop-blur-md border-t border-[#064343]/60 flex items-center justify-between text-[12px] text-emerald-200/70">
        <div className="flex items-center gap-6">
          <div className="flex items-center gap-1.5">
            <Wifi className="w-4 h-4 text-emerald-400" />
            <span>WiFi: <strong className="text-white">GymX-Guest</strong> (Pass: <strong className="text-white">gymxfitness</strong>)</span>
          </div>

          <div className="hidden sm:flex items-center gap-1.5">
            <Phone className="w-4 h-4 text-emerald-400" />
            <span>Hotline hỗ trợ: <strong className="text-white">1900 8888</strong></span>
          </div>
        </div>

        <div>
          <span>GymX Center • Chúc Quý hội viên có buổi tập hiệu quả!</span>
        </div>
      </footer>
    </div>
  );
}
