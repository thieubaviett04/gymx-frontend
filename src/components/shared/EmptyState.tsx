import React from 'react';
import { LucideIcon } from 'lucide-react';
import { Button } from '@/components/ui';

export interface EmptyStateProps {
  title: string;
  description: string;
  icon?: LucideIcon;
  actionText?: string;
  onAction?: () => void;
}

export function EmptyState({
  title,
  description,
  actionText,
  onAction,
}: EmptyStateProps) {
  return (
    <div className="w-full flex flex-col items-center justify-center py-12 sm:py-16 px-4 text-center">
      <img
        src="/images/empty-rating.svg"
        alt={title}
        className="w-[104px] h-[121px] object-contain mb-4"
      />
      <p className="text-[15px] text-[#202939] font-medium text-center">{title}</p>
      {description && (
        <p className="text-[13px] text-[#64748B] text-center mt-1 max-w-[360px]">
          {description}
        </p>
      )}
      {actionText && onAction && (
        <Button onClick={onAction} size="sm" className="mt-4">
          {actionText}
        </Button>
      )}
    </div>
  );
}

export default EmptyState;
