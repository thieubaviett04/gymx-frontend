'use client';

import React from 'react';
import { InfoItem } from '@/components/ui';
import { EmptyState } from '@/components/shared';
import {
  formatVND,
  formatDate,
  formatDateTime,
} from '@/lib/utils/formatters';
import { isPtPackage, type PackageDetail, type PackageSummary } from '@/types/package';

interface PackageGeneralTabProps {
  packageData: PackageDetail | PackageSummary;
}

export function PackageGeneralTab({ packageData }: PackageGeneralTabProps) {
  const durationText = packageData.durationMonths
    ? `${packageData.durationMonths} tháng`
    : packageData.durationDays
    ? `${packageData.durationDays} ngày`
    : '—';

  const hasDescription = Boolean(packageData.description && packageData.description.trim());
  const isDynamicPt =
    isPtPackage(packageData) &&
    Boolean(packageData.totalSessions && packageData.totalSessions > 0) &&
    packageData.price === 0;

  return (
    <>
      <div className="bg-white rounded-xl">
        <div className="border-b border-[#F1F5F9] pb-1.5 min-[1680px]:pb-2 mb-3.5 min-[1680px]:mb-4 mr-2 sm:mr-4 min-[1680px]:mr-5">
          <h4 className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#011010] tracking-[-0.0074em] uppercase">
            THÔNG TIN GÓI TẬP
          </h4>
        </div>

        <div className="px-2 sm:px-4 min-[1680px]:px-5 grid grid-cols-1 sm:grid-cols-3 gap-x-5 min-[1680px]:gap-x-8 gap-y-4 sm:gap-y-5 min-[1680px]:gap-y-6">
          <InfoItem label="Tên gói tập" value={packageData.name} />

          <InfoItem
            label="Mã gói tập"
            value={packageData.packageCode}
            isHighlight
          />

          <InfoItem
            label="Loại hình gói tập"
            value={packageData.categoryName || 'Chưa phân loại'}
          />

          <InfoItem
            label="Giá niêm yết"
            value={isDynamicPt ? 'Theo giá/buổi của huấn luyện viên' : formatVND(packageData.price)}
            isHighlight
          />

          <InfoItem
            label={packageData.totalSessions && packageData.totalSessions > 0 ? 'Hạn sử dụng' : 'Thời hạn'}
            value={durationText}
          />

          {packageData.totalSessions && packageData.totalSessions > 0 ? (
            <InfoItem
              label="Số buổi tập"
              value={`${packageData.totalSessions} buổi`}
              isHighlight
            />
          ) : (
            <InfoItem
              label="Số hội viên đang dùng"
              value={`${packageData.activeMembersCount} hội viên`}
              isHighlight={packageData.activeMembersCount > 0}
            />
          )}

          {packageData.totalSessions && packageData.totalSessions > 0 && (
            <InfoItem
              label="Số hội viên đang dùng"
              value={`${packageData.activeMembersCount} hội viên`}
              isHighlight={packageData.activeMembersCount > 0}
            />
          )}

          <InfoItem
            label="Thời gian bắt đầu"
            value={formatDate(packageData.effectiveStartDate)}
          />

          <InfoItem
            label="Ngày tạo gói"
            value={formatDateTime(packageData.createdDate)}
          />

          <InfoItem
            label="Cập nhật gần nhất"
            value={
              'lastModifiedDate' in packageData && packageData.lastModifiedDate
                ? formatDateTime(packageData.lastModifiedDate)
                : formatDateTime(packageData.createdDate)
            }
          />
        </div>
      </div>

      <div className="bg-white rounded-xl pt-1 min-[1680px]:pt-2">
        <div className="border-b border-[#F1F5F9] pb-1.5 min-[1680px]:pb-2 mb-3.5 min-[1680px]:mb-4 mr-2 sm:mr-4 min-[1680px]:mr-5">
          <h4 className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#011010] tracking-[-0.0074em] uppercase">
            MÔ TẢ GÓI TẬP
          </h4>
        </div>

        {hasDescription ? (
          <div className="px-2 sm:px-4 min-[1680px]:px-5">
            <p className="text-[13px] min-[1680px]:text-[14px] text-[#202939] leading-relaxed whitespace-pre-line break-words">
              {packageData.description}
            </p>
          </div>
        ) : (
          <EmptyState
            illustration="box"
            size="sm"
            title="Chưa có mô tả chi tiết"
            description="Gói tập này chưa được bổ sung nội dung mô tả quyền lợi."
          />
        )}
      </div>
    </>
  );
}

export default PackageGeneralTab;
