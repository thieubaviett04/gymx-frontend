'use client';

import React, { useEffect, useState } from 'react';
import { Link } from '@/i18n/routing';
import { Check } from 'lucide-react';
import {
  PopArrowDownIcon,
  PopArrowUpIcon,
  PopArrowUpRightIcon,
  PopMedalStarIcon,
} from '@/components/ui/icons';
import { trainerService } from '@/lib/api';
import { getAvatarUrl } from '@/lib/utils';
import type { TrainerPublicDocument, TrainerPublicListItem } from '@/types/trainer';

interface LandingTrainerCard {
  id: string;
  name: string;
  role: string;
  experienceText: string;
  image: string;
  verifiedDocuments: TrainerPublicDocument[];
}

const DEFAULT_VISIBLE_TRAINERS = 8;

function mapApiTrainers(items: TrainerPublicListItem[]): LandingTrainerCard[] {
  return items.map((trainer) => ({
    id: trainer.id,
    name: trainer.fullName,
    role: trainer.specializationName || 'Huấn luyện viên cá nhân',
    experienceText: `${trainer.experienceYears || 1} năm kinh nghiệm`,
    image: getAvatarUrl(trainer.avatarUrl, trainer.fullName),
    verifiedDocuments: trainer.verifiedDocuments ?? [],
  }));
}

