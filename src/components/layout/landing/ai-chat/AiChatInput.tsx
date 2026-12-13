'use client';

import React from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { PopPaperPlaneIcon } from '@/components/ui/icons';

interface AiChatInputProps {
  value: string;
  disabled?: boolean;
  onChange: (value: string) => void;
  onSubmit: (rawText: string) => void;
}

export default function AiChatInput({
  value,
  disabled = false,
  onChange,
  onSubmit,
}: AiChatInputProps) {
  const handleFormSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    onSubmit(value);
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      onSubmit(value);
    }
  };

  return (
    <form
      onSubmit={handleFormSubmit}
      className="p-3 bg-white border-t border-[#E2E8F0] flex items-end gap-2 shrink-0"
    >
      <Textarea
        autoResize
        minHeight={40}
        maxHeight={112}
        rows={1}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={handleKeyDown}
        placeholder="Hỏi gói tập, HLV hoặc đặt lịch..."
        maxLength={500}
        disabled={disabled}
        className="flex-1 rounded-none px-3 py-2 bg-[#F8FAFC] border-[#CBD5E1] focus:border-[#064343] focus:ring-0 text-[13.5px] leading-relaxed text-[#0F172A] placeholder:text-[#64748B] [scrollbar-width:thin] [scrollbar-color:#CBD5E1_transparent]"
      />
      <Button
        type="submit"
        variant="secondary"
        size="icon"
        disabled={disabled || !value.trim()}
        aria-label="Gửi tin nhắn"
        className="rounded-none bg-[#064343] hover:bg-[#0D6E6E] disabled:opacity-45 border border-[#064343] text-white cursor-pointer"
      >
        <PopPaperPlaneIcon size={16} />
      </Button>
    </form>
  );
}
