import React from 'react';
import { amenities } from './data';

export default function AmenitiesSection() {
  return (
    <section
      id="amenities"
      className="scroll-mt-16 bg-[#090B0A] py-16 lg:py-24"
    >
      <div className="max-w-[1360px] mx-auto px-5 sm:px-8 lg:px-12 space-y-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-5 space-y-2.5">
            <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#2DD4BF]">
              TIÊU CHUẨN PHÒNG TẬP
            </span>
            <h2 className="text-[28px] sm:text-[36px] font-bold uppercase tracking-[-0.015em] leading-[1.08] text-white font-heading">
              KHÔNG GIAN CHUẨN MỰC.
              <br />
              <span className="text-[#2DD4BF]">VẬN HÀNH RÕ RÀNG.</span>
            </h2>
          </div>

          <div className="lg:col-span-7 overflow-hidden h-[250px] sm:h-[290px] relative">
            <img
              src="https://images.unsplash.com/photo-1540497077202-7c8a3999166f?auto=format&fit=crop&w=1000&q=80"
              alt="Không gian phòng tập GymX"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#090B0A] via-transparent via-20% to-transparent" />
            <div className="absolute inset-0 bg-gradient-to-l from-[#090B0A] via-transparent via-15% to-transparent" />
            <div className="absolute inset-0 bg-gradient-to-b from-[#090B0A]/80 via-transparent via-18% to-transparent" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#090B0A] via-transparent via-22% to-transparent" />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-8">
          {amenities.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.code}
                className="border-t border-[#343934] pt-5 space-y-2.5"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5 text-[#2DD4BF]">
                    <Icon size={18} className="shrink-0" />
                    <span className="text-[11px] font-bold tracking-[0.14em]">
                      {item.code}
                    </span>
                  </div>
                </div>
                <h3 className="text-[16px] font-bold uppercase text-white font-heading leading-snug">
                  {item.title}
                </h3>
                <p className="text-[13.5px] text-[#CBD5E1] leading-relaxed">
                  {item.description}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
