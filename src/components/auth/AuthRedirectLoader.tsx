'use client';

import React from 'react';
import { GymXLogo } from '@/components/shared';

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
    <div className="w-full max-w-[356px] sm:max-w-[392px] min-[1680px]:max-w-[468px] mx-auto animate-in fade-in duration-200">
      <div className="bg-white/95 backdrop-blur-md rounded-[18px] sm:rounded-[20px] min-[1680px]:rounded-[24px] shadow-[0_8px_32px_rgba(0,0,0,0.22)] px-5 py-7 sm:px-7 sm:py-8 min-[1680px]:px-9 min-[1680px]:py-10 text-center border border-white/60">
        <div className="flex justify-center mb-3.5 sm:mb-4 min-[1680px]:mb-5">
          <GymXLogo variant="light" size="sm" />
        </div>

        <h2 className="font-heading font-bold text-[16px] sm:text-[18px] min-[1680px]:text-[21px] text-[#011010] leading-snug">
          {isRedirecting && fullName
            ? `Chào mừng trở lại, ${fullName}`
            : 'Đang kiểm tra phiên đăng nhập'}
        </h2>

        <p className="font-sans text-[11.5px] sm:text-[12.5px] min-[1680px]:text-[13.5px] text-[#64748B] mt-1.5 leading-relaxed">
          {isRedirecting
            ? `Đang chuyển bạn vào không gian làm việc ${roleLabel || 'GymX'}...`
            : 'Vui lòng chờ trong giây lát để xác thực quyền truy cập của bạn.'}
        </p>

        <div className="mt-5 flex items-center justify-center gap-1.5">
          <span className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-[#064343] animate-bounce [animation-delay:-0.3s]" />
          <span className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-[#064343]/70 animate-bounce [animation-delay:-0.15s]" />
          <span className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-[#0D9488] animate-bounce" />
        </div>
      </div>
    </div>
  );
}
