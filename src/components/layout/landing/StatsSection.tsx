import React from 'react';
import { Link } from '@/i18n/routing';
import { PopArrowUpRightIcon } from '@/components/ui/icons';
import { consultationSteps } from './data';

export default function StatsSection() {
  return (
    <section
      id="process"
      className="scroll-mt-16 bg-[#F3F1EC] text-[#090B0A] py-16 lg:py-20"
    >
      <div className="max-w-[1360px] mx-auto px-5 sm:px-8 lg:px-12 space-y-10">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#D6D3CD] pb-6">
          <div className="space-y-1.5">
            <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#064343]">
              QUY TRÌNH BẮT ĐẦU
            </span>
            <h2 className="text-[28px] sm:text-[36px] font-bold uppercase tracking-[-0.02em] leading-[1.08] text-[#090B0A] font-heading">
              4 BƯỚC TẬP TẠI GYMX
            </h2>
          </div>
          <Link
            href="/contact"
            className="inline-flex items-center gap-1.5 text-[11.5px] font-bold uppercase tracking-[0.1em] text-[#064343] border-b-2 border-[#064343] pb-1 hover:text-[#0D6E6E] hover:border-[#0D6E6E] transition-colors shrink-0"
          >
            <span>ĐĂNG KÝ TƯ VẤN QUẦY</span>
            <PopArrowUpRightIcon size={15} />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-y-8">
          {consultationSteps.map((step, index) => (
            <div
              key={step.stepNumber}
              className={`space-y-2.5 ${
                index > 0 ? 'lg:pl-7 lg:border-l lg:border-[#D6D3CD]' : ''
              } ${index < consultationSteps.length - 1 ? 'lg:pr-7' : ''}`}
            >
              <span className="block text-[26px] font-bold tracking-[-0.02em] text-[#064343] font-heading leading-none">
                {step.stepNumber}
              </span>
              <h3 className="text-[17px] font-bold uppercase leading-[1.2] text-[#090B0A] font-heading pt-1">
                {step.title}
              </h3>
              <p className="text-[13.5px] text-[#475569] leading-relaxed">
                {step.description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
