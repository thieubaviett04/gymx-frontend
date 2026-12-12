import React from 'react';
import { Link } from '@/i18n/routing';
import { Mail, MapPin, Phone } from 'lucide-react';
import { PopClockIcon } from '@/components/ui/icons';
import LandingSectionLink from './LandingSectionLink';

export default function Footer() {
  return (
    <footer id="footer" className="bg-[#090B0A] border-t border-[#343934] py-12 text-[#CBD5E1]">
      <div className="max-w-[1360px] mx-auto px-5 sm:px-8 lg:px-12 space-y-10">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10">
          <div className="md:col-span-2 space-y-3.5">
            <Link href="/" className="inline-flex items-center gap-2">
              <span className="text-[20px] font-bold tracking-[-0.02em] text-white font-heading">
                GYM
              </span>
              <span className="px-2 py-0.5 bg-[#064343] text-white text-[18px] font-bold tracking-tight font-heading">
                X
              </span>
            </Link>
            <p className="text-[13.5px] text-[#CBD5E1] max-w-sm leading-relaxed">
              Trung tâm thể hình và vận hành huấn luyện GymX — minh bạch thông tin gói tập, chứng chỉ HLV và đồng hành
              tư vấn tận tâm ngay tại quầy lễ tân.
            </p>
          </div>

          <div className="space-y-3">
            <h4 className="text-[12px] font-bold uppercase tracking-[0.12em] text-white font-heading">
              KHÁM PHÁ
            </h4>
            <ul className="space-y-2 text-[13.5px] text-[#CBD5E1]">
              <li>
                <LandingSectionLink sectionId="goals" className="hover:text-[#2DD4BF] transition-colors">
                  Mục tiêu tập luyện
                </LandingSectionLink>
              </li>
              <li>
                <LandingSectionLink sectionId="services" className="hover:text-[#2DD4BF] transition-colors">
                  Dịch vụ cốt lõi
                </LandingSectionLink>
              </li>
              <li>
                <LandingSectionLink sectionId="process" className="hover:text-[#2DD4BF] transition-colors">
                  Lộ trình 4 bước
                </LandingSectionLink>
              </li>
              <li>
                <LandingSectionLink sectionId="pricing" className="hover:text-[#2DD4BF] transition-colors">
                  Bảng gói tập
                </LandingSectionLink>
              </li>
              <li>
                <LandingSectionLink sectionId="trainers" className="hover:text-[#2DD4BF] transition-colors">
                  Huấn luyện viên
                </LandingSectionLink>
              </li>
              <li>
                <LandingSectionLink sectionId="amenities" className="hover:text-[#2DD4BF] transition-colors">
                  Không gian phòng tập
                </LandingSectionLink>
              </li>
            </ul>
          </div>

          <div className="space-y-3">
            <h4 className="text-[12px] font-bold uppercase tracking-[0.12em] text-white font-heading">
              THÔNG TIN LIÊN HỆ
            </h4>
            <ul className="space-y-2.5 text-[13.5px] text-[#CBD5E1]">
              <li className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-[#2DD4BF] shrink-0 mt-0.5" />
                <span>47 Nguyễn Đức Cảnh, Tương Mai, Hà Nội</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="w-4 h-4 text-[#2DD4BF] shrink-0" />
                <span>0334841260</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="w-4 h-4 text-[#2DD4BF] shrink-0" />
                <span>tbviet2004@gmail.com</span>
              </li>
              <li className="flex items-center gap-2.5">
                <PopClockIcon size={16} className="text-[#2DD4BF] shrink-0" />
                <span>05:30 – 22:30 mỗi ngày</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-6 border-t border-[#343934] flex flex-col sm:flex-row items-center justify-between gap-4 text-[11px] uppercase tracking-[0.1em] text-[#94A3B8]">
          <p>© 2026 GYMX PLATFORM. ALL RIGHTS RESERVED.</p>
          <div className="flex items-center gap-5">
            <Link href="/contact" className="hover:text-[#2DD4BF] transition-colors">
              Đăng ký tư vấn
            </Link>
            <Link href="/login" className="hover:text-[#2DD4BF] transition-colors">
              Cổng nhân sự
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
