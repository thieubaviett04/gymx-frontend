'use client';

import React from 'react';
import {
  formatVND,
  formatDate,
  formatDateTime,
} from '@/lib/utils/formatters';
import { isPtPackage, type PackageDetail, type PackageSummary } from '@/types/package';

interface PackageGeneralTabProps {
  packageData: PackageDetail | PackageSummary;
}

function InfoItem({
  label,
  value,
  isHighlight = false,
  className = '',
}: {
  label: string;
  value?: React.ReactNode;
  isHighlight?: boolean;
  className?: string;
}) {
  return (
    <div className={`flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0 ${className}`}>
      <span className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#64748B] leading-none">
        {label}
      </span>
      <div
        className={`text-[13px] min-[1680px]:text-[14px] leading-relaxed break-words ${
          isHighlight
            ? 'font-semibold text-[#064343]'
            : 'font-medium text-[#011010]'
        }`}
      >
        {value || '—'}
      </div>
    </div>
  );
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

        <div className="px-2 sm:px-4 min-[1680px]:px-5 grid grid-cols-1 sm:grid-cols-3 gap-x-5 min-[1680px]:gap-x-8 gap-y-4 sm:gap-y-5 min-[1680px]:gap-y-8">
          <InfoItem label="Tên gói tập" value={packageData.name} />

          <InfoItem
            label="Loại hình gói tập"
            value={packageData.categoryName || 'Chưa phân loại'}
          />

          <InfoItem
            label="Giá niêm yết"
            value={isDynamicPt ? 'Theo giá/buổi của HLV' : formatVND(packageData.price)}
            isHighlight
          />

          <InfoItem
            label="Mã gói tập"
            value={packageData.packageCode}
            isHighlight
          />

          <InfoItem
            label={packageData.totalSessions && packageData.totalSessions > 0 ? 'Hạn sử dụng' : 'Thời hạn'}
            value={durationText}
          />

          {packageData.totalSessions && packageData.totalSessions > 0 && (
            <InfoItem
              label="Số buổi tập"
              value={`${packageData.totalSessions} buổi`}
              isHighlight
            />
          )}

          <InfoItem
            label="Thời gian bắt đầu"
            value={formatDate(packageData.effectiveStartDate)}
          />

          <InfoItem
            label="Số hội viên đang dùng"
            value={`${packageData.activeMembersCount} hội viên`}
            isHighlight={packageData.activeMembersCount > 0}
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
          <div className="w-full flex flex-col items-center justify-center py-8 sm:py-10 min-[1680px]:py-14">
            <img
              src="/images/empty-rating.svg"
              alt="Chưa có mô tả chi tiết"
              className="w-[82px] h-[95px] min-[1680px]:w-[104px] min-[1680px]:h-[121px] object-contain mb-3 min-[1680px]:mb-4"
            />
            <p className="text-[14px] min-[1680px]:text-[16px] text-[#000000] font-normal leading-6 min-[1680px]:leading-7 text-center">
              Chưa có mô tả chi tiết cho gói tập này
            </p>
          </div>
        )}
      </div>
    </>
  );
}

export default PackageGeneralTab;
