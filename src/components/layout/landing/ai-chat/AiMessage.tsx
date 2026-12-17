'use client';

import React, { useEffect, useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  formatAppointmentDateTime,
  type ConsultationRequestItem,
} from '@/types/consultation';
import CopyIconButton from './CopyIconButton';

interface AiMessageProps {
  content: string;
  createdConsultation?: ConsultationRequestItem | null;
  thinkingTimeMs?: number;
  isStreaming?: boolean;
  statusText?: string;
  animateReveal?: boolean;
  onRevealProgress?: () => void;
}

function formatThinkingSeconds(durationMs: number): string {
  const seconds = Math.max(0.1, durationMs / 1000);
  return `${seconds.toFixed(1)}s`;
}

export default function AiMessage({
  content,
  createdConsultation,
  thinkingTimeMs,
  isStreaming = false,
  statusText,
  animateReveal = false,
  onRevealProgress,
}: AiMessageProps) {
  const [revealedLength, setRevealedLength] = useState<number>(() =>
    animateReveal ? 0 : content.length,
  );
  const onRevealRef = useRef(onRevealProgress);

  useEffect(() => {
    onRevealRef.current = onRevealProgress;
  }, [onRevealProgress]);

  useEffect(() => {
    if (!animateReveal || revealedLength >= content.length) {
      return;
    }

    const revealTimer = setInterval(() => {
      setRevealedLength((previousLength) => {
        if (previousLength >= content.length) {
          clearInterval(revealTimer);
          return previousLength;
        }
        const remaining = content.length - previousLength;
        const stepSize = Math.max(5, Math.ceil(remaining / 12));
        return Math.min(content.length, previousLength + stepSize);
      });
    }, 18);

    return () => {
      clearInterval(revealTimer);
    };
  }, [animateReveal, content, revealedLength]);

  useEffect(() => {
    if (animateReveal && revealedLength > 0) {
      onRevealRef.current?.();
    }
  }, [animateReveal, revealedLength]);

  const effectiveRevealedLength = animateReveal ? Math.min(revealedLength, content.length) : content.length;
  const visibleContent = animateReveal ? content.slice(0, effectiveRevealedLength) : content;
  const isRevealing = isStreaming || effectiveRevealedLength < content.length;

  return (
    <div className="flex flex-col items-start max-w-[95%]">
      {isStreaming && (
        <div className="mb-1.5 flex items-center gap-1.5 text-[11px] text-[#64748B]">
          <span className="w-2 h-2 rounded-full bg-[#0D6E6E] animate-pulse shrink-0" />
          <span className="font-medium text-[#064343]">
            {statusText || 'Đang suy nghĩ...'}
          </span>
          {thinkingTimeMs !== undefined && (
            <span>· {formatThinkingSeconds(thinkingTimeMs)}</span>
          )}
        </div>
      )}

      {visibleContent.length > 0 && (
        <div className="w-full px-3.5 py-2.5 bg-[#F1F5F9] border border-[#E2E8F0] text-[#0F172A]">
          <div className="prose prose-sm prose-slate max-w-none text-[13.5px] text-[#0F172A] prose-p:leading-relaxed prose-p:my-1.5 prose-p:first:mt-0 prose-p:last:mb-0 prose-ul:my-1.5 prose-ul:pl-5 prose-li:my-0.5 prose-ol:my-1.5 prose-ol:pl-5 prose-headings:font-semibold prose-headings:text-[#0F172A] prose-headings:mt-3 prose-headings:mb-1.5 prose-strong:font-semibold prose-strong:text-[#0F172A] prose-table:border-collapse prose-table:my-0 prose-table:text-[12px] prose-th:border prose-th:border-[#CBD5E1] prose-th:bg-[#E2E8F0]/70 prose-th:px-2.5 prose-th:py-1.5 prose-th:text-left prose-th:font-semibold prose-th:whitespace-nowrap prose-td:border prose-td:border-[#CBD5E1] prose-td:bg-white prose-td:px-2.5 prose-td:py-1.5 prose-td:align-top">
            <ReactMarkdown
              remarkPlugins={[remarkGfm]}
              components={{
                table: ({ children }) => (
                  <div className="my-2 overflow-x-auto">
                    <table className="w-full border-collapse">{children}</table>
                  </div>
                ),
              }}
            >
              {visibleContent}
            </ReactMarkdown>
          </div>
        </div>
      )}

      {!isRevealing && createdConsultation && (
        <div className="mt-2 w-full bg-white border border-[#064343]/30 px-3.5 py-3 text-[12.5px] space-y-1.5">
          <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-[#E2E8F0]">
            <span className="text-[11px] font-bold uppercase tracking-[0.06em] text-[#064343]">
              Phiếu hẹn đã ghi nhận
            </span>
            <span className="font-semibold text-[#064343]">
              {createdConsultation.requestCode}
            </span>
          </div>
          <div className="flex items-center justify-between gap-3">
            <span className="text-[#64748B]">Khách hàng</span>
            <span className="text-[#0F172A] text-right">{createdConsultation.fullName}</span>
          </div>
          <div className="flex items-center justify-between gap-3">
            <span className="text-[#64748B]">Số điện thoại</span>
            <span className="text-[#0F172A] text-right">{createdConsultation.phoneNumber}</span>
          </div>
          {createdConsultation.email && (
            <div className="flex items-center justify-between gap-3">
              <span className="text-[#64748B]">Email</span>
              <span className="text-[#0F172A] text-right">{createdConsultation.email}</span>
            </div>
          )}
          {createdConsultation.interestedPackageName && (
            <div className="flex items-center justify-between gap-3">
              <span className="text-[#64748B]">Gói tập</span>
              <span className="text-[#0F172A] text-right">{createdConsultation.interestedPackageName}</span>
            </div>
          )}
          {createdConsultation.interestedTrainerName && (
            <div className="flex items-center justify-between gap-3">
              <span className="text-[#64748B]">Huấn luyện viên</span>
              <span className="text-[#0F172A] text-right">{createdConsultation.interestedTrainerName}</span>
            </div>
          )}
          <div className="flex items-center justify-between gap-3">
            <span className="text-[#64748B]">Ngày giờ hẹn</span>
            <span className="font-medium text-[#064343] text-right">
              {formatAppointmentDateTime(createdConsultation.appointmentAt)}
            </span>
          </div>
        </div>
      )}

      {!isRevealing && visibleContent.length > 0 && (
        <div className="mt-1 flex items-center gap-1">
          <CopyIconButton
            text={content}
            label="Sao chép câu trả lời"
            copiedLabel="Đã sao chép câu trả lời"
          />
        </div>
      )}
    </div>
  );
}
