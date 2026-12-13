'use client';

import React from 'react';
import { Button } from '@/components/ui/button';
import { CopyDocumentIcon, SquareCheckIcon } from '@/components/ui/icons';
import { useCopyToClipboard } from '@/lib/hooks';

interface CopyIconButtonProps {
  text: string;
  label: string;
  copiedLabel: string;
}

export default function CopyIconButton({
  text,
  label,
  copiedLabel,
}: CopyIconButtonProps) {
  const { copied, copyText } = useCopyToClipboard(2000);

  return (
    <Button
      type="button"
      variant="ghost"
      size="xs"
      onClick={() => void copyText(text)}
      title={copied ? 'Đã copy' : 'Copy'}
      aria-label={copied ? copiedLabel : label}
      className="size-6 p-0 rounded-none text-[#64748B] hover:text-[#0F172A] hover:bg-[#F1F5F9] cursor-pointer"
    >
      {copied ? (
        <SquareCheckIcon size={14} color="#0D6E6E" />
      ) : (
        <CopyDocumentIcon size={14} color="currentColor" />
      )}
    </Button>
  );
}
