import React from 'react';
import { Link } from '@/i18n/routing';
import { PopArrowUpRightIcon } from '@/components/ui/icons';
import LandingSectionLink from './LandingSectionLink';

export default function CtaSection() {
  return (
    <section className="bg-[#064343] text-white py-20 lg:py-28 px-5 sm:px-8 lg:px-12 text-center">
      <div className="max-w-[1360px] mx-auto space-y-6">
        <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#5EEAD4]">
          BẮT ĐẦU NGAY HÔM NAY
        </p>

        <h2 className="text-[28px] sm:text-[36px] lg:text-[42px] xl:text-[52px] font-bold uppercase font-heading tracking-[-0.02em] leading-[1.08] text-white lg:whitespace-nowrap">
          BẮT ĐẦU BUỔI TẬP ĐẦU TIÊN TẠI GYMX.
        </h2>

        <p className="text-[15px] sm:text-[16px] text-white/85 max-w-lg mx-auto leading-relaxed">
          Để lại số điện thoại. Lễ tân liên hệ xếp lịch tư vấn và tham quan trực tiếp tại phòng tập.
        </p>

        <div className="flex flex-wrap items-center justify-center gap-4 pt-3">
          <Link
            href="/contact"
            className="px-8 py-3.5 border-2 border-white bg-white hover:bg-[#F3F1EC] text-[#064343] text-[12px] font-bold uppercase tracking-[0.1em] inline-flex items-center gap-2 transition-colors font-heading"
          >
            <span>ĐẶT LỊCH TẠI QUẦY</span>
            <PopArrowUpRightIcon size={15} />
          </Link>
          <LandingSectionLink
            sectionId="pricing"
            className="px-8 py-3.5 border-2 border-white text-white hover:bg-white/10 text-[12px] font-bold uppercase tracking-[0.1em] transition-colors font-heading"
          >
            XEM GÓI TẬP
          </LandingSectionLink>
        </div>
      </div>
    </section>
  );
}
