'use client';

import React from 'react';
import { Link } from '@/i18n/routing';
import { PopArrowDownIcon, PopArrowUpRightIcon } from '@/components/ui/icons';
import { coreServices } from './data';
import LandingSectionLink from './LandingSectionLink';

export default function HeroSection() {
  return (
    <section className="relative bg-[#090B0A] overflow-hidden border-b border-[#343934]">
      <div className="max-w-[1360px] mx-auto relative min-h-[580px] lg:min-h-[650px] flex items-center px-5 sm:px-8 lg:px-12 py-16 lg:py-24">
        <div className="lg:w-[54%] relative z-20 space-y-6">
          <div className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.16em] text-[#CBD5E1]">
            <span className="w-2 h-2 bg-[#2DD4BF]" />
            <span>GYMX TRAINING CLUB</span>
          </div>

          <h1 className="text-[44px] sm:text-[64px] xl:text-[76px] font-bold uppercase tracking-[-0.025em] leading-[1.16] font-heading text-white">
            TẬP KHỎE.
            <br />
            BÀI BẢN.
            <br />
            <span className="text-[#2DD4BF]">BỀN VỮNG.</span>
          </h1>

          <p className="text-[15px] sm:text-[16px] text-[#E2E8F0] max-w-md leading-relaxed font-normal">
            Gói tập minh bạch. Chứng chỉ HLV xác minh. Tư vấn lộ trình trực tiếp tại quầy GymX.
          </p>

          <div className="flex flex-wrap items-center gap-3.5 pt-2">
            <Link
              href="/contact"
              className="px-7 py-3.5 bg-[#064343] hover:bg-[#0D6E6E] border border-[#2DD4BF]/60 text-white text-[12px] font-bold uppercase tracking-[0.1em] inline-flex items-center gap-2 transition-colors duration-200"
            >
              <span>ĐẶT LỊCH TẠI QUẦY</span>
              <PopArrowUpRightIcon size={15} />
            </Link>
            <LandingSectionLink
              sectionId="pricing"
              className="px-7 py-3.5 bg-transparent hover:bg-white/10 border-2 border-white text-white text-[12px] font-bold uppercase tracking-[0.1em] inline-flex items-center gap-2 transition-colors duration-200"
            >
              <span>XEM BẢNG GÓI</span>
              <PopArrowDownIcon size={15} className="text-[#2DD4BF]" />
            </LandingSectionLink>
          </div>
        </div>

        <div className="hidden lg:block absolute top-0 bottom-0 right-12 w-[54%] overflow-hidden pointer-events-none">
          <img
            src="https://images.unsplash.com/photo-1534438327276-14e5300c3a48?auto=format&fit=crop&w=1600&q=80"
            alt="Không gian tập luyện GymX"
            className="w-full h-full object-cover object-center opacity-80"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#090B0A] via-[#090B0A]/65 via-30% to-transparent" />
          <div className="absolute inset-0 bg-gradient-to-l from-[#090B0A] via-[#090B0A]/30 via-15% to-transparent" />
          <div className="absolute inset-0 bg-gradient-to-b from-[#090B0A] via-transparent via-22% to-transparent" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#090B0A] via-[#090B0A]/35 via-20% to-transparent" />
        </div>
      </div>

      <div className="relative z-20 border-t border-[#343934] bg-[#090B0A]">
        <div className="max-w-[1360px] mx-auto px-5 sm:px-8 lg:px-12 py-6 grid grid-cols-1 sm:grid-cols-3 gap-6 text-center">
          <div className="sm:border-r sm:border-[#343934] sm:px-4">
            <p className="text-[16px] font-bold uppercase tracking-[0.02em] text-white font-heading">
              GÓI TẬP CÔNG KHAI
            </p>
            <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#CBD5E1] mt-1">
              GIÁ NIÊM YẾT TRỰC TIẾP TỪ HỆ THỐNG
            </p>
          </div>
          <div className="sm:border-r sm:border-[#343934] sm:px-4">
            <p className="text-[16px] font-bold uppercase tracking-[0.02em] text-white font-heading">
              HLV XÁC MINH CHỨNG CHỈ
            </p>
            <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#CBD5E1] mt-1">
              HỒ SƠ BẰNG CẤP KIỂM DUYỆT MINH BẠCH
            </p>
          </div>
          <div className="sm:px-4">
            <p className="text-[16px] font-bold uppercase tracking-[0.02em] text-white font-heading">
              MỞ CỬA 05:30 – 22:30
            </p>
            <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#CBD5E1] mt-1">
              TƯ VẤN LỘ TRÌNH &amp; VÉ TẬP LẺ TẠI QUẦY
            </p>
          </div>
        </div>
      </div>

      <div id="services" className="scroll-mt-16 bg-[#090B0A] border-t border-[#343934] py-16 lg:py-24">
        <div className="max-w-[1360px] mx-auto px-5 sm:px-8 lg:px-12 space-y-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-2">
              <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#2DD4BF]">
                DỊCH VỤ CỐT LÕI
              </span>
              <h2 className="text-[28px] sm:text-[36px] font-bold uppercase tracking-[-0.015em] leading-[1.08] text-white font-heading">
                GYMX CUNG CẤP NHỮNG GÌ
              </h2>
            </div>
            <Link
              href="/contact"
              className="text-[11px] font-bold uppercase tracking-[0.1em] text-[#E2E8F0] hover:text-[#2DD4BF] inline-flex items-center gap-1.5 transition-colors shrink-0"
            >
              <span>HẸN TƯ VẤN QUẦY</span>
              <PopArrowUpRightIcon size={14} />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {coreServices.map((service) => (
              <Link
                key={service.code}
                href="/contact"
                className="group relative h-[360px] sm:h-[420px] bg-[#171B18] border border-[#343934] hover:border-[#2DD4BF] overflow-hidden flex flex-col justify-end transition-colors duration-200"
              >
                <img
                  src={service.image}
                  alt={service.title}
                  className="absolute inset-0 w-full h-full object-cover opacity-55 group-hover:scale-105 group-hover:opacity-70 transition-all duration-500"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#090B0A] via-[#090B0A]/65 to-transparent" />
                <div className="relative z-10 p-5 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#2DD4BF]">
                      {service.code}
                    </span>
                    <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#CBD5E1]">
                      {service.category}
                    </span>
                  </div>
                  <h3 className="text-[18px] font-bold uppercase leading-[1.2] text-white font-heading">
                    {service.title}
                  </h3>
                  <p className="text-[13px] text-[#E2E8F0] leading-relaxed">
                    {service.description}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
