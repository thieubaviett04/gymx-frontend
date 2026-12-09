'use client';

import React from 'react';
import { Textarea } from '@/components/ui';

interface PackageDescriptionSectionProps {
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
}

export function PackageDescriptionSection({
  value,
  onChange,
  disabled = false,
}: PackageDescriptionSectionProps) {
  return (
    <div className="bg-white">
      <div className="border-b border-[#F1F5F9] pb-1.5 min-[1680px]:pb-2 mb-3.5 min-[1680px]:mb-4 mr-2 sm:mr-4 min-[1680px]:mr-5">
        <h4 className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#011010] tracking-[-0.0074em] uppercase">
          MÔ TẢ GÓI TẬP
        </h4>
      </div>

      <div className="px-2 sm:px-4 min-[1680px]:px-5 flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0">
        <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939]">
          Mô tả chi tiết & Quyền lợi gói tập
        </label>
        <Textarea
          rows={4}
          autoResize
          minHeight={96}
          disabled={disabled}
          placeholder="Nhập thông tin giới thiệu, các quyền lợi của gói tập..."
          value={value || ''}
          onChange={(e) => onChange(e.target.value)}
        />
      </div>
    </div>
  );
}

export default PackageDescriptionSection;
