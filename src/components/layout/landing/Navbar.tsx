'use client';

import React, { useState } from 'react';
import { Link, usePathname } from '@/i18n/routing';
import { Menu, X } from 'lucide-react';
import { PopArrowUpRightIcon } from '@/components/ui/icons';
import LandingSectionLink from './LandingSectionLink';

export default function Navbar() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const pathname = usePathname();

  const handleLogoClick = (event: React.MouseEvent<HTMLAnchorElement>) => {
    if (pathname === '/') {
      event.preventDefault();
      window.scrollTo({ top: 0, behavior: 'smooth' });
      if (window.location.hash) {
        window.history.replaceState(null, '', window.location.pathname);
      }
    }
  };

  return (
    <nav className="sticky top-0 z-50 bg-[#090B0A]/95 backdrop-blur-md border-b border-[#343934]">
      <div className="max-w-[1360px] mx-auto px-5 sm:px-8 lg:px-12 h-16 flex items-center justify-between gap-4">
        <Link href="/" onClick={handleLogoClick} className="flex items-center gap-2 shrink-0 group">
          <span className="text-[20px] font-bold tracking-[-0.02em] text-white font-heading">
            GYM
          </span>
          <span className="px-2 py-0.5 bg-[#064343] text-white text-[18px] font-bold tracking-tight font-heading group-hover:bg-[#0D6E6E] transition-colors">
            X
          </span>
          <span className="hidden sm:inline-block text-[10px] font-bold uppercase tracking-[0.16em] text-[#CBD5E1] pl-2 border-l border-[#343934]">
            TRAINING CLUB
          </span>
        </Link>

        <div className="hidden lg:flex items-center gap-7 text-[11px] font-bold uppercase tracking-[0.1em] text-[#E2E8F0]">
          <LandingSectionLink sectionId="goals" className="hover:text-[#2DD4BF] transition-colors">
            Mục tiêu
          </LandingSectionLink>
          <LandingSectionLink sectionId="services" className="hover:text-[#2DD4BF] transition-colors">
            Dịch vụ
          </LandingSectionLink>
          <LandingSectionLink sectionId="process" className="hover:text-[#2DD4BF] transition-colors">
            Lộ trình
          </LandingSectionLink>
          <LandingSectionLink sectionId="pricing" className="hover:text-[#2DD4BF] transition-colors">
            Gói tập
          </LandingSectionLink>
          <LandingSectionLink sectionId="trainers" className="hover:text-[#2DD4BF] transition-colors">
            Huấn luyện viên
          </LandingSectionLink>
          <LandingSectionLink sectionId="amenities" className="hover:text-[#2DD4BF] transition-colors">
            Không gian
          </LandingSectionLink>
        </div>

        <div className="hidden md:flex items-center shrink-0">
          <Link
            href="/contact"
            className="inline-flex items-center gap-2 px-5 py-2.5 text-[11px] font-bold uppercase tracking-[0.1em] text-white bg-[#064343] hover:bg-[#0D6E6E] border border-[#2DD4BF]/50 transition-colors"
          >
            <span>ĐẶT LỊCH TƯ VẤN</span>
            <PopArrowUpRightIcon size={14} />
          </Link>
        </div>

        <button
          type="button"
          onClick={() => setMobileMenuOpen((prev) => !prev)}
          className="lg:hidden p-2.5 text-white hover:bg-[#171B18] border border-[#343934] cursor-pointer"
          aria-label="Mở menu điều hướng"
        >
          {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {mobileMenuOpen && (
        <div className="lg:hidden px-5 pt-3 pb-5 bg-[#090B0A] border-b border-[#343934] space-y-2">
          <LandingSectionLink
            sectionId="goals"
            onClick={() => setMobileMenuOpen(false)}
            className="block py-2 text-[12px] font-bold uppercase tracking-[0.1em] text-[#E2E8F0] hover:text-[#2DD4BF]"
          >
            Mục tiêu
          </LandingSectionLink>
          <LandingSectionLink
            sectionId="services"
            onClick={() => setMobileMenuOpen(false)}
            className="block py-2 text-[12px] font-bold uppercase tracking-[0.1em] text-[#E2E8F0] hover:text-[#2DD4BF]"
          >
            Dịch vụ
          </LandingSectionLink>
          <LandingSectionLink
            sectionId="process"
            onClick={() => setMobileMenuOpen(false)}
            className="block py-2 text-[12px] font-bold uppercase tracking-[0.1em] text-[#E2E8F0] hover:text-[#2DD4BF]"
          >
            Lộ trình
          </LandingSectionLink>
          <LandingSectionLink
            sectionId="pricing"
            onClick={() => setMobileMenuOpen(false)}
            className="block py-2 text-[12px] font-bold uppercase tracking-[0.1em] text-[#E2E8F0] hover:text-[#2DD4BF]"
          >
            Gói tập
          </LandingSectionLink>
          <LandingSectionLink
            sectionId="trainers"
            onClick={() => setMobileMenuOpen(false)}
            className="block py-2 text-[12px] font-bold uppercase tracking-[0.1em] text-[#E2E8F0] hover:text-[#2DD4BF]"
          >
            Huấn luyện viên
          </LandingSectionLink>
          <LandingSectionLink
            sectionId="amenities"
            onClick={() => setMobileMenuOpen(false)}
            className="block py-2 text-[12px] font-bold uppercase tracking-[0.1em] text-[#E2E8F0] hover:text-[#2DD4BF]"
          >
            Không gian
          </LandingSectionLink>
          <div className="pt-3 border-t border-[#343934]">
            <Link
              href="/contact"
              onClick={() => setMobileMenuOpen(false)}
              className="w-full text-center py-3 text-[11px] font-bold uppercase tracking-[0.1em] bg-[#064343] text-white block border border-[#2DD4BF]/50"
            >
              ĐẶT LỊCH TƯ VẤN
            </Link>
          </div>
        </div>
      )}
    </nav>
  );
}
