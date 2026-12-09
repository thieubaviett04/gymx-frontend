'use client';

import React from 'react';
import { PanelLeftClose, PanelLeftOpen, QrCode } from 'lucide-react';
import { NotificationBell } from '@/components/shared';
import { useUiStore } from '@/lib/store/uiStore';

interface ReceptionistHeaderProps {
  onToggleSidebar?: () => void;
  title?: string;
}

export function ReceptionistHeader({ onToggleSidebar, title = 'Quầy lễ tân' }: ReceptionistHeaderProps) {
  const { headerRightContent, isMobileMenuOpen } = useUiStore();

  return (
    <header className="sticky top-0 z-30 h-16 bg-white/95 backdrop-blur-md border-b border-[#E5E7EB] px-4 md:px-6 flex items-center justify-between gap-4">
      <div className="flex items-center gap-3 md:gap-4 min-w-0">
        {onToggleSidebar && (
          <button
            type="button"
            onClick={onToggleSidebar}
            className="lg:hidden group/navtoggle relative p-2 -ml-1 rounded-xl text-[#475569] hover:bg-[#F3F4F6] hover:text-[#0F172A] active:scale-90 transition-all duration-200 shrink-0 cursor-pointer inline-flex items-center justify-center"
            aria-label="Bật/tắt thanh điều hướng"
          >
            <span className="relative flex items-center justify-center w-5 h-5">
              <PanelLeftClose
                className={`w-[18px] h-[18px] stroke-[1.75] absolute transition-all duration-200 ${
                  isMobileMenuOpen
                    ? 'opacity-100 scale-100 rotate-0'
                    : 'opacity-0 scale-75 -rotate-12 pointer-events-none'
                }`}
              />
              <PanelLeftOpen
                className={`w-[18px] h-[18px] stroke-[1.75] absolute transition-all duration-200 ${
                  !isMobileMenuOpen
                    ? 'opacity-100 scale-100 rotate-0'
                    : 'opacity-0 scale-75 rotate-12 pointer-events-none'
                }`}
              />
            </span>
          </button>
        )}
        <h1 className="text-base md:text-lg font-bold text-foreground font-heading truncate">
          {title}
        </h1>
      </div>

      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        {headerRightContent && (
          <div className="flex items-center gap-2">{headerRightContent}</div>
        )}
        <button className="hidden sm:flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-primary hover:bg-primary-hover text-primary-foreground text-xs font-semibold shadow-sm transition-all">
          <QrCode className="w-3.5 h-3.5" />
          <span>Check-in nhanh</span>
        </button>

        <NotificationBell />

        <div className="w-8 h-8 rounded-full bg-secondary text-white flex items-center justify-center font-bold text-xs ring-2 ring-primary/40 cursor-pointer">
          LT
        </div>
      </div>
    </header>
  );
}

export default ReceptionistHeader;