export default function TrainersSection() {
  const [cards, setCards] = useState<LandingTrainerCard[]>([]);
  const [visibleCount, setVisibleCount] = useState(DEFAULT_VISIBLE_TRAINERS);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    trainerService
      .listPublic()
      .then((res) => {
        if (!active) return;
        const raw = res?.data;
        const list = Array.isArray(raw) ? (raw as TrainerPublicListItem[]) : [];
        setCards(mapApiTrainers(list));
      })
      .catch(() => {
        if (active) setCards([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const visibleCards = cards.slice(0, visibleCount);
  const hasMore = cards.length > visibleCount;
  const canCollapse = cards.length > DEFAULT_VISIBLE_TRAINERS && visibleCount >= cards.length;

  return (
    <section
      id="trainers"
      className="scroll-mt-16 bg-[#0D100E] border-b border-[#343934] py-16 lg:py-24"
    >
      <div className="max-w-[1360px] mx-auto px-5 sm:px-8 lg:px-12 space-y-10">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="space-y-2">
            <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#2DD4BF]">
              ĐỘI NGŨ HUẤN LUYỆN VIÊN
            </span>
            <h2 className="text-[28px] sm:text-[36px] font-bold uppercase tracking-[-0.015em] leading-[1.08] text-white font-heading">
              CHUYÊN MÔN ĐÃ XÁC MINH
            </h2>
          </div>
          <Link
            href="/contact"
            className="text-[11px] font-bold uppercase tracking-[0.1em] text-[#2DD4BF] hover:underline inline-flex items-center gap-1.5 shrink-0"
          >
            <span>TƯ VẤN CHỌN HLV</span>
            <PopArrowUpRightIcon size={14} />
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {[1, 2, 3, 4, 5, 6, 7, 8].map((item) => (
              <div
                key={item}
                className="border border-[#343934] bg-[#171B18] overflow-hidden h-[410px] animate-pulse flex flex-col justify-between"
              >
                <div className="h-56 bg-[#242925]" />
                <div className="p-5 space-y-2.5">
                  <div className="h-5 w-36 bg-[#2A302B]" />
                  <div className="h-4 w-28 bg-[#202521]" />
                  <div className="h-9 w-full bg-[#2A302B] mt-3" />
                </div>
              </div>
            ))}
          </div>
        ) : cards.length === 0 ? (
          <div className="bg-[#171B18] border border-[#343934] p-10 text-center space-y-4">
            <div className="w-12 h-12 bg-[#064343]/40 border border-[#064343] text-[#2DD4BF] flex items-center justify-center mx-auto">
              <PopMedalStarIcon size={22} />
            </div>
            <div className="space-y-1">
              <h3 className="text-[18px] font-bold uppercase text-white">
                DANH SÁCH HUẤN LUYỆN VIÊN ĐANG CẬP NHẬT
              </h3>
              <p className="text-[14px] text-[#CBD5E1]">
                Gửi mục tiêu tập luyện để lễ tân sắp xếp HLV phù hợp tại quầy.
              </p>
            </div>
            <div>
              <Link
                href="/contact"
                className="inline-flex items-center gap-2 px-6 py-3 bg-[#064343] hover:bg-[#0D6E6E] text-white text-[11px] font-bold uppercase tracking-[0.1em] transition-colors"
              >
                <span>GỬI YÊU CẦU TƯ VẤN PT</span>
                <PopArrowUpRightIcon size={14} />
              </Link>
            </div>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-stretch">
              {visibleCards.map((trainer, index) => {
                const orderCode = String(index + 1).padStart(2, '0');

                return (
                  <div
                    key={trainer.id}
                    className="border border-[#343934] hover:border-[#2DD4BF] bg-[#171B18] overflow-hidden flex flex-col justify-between transition-colors group"
                  >
                    <div>
                      <div className="h-56 relative overflow-hidden bg-[#202521]">
                        <img
                          src={trainer.image}
                          alt={trainer.name}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-[#171B18] via-transparent to-black/35" />
                        <span className="absolute top-3 left-3 text-[11px] font-bold uppercase tracking-[0.12em] text-[#2DD4BF]">
                          {orderCode}
                        </span>
                        <span className="absolute top-2.5 right-2.5 px-2.5 py-1 bg-[#064343] text-white text-[10px] font-bold uppercase tracking-[0.06em]">
                          {trainer.experienceText}
                        </span>
                      </div>

                      <div className="p-5 space-y-3">
                        <div className="space-y-1">
                          <h3
                            className="text-[16px] font-bold uppercase text-white font-heading truncate"
                            title={trainer.name}
                          >
                            {trainer.name}
                          </h3>
                          <p
                            className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[#2DD4BF] truncate"
                            title={trainer.role}
                          >
                            {trainer.role}
                          </p>
                        </div>

                        <div className="pt-3 border-t border-[#343934] space-y-2">
                          {trainer.verifiedDocuments.length > 0 ? (
                            trainer.verifiedDocuments.map((doc) => (
                              <div
                                key={doc.id}
                                className="flex items-start gap-2 text-[12.5px] text-[#E2E8F0] leading-snug"
                                title={doc.documentName}
                              >
                                <Check className="w-3.5 h-3.5 text-[#2DD4BF] shrink-0 mt-0.5 stroke-[2.5]" />
                                <span className="line-clamp-2">{doc.documentName}</span>
                              </div>
                            ))
                          ) : (
                            <p className="text-[12.5px] text-[#94A3B8]">
                              Đang cập nhật chứng chỉ
                            </p>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="p-5 pt-0">
                      <Link
                        href={`/contact?trainerId=${trainer.id}`}
                        className="w-full py-2.5 border border-[#343934] hover:border-[#2DD4BF]/60 hover:bg-[#064343] text-white font-bold uppercase tracking-[0.1em] text-[11px] text-center flex items-center justify-center gap-1.5 transition-colors"
                      >
                        <span>TƯ VẤN CÙNG HLV</span>
                        <PopArrowUpRightIcon size={14} />
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>

            {(hasMore || canCollapse) && (
              <div className="pt-2 flex justify-center">
                {hasMore ? (
                  <button
                    type="button"
                    onClick={() => setVisibleCount((prev) => prev + DEFAULT_VISIBLE_TRAINERS)}
                    className="px-7 py-3 border border-[#343934] hover:border-[#2DD4BF] bg-[#171B18] hover:bg-[#064343] text-white text-[11px] font-bold uppercase tracking-[0.1em] inline-flex items-center gap-2 transition-colors cursor-pointer"
                  >
                    <span>XEM THÊM HLV</span>
                    <PopArrowDownIcon size={15} className="text-[#2DD4BF]" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setVisibleCount(DEFAULT_VISIBLE_TRAINERS)}
                    className="px-7 py-3 border border-[#343934] hover:border-[#2DD4BF] bg-[#171B18] hover:bg-[#064343] text-white text-[11px] font-bold uppercase tracking-[0.1em] inline-flex items-center gap-2 transition-colors cursor-pointer"
                  >
                    <span>THU GỌN</span>
                    <PopArrowUpIcon size={15} className="text-[#2DD4BF]" />
                  </button>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
}
