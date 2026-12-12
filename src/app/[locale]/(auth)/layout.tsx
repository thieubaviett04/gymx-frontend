'use client';

import React from 'react';
import { usePathname } from 'next/navigation';
import { Link } from '@/i18n/routing';
import { Dumbbell, ArrowLeft } from 'lucide-react';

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

      <header className="px-4 sm:px-6 min-[1680px]:px-8 py-3 sm:py-3.5 min-[1680px]:py-4 max-w-7xl mx-auto w-full flex items-center justify-between z-10 shrink-0">
        <Link href="/" className="flex items-center gap-2 sm:gap-2.5 group">
          <div className="w-8 h-8 sm:w-9 sm:h-9 min-[1680px]:w-10 min-[1680px]:h-10 rounded-xl bg-[#064343] border border-white/15 flex items-center justify-center shadow-sm group-hover:scale-105 transition-transform">
            <Dumbbell className="w-4 h-4 sm:w-5 sm:h-5 text-white" />
          </div>
          <span
            className={`text-lg sm:text-xl min-[1680px]:text-2xl font-bold tracking-tight font-heading transition-colors ${
              isAuthBg ? 'text-white drop-shadow-sm' : 'text-[#0F172A]'
            }`}
          >
            GYM<span className={isAuthBg ? 'text-[#5EEAD4]' : 'text-[#064343]'}>X</span>
          </span>
        </Link>

        <Link
          href="/"
          className={`inline-flex items-center gap-1.5 sm:gap-2 text-[11.5px] sm:text-xs font-semibold transition-all px-3 py-1.5 sm:px-3.5 sm:py-2 rounded-xl border shadow-2xs ${
            isAuthBg
              ? 'bg-white hover:bg-slate-50 text-[#011010] border-white/60 shadow-md'
              : 'bg-white hover:bg-slate-50 text-[#111827] border-slate-300'
          }`}
        >
          <ArrowLeft className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          <span>Về trang chủ</span>
        </Link>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-3 sm:py-5 min-[1680px]:py-8 z-10">
        {children}
      </main>

      <footer
        className={`py-2.5 sm:py-3 min-[1680px]:py-4 text-center text-[11px] sm:text-xs border-t z-10 shrink-0 transition-colors ${
          isAuthBg ? 'text-white/75 border-white/10' : 'text-[#525252] border-[#E5E5E5]'
        }`}
      >
        © 2026 GymX Platform. All rights reserved.
      </footer>
    </div>
  );
}
