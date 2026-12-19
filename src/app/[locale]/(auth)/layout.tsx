'use client';

import React from 'react';
import { usePathname } from 'next/navigation';
import { Link } from '@/i18n/routing';
import { ArrowLeft } from 'lucide-react';
import { GymXLogo } from '@/components/shared';

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isAuthBg =
    pathname?.includes('/register') ||
    pathname?.includes('/verify-email') ||
    pathname?.includes('/login') ||
    pathname?.includes('/forgot-password') ||
    pathname?.includes('/reset-password');

  return (
    <div
      className={`min-h-screen ${
        isAuthBg ? 'bg-[#011010]' : 'bg-[#F8FAFC]'
      } text-foreground font-sans flex flex-col justify-between selection:bg-[#064343] selection:text-white relative overflow-x-hidden`}
    >
      {isAuthBg ? (
        <div
          className="absolute inset-0 bg-cover bg-center bg-no-repeat z-0"
          style={{ backgroundImage: `url('/images/auth/auth-bg.png')` }}
        >
          <div className="absolute inset-0 bg-[#011010]/55 backdrop-blur-[2px]" />
        </div>
      ) : (
        <>
          <div className="absolute top-0 right-0 w-[550px] h-[550px] bg-[radial-gradient(circle_at_center,rgba(6,67,67,0.08),transparent_70%)] pointer-events-none" />
          <div className="absolute bottom-0 left-0 w-[550px] h-[550px] bg-[radial-gradient(circle_at_center,rgba(6,67,67,0.06),transparent_70%)] pointer-events-none" />
        </>
      )}

      <header className="px-4 sm:px-6 lg:px-8 py-3 min-[1680px]:py-4 max-w-7xl mx-auto w-full flex items-center justify-between z-10 shrink-0">
        <Link href="/" className="flex items-center group" title="GYMX">
          <GymXLogo
            variant={isAuthBg ? 'dark' : 'light'}
            size="sm"
            className="group-hover:opacity-90 transition-opacity"
          />
        </Link>

        <Link
          href="/"
          className={`inline-flex items-center gap-1.5 text-[11.5px] sm:text-[12px] min-[1680px]:text-[13px] font-semibold transition-all px-3 py-1.5 min-[1680px]:px-3.5 min-[1680px]:py-2 rounded-[10px] border shadow-2xs ${
            isAuthBg
              ? 'bg-white hover:bg-slate-50 text-[#011010] border-white/60 shadow-md'
              : 'bg-white hover:bg-slate-50 text-[#111827] border-slate-300'
          }`}
        >
          <ArrowLeft className="w-3.5 h-3.5 min-[1680px]:w-4 min-[1680px]:h-4" />
          <span>Về trang chủ</span>
        </Link>
      </header>

      <main className="flex-1 flex items-center justify-center px-3.5 sm:px-5 pt-2 pb-10 sm:pb-14 min-[1680px]:pb-16 z-10">
        {children}
      </main>
    </div>
  );
}
