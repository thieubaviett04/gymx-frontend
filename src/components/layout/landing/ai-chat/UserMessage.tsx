'use client';

import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { EditPencilIcon } from '@/components/ui/icons';
import CopyIconButton from './CopyIconButton';

interface UserMessageProps {
  content: string;
  disabled?: boolean;
  onEditSubmit: (newContent: string) => void;
}

export default function UserMessage({
  content,
  disabled = false,
  onEditSubmit,
}: UserMessageProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState(content);

  const handleStartEdit = () => {
    if (disabled) {
      return;
    }
    setDraft(content);
    setIsEditing(true);
  };

  const handleCancelEdit = () => {
    setDraft(content);
    setIsEditing(false);
  };

  const handleSubmitEdit = () => {
    if (disabled) {
      return;
    }
    const trimmed = draft.trim();
    if (!trimmed) {
      return;
    }
    setIsEditing(false);
    if (trimmed !== content.trim()) {
      onEditSubmit(trimmed);
    }
  };

  const handleTextareaKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      handleCancelEdit();
      return;
    }
    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      handleSubmitEdit();
    }
  };

  if (isEditing) {
    return (
      <div className="flex flex-col items-end w-full">
        <div className="w-[90%] bg-white border border-[#064343] p-2.5 space-y-2 shadow-sm">
          <Textarea
            autoResize
            minHeight={72}
            maxHeight={140}
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={handleTextareaKeyDown}
            rows={3}
            maxLength={500}
            autoFocus
            disabled={disabled}
            aria-label="Chỉnh sửa tin nhắn"
            className="rounded-none bg-[#F8FAFC] border-[#CBD5E1] focus:border-[#064343] focus:ring-0 px-2.5 py-2 text-[13.5px] text-[#0F172A]"
          />
          <div className="flex items-center justify-end gap-2">
            <Button
              type="button"
              variant="ghost"
              size="xs"
              onClick={handleCancelEdit}
              className="rounded-none bg-[#F1F5F9] hover:bg-[#E2E8F0] text-[#475569] cursor-pointer"
            >
              Hủy
            </Button>
            <Button
              type="button"
              variant="secondary"
              size="xs"
              onClick={handleSubmitEdit}
              disabled={disabled || !draft.trim()}
              className="rounded-none bg-[#064343] hover:bg-[#0D6E6E] text-white cursor-pointer"
            >
              Gửi lại
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="group flex flex-col items-end max-w-[85%] ml-auto">
      <div className="px-3.5 py-2.5 bg-[#064343] border border-[#064343] text-white text-[13.5px] leading-relaxed whitespace-pre-wrap break-words">
        {content}
      </div>

      <div className="mt-1 flex items-center gap-1 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
        <Button
          type="button"
          variant="ghost"
          size="xs"
          onClick={handleStartEdit}
          disabled={disabled}
          title="Sửa"
          aria-label="Sửa tin nhắn"
          className="size-6 p-0 rounded-none text-[#64748B] hover:text-[#0F172A] hover:bg-[#F1F5F9] cursor-pointer"
        >
          <EditPencilIcon size={14} color="currentColor" />
        </Button>
        <CopyIconButton
          text={content}
          label="Sao chép tin nhắn"
          copiedLabel="Đã sao chép tin nhắn"
        />
      </div>
    </div>
  );
}
