'use client';

import React from 'react';

interface TicketEmptyStateProps {
  title: string;
  subtitle?: string;
}

export function TicketEmptyState({ title, subtitle }: TicketEmptyStateProps) {
  return (
    <div className="w-full flex flex-col items-center justify-center py-12 sm:py-16 px-4">
      <img
        src="/images/empty-rating.svg"
        alt={title}
        className="w-[104px] h-[121px] object-contain mb-4"
      />
      <p className="text-[15px] text-[#202939] font-medium text-center">{title}</p>
      {subtitle && (
        <p className="text-[13px] text-[#64748B] text-center mt-1 max-w-[360px]">{subtitle}</p>
      )}
    </div>
  );
}

export default TicketEmptyState;
