'use client';

import React from 'react';
import { Dumbbell } from 'lucide-react';

interface AuthRedirectLoaderProps {
  mode: 'checking' | 'redirecting';
  fullName?: string | null;
  roleLabel?: string | null;
}

export function AuthRedirectLoader({
  mode,
  fullName,
  roleLabel,
}: AuthRedirectLoaderProps) {
  const isRedirecting = mode === 'redirecting';

  return (
    <div className="w-full max-w-[420px] sm:max-w-[460px] min-[1680px]:max-w-[520px] mx-auto animate-in fade-in duration-200">
      <div className="bg-white/95 backdrop-blur-md rounded-[22px] sm:rounded-[26px] min-[1680px]:rounded-[28px] shadow-[0_8px_32px_rgba(0,0,0,0.22)] px-6 py-9 sm:px-10 sm:py-11 min-[1680px]:px-12 min-[1680px]:py-12 text-center border border-white/60">
        <div className="relative w-14 h-14 sm:w-16 sm:h-16 min-[1680px]:w-[72px] min-[1680px]:h-[72px] mx-auto mb-5 flex items-center justify-center">
          <div className="absolute inset-0 rounded-full border-[3px] border-[#E2E8F0] border-t-[#064343] border-r-[#0D9488] animate-spin" />
          <div className="w-10 h-10 sm:w-11 sm:h-11 min-[1680px]:w-12 min-[1680px]:h-12 rounded-full bg-[#064343] flex items-center justify-center shadow-xs">
            <Dumbbell className="w-5 h-5 sm:w-6 sm:h-6 text-white" />
          </div>
        </div>

        <h2 className="font-heading font-bold text-[18px] sm:text-[20px] min-[1680px]:text-[22px] text-[#011010] leading-snug">
          {isRedirecting && fullName
            ? `Chào mừng trở lại, ${fullName}`
            : 'Đang kiểm tra phiên đăng nhập'}
        </h2>

        <p className="font-sans text-[12.5px] sm:text-[13.5px] min-[1680px]:text-[14px] text-[#64748B] mt-2 leading-relaxed">
          {isRedirecting
            ? `Đang chuyển bạn vào không gian làm việc ${roleLabel || 'GymX'}...`
            : 'Vui lòng chờ trong giây lát để xác thực quyền truy cập của bạn.'}
        </p>

        <div className="mt-6 flex items-center justify-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-[#064343] animate-bounce [animation-delay:-0.3s]" />
          <span className="w-2 h-2 rounded-full bg-[#064343]/70 animate-bounce [animation-delay:-0.15s]" />
          <span className="w-2 h-2 rounded-full bg-[#0D9488] animate-bounce" />
        </div>
      </div>
    </div>
  );
}
