'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { Link } from '@/i18n/routing';
import { Check } from 'lucide-react';
import { PopArrowUpRightIcon, PopBoxIcon } from '@/components/ui/icons';
import { packageService } from '@/lib/api';
import type { PackageSummary } from '@/types/package';

function formatCurrency(price: number): string {
  return `${new Intl.NumberFormat('vi-VN').format(price)} ₫`;
}

function formatDurationLabel(pkg: PackageSummary): string {
  if (pkg.durationMonths > 0) {
    return `${pkg.durationMonths} tháng`;
  }
  return `${pkg.durationDays} ngày`;
}

export default function PricingSection() {
  const [packages, setPackages] = useState<PackageSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');

  useEffect(() => {
    let active = true;
    packageService
      .list({ pageIndex: 1, pageSize: 30, status: 'ACTIVE' })
      .then((response) => {
        if (!active) return;
        const items = response?.data?.items ?? [];
        const activeItems = items.filter((item) => item.status === 'ACTIVE');
        setPackages(activeItems.length > 0 ? activeItems : items);
      })
      .catch(() => {
        if (active) setPackages([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const categories = useMemo(() => {
    const names = new Set<string>();
    packages.forEach((pkg) => {
      if (pkg.categoryName) {
        names.add(pkg.categoryName);
      }
    });
    return ['ALL', ...Array.from(names)];
  }, [packages]);

  const filteredPackages = useMemo(() => {
    if (selectedCategory === 'ALL') {
      return packages;
    }
    return packages.filter((pkg) => pkg.categoryName === selectedCategory);
  }, [packages, selectedCategory]);

  return (
    <section
      id="pricing"
      className="scroll-mt-16 bg-[#090B0A] border-b border-[#343934] py-16 lg:py-24"
    >
      <div className="max-w-[1360px] mx-auto px-5 sm:px-8 lg:px-12 space-y-10">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#2DD4BF]">
              BẢNG GÓI TẬP CHÍNH THỨC
            </span>
            <h2 className="text-[28px] sm:text-[36px] font-bold uppercase tracking-[-0.015em] leading-[1.08] text-white font-heading">
              CHỌN GÓI PHÙ HỢP MỤC TIÊU
            </h2>
          </div>

          {categories.length > 1 && (
            <div className="flex flex-wrap items-center gap-2">
              {categories.map((category) => {
                const isSelected = selectedCategory === category;
                const label = category === 'ALL' ? 'Tất cả gói tập' : category;
                return (
                  <button
                    key={category}
                    type="button"
                    onClick={() => setSelectedCategory(category)}
                    className={`px-4 py-2 text-[11px] font-bold uppercase tracking-[0.08em] transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[#064343] text-white border border-[#2DD4BF]/50'
                        : 'bg-[#171B18] text-[#CBD5E1] border border-[#343934] hover:border-[#2DD4BF]/50 hover:text-white'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3].map((item) => (
              <div
                key={item}
                className="bg-[#171B18] p-6 border border-[#343934] h-[360px] animate-pulse flex flex-col justify-between"
              >
                <div className="space-y-4">
                  <div className="h-4 w-28 bg-[#2A302B]" />
                  <div className="h-6 w-48 bg-[#2A302B]" />
                  <div className="h-8 w-36 bg-[#2A302B]" />
                </div>
                <div className="space-y-2.5">
                  <div className="h-4 w-full bg-[#202521]" />
                  <div className="h-4 w-5/6 bg-[#202521]" />
                </div>
                <div className="h-11 w-full bg-[#2A302B]" />
              </div>
            ))}
          </div>
        ) : filteredPackages.length === 0 ? (
          <div className="bg-[#171B18] border border-[#343934] p-10 text-center space-y-4">
            <div className="w-12 h-12 bg-[#064343]/40 border border-[#064343] text-[#2DD4BF] flex items-center justify-center mx-auto">
              <PopBoxIcon size={22} />
            </div>
            <div className="space-y-1">
              <h3 className="text-[18px] font-bold uppercase text-white">CHƯA CÓ GÓI TẬP CÔNG KHAI</h3>
              <p className="text-[14px] text-[#CBD5E1]">
                Liên hệ quầy lễ tân để nhận bảng giá mới nhất.
              </p>
            </div>
            <div>
              <Link
                href="/contact"
                className="inline-flex items-center gap-2 px-6 py-3 bg-[#064343] hover:bg-[#0D6E6E] text-white text-[11px] font-bold uppercase tracking-[0.1em] transition-colors"
              >
                <span>ĐĂNG KÝ TƯ VẤN</span>
                <PopArrowUpRightIcon size={15} />
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 items-stretch">
            {filteredPackages.map((pkg) => {
              const features = [
                `Thời hạn hiệu lực ${formatDurationLabel(pkg)}`,
                'Toàn bộ thiết bị và khu tập luyện GymX',
                pkg.totalSessions && pkg.totalSessions > 0
                  ? `Bao gồm ${pkg.totalSessions} buổi kèm HLV cá nhân`
                  : 'Đo chỉ số cơ thể và hướng dẫn thiết bị',
                'Hỗ trợ bảo lưu và chuyển đổi gói theo quy định',
              ];

              return (
                <div
                  key={pkg.id}
                  className="bg-[#171B18] border border-[#343934] hover:border-[#2DD4BF] p-6 flex flex-col justify-between transition-colors duration-200 group"
                >
                  <div>
                    <div className="space-y-2.5 pb-5 border-b border-[#343934]">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#2DD4BF]">
                          {pkg.categoryName || 'GÓI HỘI VIÊN'}
                        </span>
                        <span className="px-2.5 py-0.5 bg-[#064343]/40 border border-[#0D6E6E] text-white text-[10.5px] font-bold uppercase tracking-[0.08em]">
                          {formatDurationLabel(pkg)}
                        </span>
                      </div>

                      <h3 className="text-[21px] font-bold uppercase text-white font-heading leading-snug">
                        {pkg.name}
                      </h3>

                      <div className="flex items-baseline gap-2 pt-1">
                        <span className="text-[28px] font-bold text-[#2DD4BF] font-heading">
                          {formatCurrency(pkg.price)}
                        </span>
                        <span className="text-[12px] text-[#CBD5E1]">
                          cho {formatDurationLabel(pkg)}
                        </span>
                      </div>

                      {pkg.description && (
                        <p className="text-[13px] text-[#CBD5E1] leading-relaxed pt-1 line-clamp-2">
                          {pkg.description}
                        </p>
                      )}
                    </div>

                    <div className="py-5 space-y-2.5">
                      {features.map((feat) => (
                        <div key={feat} className="flex items-start gap-2.5 text-[13.5px] text-[#E2E8F0] leading-relaxed">
                          <Check className="w-4 h-4 text-[#2DD4BF] shrink-0 mt-0.5 stroke-[2.5]" />
                          <span>{feat}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="pt-2">
                    <Link
                      href={`/contact?packageId=${pkg.id}`}
                      className="w-full py-3.5 px-4 text-center text-[11px] font-bold uppercase tracking-[0.1em] flex items-center justify-center gap-1.5 bg-transparent hover:bg-[#064343] group-hover:border-[#0D6E6E] border border-[#343934] hover:border-[#2DD4BF]/50 text-white transition-colors duration-200"
                    >
                      <span>NHẬN TƯ VẤN GÓI NÀY</span>
                      <PopArrowUpRightIcon size={14} />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
