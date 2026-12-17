'use client';

import React from 'react';
import { MessageSquare, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { PopReloadIcon } from '@/components/ui/icons';

interface AiChatHeaderProps {
  onReset: () => void;
  onClose: () => void;
}

export default function AiChatHeader({ onReset, onClose }: AiChatHeaderProps) {
  return (
    <div className="px-4 py-3 bg-white border-b border-[#E2E8F0] flex items-center justify-between gap-3 shrink-0">
      <div className="flex items-center gap-2.5 min-w-0">
        <div className="w-8 h-8 bg-[#064343] text-white flex items-center justify-center shrink-0">
          <MessageSquare className="w-4 h-4" />
        </div>
        <div className="min-w-0">
          <p className="text-[12px] font-bold uppercase tracking-[0.08em] text-[#0F172A] font-heading truncate">
            TRỢ LÝ AI GYMX
          </p>
          <p className="text-[11px] font-medium text-[#0D6E6E] truncate">
            Tư vấn gói tập &amp; đặt lịch 24/7
          </p>
        </div>
      </div>

      <div className="flex items-center gap-1 shrink-0">
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          onClick={onReset}
          title="Cuộc trò chuyện mới"
          aria-label="Cuộc trò chuyện mới"
          className="size-8 rounded-none text-[#64748B] hover:text-[#0F172A] hover:bg-[#F1F5F9] cursor-pointer"
        >
          <PopReloadIcon size={15} />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          onClick={onClose}
          title="Thu gọn"
          aria-label="Đóng khung chat"
          className="size-8 rounded-none text-[#64748B] hover:text-[#0F172A] hover:bg-[#F1F5F9] cursor-pointer"
        >
          <X className="w-4 h-4" />
        </Button>
      </div>
    </div>
  );
}
