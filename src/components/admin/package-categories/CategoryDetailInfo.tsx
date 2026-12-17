'use client';

import React from 'react';
import { InfoItem } from '@/components/ui';
import { EmptyState } from '@/components/shared';
import { formatDate } from '@/lib/utils/formatters';
import type { PackageCategoryDetail, PackageCategorySummary } from '@/types/packageCategory';

interface CategoryDetailInfoProps {
  category: PackageCategorySummary | PackageCategoryDetail;
}

export function CategoryDetailInfo({ category }: CategoryDetailInfoProps) {
  const hasDescription = Boolean(category.description && category.description.trim());

  return (
    <div className="space-y-5 min-[1680px]:space-y-8">
      <div className="bg-white rounded-xl">
        <div className="border-b border-[#F1F5F9] pb-1.5 min-[1680px]:pb-2 mb-3.5 min-[1680px]:mb-4">
          <h4 className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#011010] tracking-[-0.0074em] uppercase">
            THÔNG TIN DANH MỤC
          </h4>
        </div>

        <div className="px-2 sm:px-4 min-[1680px]:px-5 grid grid-cols-1 sm:grid-cols-3 gap-x-5 min-[1680px]:gap-x-8 gap-y-4 min-[1680px]:gap-y-6">
          <InfoItem
            label="Mã danh mục"
            value={category.code}
            isHighlight
          />

          <InfoItem
            label="Tên danh mục"
            value={category.name}
          />

          <InfoItem
            label="Số gói tập liên kết"
            value={`${category.packagesCount} gói`}
            isHighlight={category.packagesCount > 0}
          />

          <InfoItem
            label="Ngày tạo"
            value={formatDate(category.createdDate)}
          />

          <InfoItem
            label="Trạng thái"
            value={category.status === 'ACTIVE' ? 'Đang hoạt động' : 'Ngừng hoạt động'}
            valueClassName={category.status === 'ACTIVE' ? 'text-emerald-700' : 'text-slate-500'}
          />

          <InfoItem
            label="Cập nhật lần cuối"
            value={formatDate(category.lastModifiedDate) || 'Chưa cập nhật'}
          />
        </div>
      </div>

      <div className="bg-white rounded-xl">
        <div className="border-b border-[#F1F5F9] pb-1.5 min-[1680px]:pb-2 mb-3.5 min-[1680px]:mb-4">
          <h4 className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#011010] tracking-[-0.0074em] uppercase">
            MÔ TẢ DANH MỤC
          </h4>
        </div>

        {hasDescription ? (
          <div className="px-2 sm:px-4 min-[1680px]:px-5">
            <p className="text-[13px] min-[1680px]:text-[14px] text-[#202939] leading-relaxed whitespace-pre-line break-words">
              {category.description}
            </p>
          </div>
        ) : (
          <EmptyState
            illustration="box"
            size="sm"
            title="Chưa có mô tả chi tiết"
            description="Danh mục gói tập này chưa được bổ sung nội dung mô tả."
          />
        )}
      </div>
    </div>
  );
}

export default CategoryDetailInfo;
