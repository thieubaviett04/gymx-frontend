'use client';

import React from 'react';
import { ArrowRight, Calendar, Sparkles } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface PreviewItem {
  label: string;
  value: string;
  subText?: string;
  badge?: string;
  highlight?: boolean;
}

interface MemberPackageAutoPreviewBarProps {
  title?: string;
  items: PreviewItem[];
  note?: string;
  className?: string;
}

export function MemberPackageAutoPreviewBar({
  title = 'Xem trước tự động',
  items,
  note,
  className,
}: MemberPackageAutoPreviewBarProps) {
  if (!items || items.length === 0) return null;

  return (
    <div
      className={cn(
        'w-full rounded-[10px] bg-gradient-to-r from-[#F0F5F5] via-[#E8F1F1] to-[#F0F5F5] border border-[#CCDCDC] p-3 min-[1680px]:p-4 transition-all',
        className
      )}
    >
      <div className="flex items-center gap-1.5 text-[11px] min-[1680px]:text-[12px] font-bold text-[#064343] uppercase tracking-wider mb-2 min-[1680px]:mb-2.5">
        <Sparkles className="w-3.5 h-3.5 text-[#064343]" />
        <span>{title}</span>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center gap-2 min-[1680px]:gap-3 flex-wrap">
        {items.map((item, idx) => (
          <React.Fragment key={idx}>
            {idx > 0 && (
              <div className="hidden sm:flex items-center text-[#064343]/60 shrink-0">
                <ArrowRight className="w-3.5 h-3.5 min-[1680px]:w-4 min-[1680px]:h-4" />
              </div>
            )}
            <div
              className={cn(
                'flex-1 min-w-[140px] px-2.5 min-[1680px]:px-3 py-1.5 min-[1680px]:py-2 rounded-[8px] bg-white/90 border border-white/60 shadow-2xs flex flex-col',
                item.highlight && 'border-[#064343]/30 bg-white ring-1 ring-[#064343]/10'
              )}
            >
              <span className="text-[11px] min-[1680px]:text-[11.5px] font-medium text-[#64748B] flex items-center justify-between gap-1">
                <span>{item.label}</span>
                {item.badge && (
                  <span className="px-1.5 py-0.2 rounded-full text-[10px] font-semibold bg-[#F0F5F5] text-[#064343]">
                    {item.badge}
                  </span>
                )}
              </span>
              <span
                className={cn(
                  'text-[12.5px] min-[1680px]:text-[14px] font-bold mt-0.5 truncate',
                  item.highlight ? 'text-[#064343]' : 'text-[#0F172A]'
                )}
              >
                {item.value || '—'}
              </span>
              {item.subText && (
                <span className="text-[10.5px] min-[1680px]:text-[11px] text-[#64748B] mt-0.5 truncate">{item.subText}</span>
              )}
            </div>
          </React.Fragment>
        ))}
      </div>

      {note && (
        <p className="text-[11px] min-[1680px]:text-[11.5px] text-[#525252] mt-2 min-[1680px]:mt-2.5 leading-snug flex items-center gap-1">
          <Calendar className="w-3 h-3 text-[#064343] shrink-0" />
          <span>{note}</span>
        </p>
      )}
    </div>
  );
}

export default MemberPackageAutoPreviewBar;
