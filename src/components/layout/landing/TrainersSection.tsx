'use client';

import React, { useEffect, useState } from 'react';
import { ArrowRight, Award, ExternalLink, ShieldCheck, Star, X } from 'lucide-react';
import { Badge, Dialog } from '@/components/ui';
import { trainerService } from '@/lib/api';
import { getAvatarUrl, getMediaUrl } from '@/lib/utils';
import type { TrainerPublicDocument, TrainerPublicListItem } from '@/types/trainer';
import { trainers as fallbackTrainers } from './data';

interface LandingTrainerCard {
  id: string;
  name: string;
  role: string;
  rating: string;
  metaText: string;
  tag: string | null;
  tagBg: string;
  image: string;
  description?: string | null;
  verifiedDocuments: TrainerPublicDocument[];
}

function formatDateOnly(dateStr?: string | null): string {
  if (!dateStr) return 'Vô thời hạn';
  const clean = dateStr.includes('T') ? dateStr.split('T')[0] : dateStr;
  const parts = clean.split('-');
  if (parts.length !== 3) return dateStr;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

function isImageUrl(url?: string | null): boolean {
  if (!url) return false;
  const lower = url.toLowerCase().split('?')[0];
  return ['.jpg', '.jpeg', '.png', '.webp', '.gif'].some((ext) => lower.endsWith(ext));
}

function mapFallbackTrainers(): LandingTrainerCard[] {
  return fallbackTrainers.map((item, idx) => ({
    id: `fallback-${idx}`,
    name: item.name,
    role: item.role,
    rating: item.rating,
    metaText: item.sessions,
    tag: item.tag,
    tagBg: item.tagBg || 'bg-[#064343] text-white',
    image: item.image,
    description: null,
    verifiedDocuments: [],
  }));
}

function mapApiTrainers(items: TrainerPublicListItem[]): LandingTrainerCard[] {
  return items.slice(0, 10).map((trainer) => {
    const docs = trainer.verifiedDocuments ?? [];
    const hasVerifiedDocs = docs.length > 0;
    return {
      id: trainer.id,
      name: trainer.fullName,
      role: trainer.specializationName || 'Huấn luyện viên cá nhân',
      rating: trainer.ratingAvg > 0 ? trainer.ratingAvg.toFixed(1) : '5.0',
      metaText: `${trainer.experienceYears || 1} năm kinh nghiệm`,
      tag: hasVerifiedDocs ? `${docs.length} chứng chỉ` : null,
      tagBg: 'bg-[#064343] text-white',
      image: getAvatarUrl(trainer.avatarUrl, trainer.fullName),
      description: trainer.description,
      verifiedDocuments: docs,
    };
  });
}

export default function TrainersSection() {
  const [cards, setCards] = useState<LandingTrainerCard[]>(() => mapFallbackTrainers());
  const [selectedTrainer, setSelectedTrainer] = useState<LandingTrainerCard | null>(null);

  useEffect(() => {
    let active = true;
    trainerService
      .listPublic()
      .then((res) => {
        if (!active) return;
        const raw = res?.data;
        const list = Array.isArray(raw) ? (raw as TrainerPublicListItem[]) : [];
        if (list.length > 0) {
          setCards(mapApiTrainers(list));
        }
      })
      .catch(() => {
        // Giữ dữ liệu fallback khi chưa kết nối API
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <section id="trainers" className="bg-white py-28 px-6">
      <div className="max-w-[1280px] mx-auto space-y-14">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="space-y-3">
            <span className="text-sm font-bold uppercase tracking-wider text-secondary">Đội ngũ HLV</span>
            <h2 className="text-3xl sm:text-5xl font-black text-foreground font-heading tracking-tight">
              Những người thầy
              <br />
              xuất sắc nhất
            </h2>
          </div>
          <a href="#footer" className="text-sm font-bold text-secondary flex items-center gap-1.5 hover:underline">
            Liên hệ tư vấn PT <ArrowRight className="w-4 h-4" />
          </a>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-5">
          {cards.map((trainer) => {
            const firstCertName = trainer.verifiedDocuments[0]?.documentName;

            return (
              <div
                key={trainer.id}
                className="rounded-3xl border border-border bg-white overflow-hidden flex flex-col justify-between hover:shadow-lg transition-all group"
              >
                <div>
                  <div className="h-64 relative overflow-hidden bg-[#F3F4F6]">
                    <img
                      src={trainer.image}
                      alt={trainer.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />
                    {trainer.tag && (
                      <span
                        className={`absolute top-3 left-3 px-2.5 py-1 rounded-md text-[11px] font-bold uppercase shadow-sm ${trainer.tagBg}`}
                      >
                        {trainer.tag}
                      </span>
                    )}
                  </div>

                  <div className="p-5 space-y-1.5">
                    <h4 className="text-base font-bold text-foreground font-heading truncate" title={trainer.name}>
                      {trainer.name}
                    </h4>
                    <p className="text-xs text-muted-foreground truncate" title={trainer.role}>
                      {trainer.role}
                    </p>

                    <div className="flex items-center justify-between pt-2 text-xs">
                      <div className="flex items-center gap-1 font-bold text-foreground">
                        <Star className="w-3.5 h-3.5 text-[#FFB800] fill-current" />
                        <span>{trainer.rating}</span>
                      </div>
                      <span className="text-muted-foreground">{trainer.metaText}</span>
                    </div>

                    <div className="pt-2 min-h-[34px] flex items-center">
                      {trainer.verifiedDocuments.length > 0 ? (
                        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200/80 text-[11px] font-medium text-[#064343] max-w-full">
                          <ShieldCheck className="w-3.5 h-3.5 shrink-0 text-emerald-600" />
                          <span className="truncate" title={firstCertName}>
                            {firstCertName}
                          </span>
                        </div>
                      ) : (
                        <div className="inline-flex items-center gap-1.5 text-[11px] text-[#94A3B8]">
                          <Award className="w-3.5 h-3.5 shrink-0" />
                          <span>Hồ sơ chuyên môn GymX</span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                <div className="p-5 pt-0">
                  <button
                    type="button"
                    onClick={() => setSelectedTrainer(trainer)}
                    className="w-full py-2.5 rounded-xl border-2 border-slate-300 hover:border-primary hover:bg-primary hover:text-[#011010] bg-white text-[#1F2937] font-bold text-xs text-center block transition-all shadow-2xs cursor-pointer"
                  >
                    Xem chứng chỉ
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {selectedTrainer && (
        <Dialog
          isOpen
          onClose={() => setSelectedTrainer(null)}
          size="lg"
          showCloseButton={false}
          className="max-w-[640px] w-full p-0 overflow-hidden shadow-[0px_8px_30px_rgba(0,0,0,0.12)] border border-[#E2E8F0] rounded-[16px] bg-white"
        >
          <div className="flex items-start justify-between gap-4 px-5 py-4 sm:px-6 border-b border-[#F1F5F9]">
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-12 h-12 rounded-full overflow-hidden bg-slate-100 border border-[#E2E8F0] shrink-0">
                <img
                  src={selectedTrainer.image}
                  alt={selectedTrainer.name}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="min-w-0">
                <h3 className="text-[17px] sm:text-[18px] font-bold text-[#011010] leading-tight truncate">
                  {selectedTrainer.name}
                </h3>
                <p className="text-[12.5px] sm:text-[13px] text-[#64748B] mt-0.5 truncate">
                  {selectedTrainer.role} · {selectedTrainer.metaText}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setSelectedTrainer(null)}
              className="p-1.5 -mr-1 rounded-lg text-[#94A3B8] hover:text-[#0A0A0A] hover:bg-[#F1F5F9] transition-colors cursor-pointer"
              aria-label="Đóng"
            >
              <X className="w-5 h-5 text-[#64748B]" />
            </button>
          </div>

          <div className="p-5 sm:p-6 space-y-4 max-h-[70vh] overflow-y-auto">
            {selectedTrainer.description && (
              <p className="text-[13.5px] text-[#475569] leading-relaxed bg-[#F8FAFC] border border-[#E2E8F0] rounded-[10px] px-4 py-3">
                {selectedTrainer.description}
              </p>
            )}

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-[12.5px] font-semibold text-[#011010] uppercase tracking-wide">
                  Chứng chỉ hành nghề đã xác minh
                </h4>
                <Badge variant="success">
                  {selectedTrainer.verifiedDocuments.length} chứng chỉ
                </Badge>
              </div>

              {selectedTrainer.verifiedDocuments.length === 0 ? (
                <div className="py-8 px-4 rounded-[10px] border border-dashed border-[#CBD5E1] bg-[#F8FAFC] text-center space-y-1.5">
                  <Award className="w-8 h-8 text-[#94A3B8] mx-auto" />
                  <p className="text-[14px] font-medium text-[#202939]">
                    Chưa cập nhật chứng chỉ công khai
                  </p>
                  <p className="text-[12.5px] text-[#64748B]">
                    Huấn luyện viên đang bổ sung hồ sơ chứng chỉ xác minh với GymX.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {selectedTrainer.verifiedDocuments.map((doc) => {
                    const resolvedUrl = doc.fileUrl ? getMediaUrl(doc.fileUrl) : '';
                    return (
                      <div
                        key={doc.id}
                        className="rounded-[12px] border border-[#E2E8F0] bg-[#F8FAFC] p-4 space-y-3"
                      >
                        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                          <div className="space-y-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-[14px] font-bold text-[#011010]">
                                {doc.documentName}
                              </span>
                              <Badge variant="muted">{doc.documentTypeLabel}</Badge>
                            </div>
                            <p className="text-[12.5px] text-[#475569]">
                              Tổ chức cấp: {doc.issuingOrganization || '—'}
                            </p>
                            <p className="text-[12px] text-[#64748B]">
                              Ngày cấp: {doc.issuedDate ? formatDateOnly(doc.issuedDate) : '—'} · Hiệu lực:{' '}
                              {formatDateOnly(doc.expiryDate)}
                            </p>
                          </div>

                          {resolvedUrl && (
                            <a
                              href={resolvedUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-[#064343] hover:underline shrink-0"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                              <span>Xem văn bản</span>
                            </a>
                          )}
                        </div>

                        {resolvedUrl && isImageUrl(resolvedUrl) && (
                          <a
                            href={resolvedUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="block rounded-[8px] border border-[#E2E8F0] bg-white overflow-hidden hover:border-[#064343] transition-colors"
                          >
                            <img
                              src={resolvedUrl}
                              alt={doc.documentName}
                              className="w-full max-h-[180px] object-contain mx-auto"
                            />
                          </a>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          <div className="px-5 py-3.5 sm:px-6 bg-[#F8FAFC] border-t border-[#E2E8F0] flex items-center justify-end">
            <button
              type="button"
              onClick={() => setSelectedTrainer(null)}
              className="h-[38px] px-5 bg-[#064343] hover:bg-[#053737] text-white text-[13px] font-medium rounded-[10px] transition-colors cursor-pointer"
            >
              Đóng
            </button>
          </div>
        </Dialog>
      )}
    </section>
  );
}
