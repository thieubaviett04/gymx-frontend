'use client';

import React from 'react';
import { Link } from '@/i18n/routing';
import { PopArrowUpRightIcon } from '@/components/ui/icons';
import { trainingGoals } from './data';

export default function GoalsSection() {
  return (
    <section
      id="goals"
      className="scroll-mt-16 bg-[#0D100E] border-b border-[#343934] py-16 lg:py-24"
    >
      <div className="max-w-[1360px] mx-auto px-5 sm:px-8 lg:px-12 space-y-10">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#2DD4BF]">
              ĐỊNH HƯỚNG TẬP LUYỆN
            </span>
            <h2 className="text-[28px] sm:text-[36px] font-bold uppercase tracking-[-0.015em] leading-[1.08] text-white font-heading">
              CHỌN MỤC TIÊU CỦA BẠN
            </h2>
          </div>
          <Link
            href="/contact"
            className="text-[11px] font-bold uppercase tracking-[0.1em] text-[#2DD4BF] hover:underline inline-flex items-center gap-1.5 shrink-0"
          >
            <span>TƯ VẤN LỘ TRÌNH RIÊNG</span>
            <PopArrowUpRightIcon size={14} />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
          {trainingGoals.map((goal) => {
            const Icon = goal.icon;
            return (
              <Link
                key={goal.slug}
                href={`/contact?goal=${goal.slug}`}
                className="group bg-[#171B18] border border-[#343934] hover:border-[#2DD4BF] p-5 flex flex-col justify-between gap-5 transition-colors duration-200"
              >
                <div className="space-y-3.5">
                  <div className="flex items-center justify-between">
                    <div className="w-10 h-10 bg-[#064343]/50 border border-[#0D6E6E] text-[#2DD4BF] flex items-center justify-center">
                      <Icon size={20} />
                    </div>
                    <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#CBD5E1]">
                      {goal.code}
                    </span>
                  </div>

                  <h3 className="text-[18px] font-bold uppercase leading-[1.2] text-white font-heading">
                    {goal.title}
                  </h3>

                  <p className="text-[13.5px] text-[#E2E8F0] leading-relaxed">
                    {goal.targetAudience}
                  </p>

                  <div className="pt-3 border-t border-[#343934]">
                    <p className="text-[10.5px] font-bold uppercase tracking-[0.12em] text-[#2DD4BF] mb-1">
                      GỢI Ý TẠI GYMX
                    </p>
                    <p className="text-[12.5px] text-[#CBD5E1] leading-relaxed">
                      {goal.recommendation}
                    </p>
                  </div>
                </div>

                <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.1em] text-white group-hover:text-[#2DD4BF] transition-colors">
                  <span>CHỌN MỤC TIÊU</span>
                  <PopArrowUpRightIcon size={14} />
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
