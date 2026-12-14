'use client';

import React from 'react';
import { InfoItem } from '@/components/ui';
import { formatDate, formatDateTime, formatVND } from '@/lib/utils/formatters';
import type { ElectronicContractSummary } from '@/types/electronicContract';
import type {
  AdminMemberPackageDetailDto,
  AdminMemberPackageSummaryDto,
} from '@/types/memberPackage';
import { parseUtcYmd } from './packageDetailHelpers';

interface PackageOverviewTabsProps {
  activeTab: 'general' | 'contract_benefits';
  detailData: AdminMemberPackageDetailDto;
  pkg: AdminMemberPackageSummaryDto;
  electronicContract?: ElectronicContractSummary | null;
}

export function PackageOverviewTabs({
  activeTab,
  detailData,
  pkg,
  electronicContract = null,
}: PackageOverviewTabsProps) {
  const checkinHistory = detailData.checkinHistory || [];
  const usageBenefits = detailData.usageBenefits;
  const contractHistorySummary = detailData.contractHistorySummary;
  const companyInvoice = detailData.companyInvoice;
  const assistantTrainers = detailData.assistantTrainers || [];

  const totalSessions = pkg.totalSessions ?? usageBenefits?.contractSessions ?? null;
  const usedSessions = pkg.usedSessions ?? checkinHistory.length ?? 0;
  const hasTotalSessions = totalSessions !== null && totalSessions !== undefined && totalSessions > 0;

  const todayVnStr = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Ho_Chi_Minh',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());

  const startUtcMs = parseUtcYmd(pkg.startDate);
  const endUtcMs = parseUtcYmd(pkg.endDate);
  const todayUtcMs = parseUtcYmd(todayVnStr);

  const effectiveDaysRemaining = (() => {
    if (pkg.status === 'CANCELLED' || pkg.status === 'TRANSFERRED_OUT') return 0;
    if (pkg.status === 'SUSPENDED') return pkg.daysRemaining ?? 0;
    if (startUtcMs !== null && endUtcMs !== null && todayUtcMs !== null) {
      const dayMs = 1000 * 60 * 60 * 24;
      if (startUtcMs > todayUtcMs) {
        return Math.max(0, Math.round((endUtcMs - startUtcMs) / dayMs));
      }
      return Math.max(0, Math.round((endUtcMs - todayUtcMs) / dayMs));
    }
    return pkg.daysRemaining ?? null;
  })();

  let progressPercent = 0;
  let progressRatioText = '—';

  if (hasTotalSessions) {
    progressPercent = Math.min(100, Math.max(0, Math.round((usedSessions / totalSessions) * 100)));
    progressRatioText = `${usedSessions}/${totalSessions} Buổi`;
  } else if (startUtcMs !== null && endUtcMs !== null) {
    const dayMs = 1000 * 60 * 60 * 24;
    const spanDays = Math.max(1, Math.round((endUtcMs - startUtcMs) / dayMs));
    const isSuspended = pkg.status === 'SUSPENDED';
    const freezeStartUtcMs = parseUtcYmd(pkg.freezeStartDate);
    const frozenUntilUtcMs = parseUtcYmd(pkg.frozenUntil);
    const frozenDays =
      isSuspended && freezeStartUtcMs !== null && frozenUntilUtcMs !== null
        ? Math.max(0, Math.round((frozenUntilUtcMs - freezeStartUtcMs) / dayMs))
        : 0;
    const activeTotalDays = Math.max(1, spanDays - frozenDays);
    const referenceMs =
      isSuspended && freezeStartUtcMs !== null
        ? freezeStartUtcMs
        : (todayUtcMs ?? Date.now());
    const elapsedDays = Math.min(activeTotalDays, Math.max(0, Math.round((referenceMs - startUtcMs) / dayMs)));
    progressPercent = Math.min(100, Math.max(0, Math.round((elapsedDays / activeTotalDays) * 100)));
    progressRatioText = `${elapsedDays}/${activeTotalDays} Ngày`;
  }

  const bonusTimeText = (pkg.bonusMonths ?? 0) > 0
    ? `${pkg.bonusMonths} tháng`
    : ((pkg.bonusDays ?? 0) > 0 ? `${pkg.bonusDays} ngày` : '—');

  const bonusSessionsText = (pkg.bonusSessions ?? 0) > 0
    ? `${pkg.bonusSessions} buổi`
    : '—';

  const promotionText = [
    pkg.promotionName,
    pkg.couponCode ? `Mã: ${pkg.couponCode}` : '',
    (pkg.discountAmount ?? 0) > 0
      ? (pkg.discountPercent ?? 0) > 0
        ? `Giảm ${pkg.discountPercent}% (${formatVND(pkg.discountAmount ?? 0)})`
        : `Giảm ${formatVND(pkg.discountAmount ?? 0)}`
      : '',
  ]
    .filter(Boolean)
    .join(' · ');

  const hasVat =
    detailData.vatPercent !== undefined &&
    detailData.vatPercent !== null &&
    detailData.vatPercent > 0;

  if (activeTab === 'general') {
    return (
      <>
        <div className="bg-white rounded-xl">
          <div className="border-b border-[#F1F5F9] pb-2 mb-3.5 min-[1680px]:mb-4">
            <h4 className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#011010] tracking-[-0.0074em] uppercase">
              THÔNG TIN HỘI VIÊN
            </h4>
          </div>
          <div className="px-2 sm:px-3 min-[1680px]:px-5 grid grid-cols-1 sm:grid-cols-3 gap-x-4 min-[1680px]:gap-x-8 gap-y-4 min-[1680px]:gap-y-8">
            <InfoItem label="Họ và tên" value={pkg.memberName} />
            <InfoItem label="Mã hội viên" value={pkg.memberCode} isHighlight />
            <InfoItem label="Số điện thoại" value={pkg.memberPhone || '—'} />
            {detailData.memberDateOfBirth && (
              <InfoItem label="Ngày sinh" value={formatDate(detailData.memberDateOfBirth)} />
            )}
          </div>
        </div>

        <div className="bg-white rounded-xl">
          <div className="border-b border-[#F1F5F9] pb-2 mb-3.5 min-[1680px]:mb-4">
            <h4 className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#011010] tracking-[-0.0074em] uppercase">
              GÓI TẬP &amp; THỜI HẠN
            </h4>
          </div>
          <div className="px-2 sm:px-3 min-[1680px]:px-5 grid grid-cols-1 sm:grid-cols-3 gap-x-4 min-[1680px]:gap-x-8 gap-y-4 min-[1680px]:gap-y-8">
            <InfoItem label="Tên gói tập" value={pkg.packageName} isHighlight />
            <InfoItem label="Mã gói tập" value={pkg.packageCode} isHighlight />
            <InfoItem
              label="Loại hình gói tập"
              value={
                detailData.packageType === 'PT'
                  ? 'Gói Huấn luyện viên (PT)'
                  : (pkg.categoryName || 'Gói thường')
              }
            />

            <InfoItem
              label="Giá niêm yết"
              value={formatVND(pkg.price)}
              isHighlight
            />
            <InfoItem label="Ngày bắt đầu" value={formatDate(pkg.startDate)} />
            <InfoItem label="Ngày kết thúc" value={formatDate(pkg.endDate)} />

            <InfoItem
              label="Thời gian tặng thêm"
              value={bonusTimeText}
            />
            <InfoItem
              label="Buổi tập tặng thêm"
              value={bonusSessionsText}
            />
            <div className="flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0">
              <span className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#64748B] leading-none">
                Tiến độ sử dụng
              </span>
              <div className="flex items-center gap-2.5 pt-0.5">
                <div className="w-[60px] sm:w-[70px] bg-[#E2E8F0] h-2 rounded-full overflow-hidden shrink-0">
                  <div
                    className="h-full rounded-full bg-[#00a676] transition-all duration-300"
                    style={{ width: `${progressPercent}%` }}
                  />
                </div>
                <span className="text-[12.5px] min-[1680px]:text-[13.5px] font-semibold text-[#011010] whitespace-nowrap">
                  {progressRatioText}
                </span>
              </div>
            </div>

            <InfoItem
              label="Thời hạn còn lại"
              value={
                effectiveDaysRemaining !== null ? (
                  pkg.status === 'CANCELLED'
                    ? 'Đã hủy'
                    : pkg.status === 'TRANSFERRED_OUT'
                      ? 'Đã chuyển nhượng'
                      : pkg.status === 'SUSPENDED'
                        ? `Còn ${Math.max(0, effectiveDaysRemaining)} ngày (Tạm dừng${pkg.frozenUntil ? ` đến ${formatDate(pkg.frozenUntil)}` : ''})`
                        : startUtcMs !== null && todayUtcMs !== null && startUtcMs > todayUtcMs
                          ? `Chưa bắt đầu (Còn ${Math.max(0, effectiveDaysRemaining)} ngày)`
                          : effectiveDaysRemaining > 0
                            ? `Còn ${effectiveDaysRemaining} ngày`
                            : 'Đã hết hạn'
                ) : (
                  '—'
                )
              }
            />
            <InfoItem
              label="PT phụ trách"
              value={pkg.trainerName || '—'}
            />

            {promotionText && (
              <InfoItem label="Giảm giá / Khuyến mãi" value={promotionText} />
            )}

            {hasVat && (
              <>
                <InfoItem
                  label="Thuế VAT"
                  value={`${detailData.vatPercent}% (${formatVND(detailData.vatAmount || 0)})`}
                />
                <InfoItem
                  label="Tổng tiền thanh toán"
                  value={formatVND(detailData.totalAmountWithVat || pkg.price)}
                  isHighlight
                />
              </>
            )}

            {assistantTrainers.length > 0 && (
              <div className="sm:col-span-3 pt-3 border-t border-[#F1F5F9] flex flex-col gap-1 min-[1680px]:gap-1.5">
                <span className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#64748B] leading-none">
                  Trợ giảng / HLV kèm
                </span>
                <span className="text-[13px] min-[1680px]:text-[14px] leading-relaxed font-medium text-[#011010]">
                  {assistantTrainers.map((t) => t.trainerName).join(', ')}
                </span>
              </div>
            )}
          </div>
        </div>

        {pkg.transferredToMemberId && (
          <div className="bg-white rounded-xl">
            <div className="border-b border-[#F1F5F9] pb-2 mb-3.5 min-[1680px]:mb-4">
              <h4 className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#011010] tracking-[-0.0074em] uppercase">
                THÔNG TIN CHUYỂN NHƯỢNG
              </h4>
            </div>
            <div className="px-2 sm:px-3 min-[1680px]:px-5 grid grid-cols-1 sm:grid-cols-3 gap-x-4 min-[1680px]:gap-x-8 gap-y-4 min-[1680px]:gap-y-8">
              <InfoItem
                label="Chuyển nhượng sang"
                value={`${pkg.transferredToMemberName || 'Hội viên'} (${pkg.transferredToMemberCode || ''})`}
                isHighlight
              />
              <InfoItem
                label="Thời gian chuyển"
                value={pkg.transferredAt ? formatDateTime(pkg.transferredAt) : '—'}
              />
              <InfoItem
                label="Phí chuyển nhượng"
                value={pkg.transferFee ? formatVND(pkg.transferFee) : 'Miễn phí'}
              />
            </div>
          </div>
        )}
      </>
    );
  }

  const resolvedSignStatus = electronicContract
    ? electronicContract.status === 'SIGNED'
      ? 'Đã ký số X.509'
      : electronicContract.status === 'EXPIRED'
        ? 'Hết hạn liên kết ký'
        : 'Đang chờ ký điện tử'
    : contractHistorySummary?.signStatus || (pkg.customerSignedDate ? 'Đã ký' : 'Chưa ký');

  const resolvedSignedDate = electronicContract?.signedAtUtc
    ? formatDateTime(electronicContract.signedAtUtc)
    : pkg.customerSignedDate
      ? formatDate(pkg.customerSignedDate)
      : 'Chưa ký';

  return (
    <>
      {usageBenefits && (
        <div className="bg-white rounded-xl">
          <div className="border-b border-[#F1F5F9] pb-2 mb-3.5 min-[1680px]:mb-4">
            <h4 className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#011010] tracking-[-0.0074em] uppercase">
              QUYỀN LỢI &amp; PHẠM VI SỬ DỤNG
            </h4>
          </div>
          <div className="px-2 sm:px-3 min-[1680px]:px-5 grid grid-cols-1 sm:grid-cols-3 gap-x-4 min-[1680px]:gap-x-8 gap-y-4 min-[1680px]:gap-y-8">
            <InfoItem label="Hình thức gói" value={usageBenefits.packageMode} />
            <InfoItem label="Đơn vị tính" value={usageBenefits.packageUnit} />
            <InfoItem label="Khung giờ áp dụng" value={usageBenefits.applicableTimeSlots} />
            <InfoItem label="Khu vực áp dụng" value={usageBenefits.applicableAreas} />
            <InfoItem label="Ngày áp dụng trong tuần" value={usageBenefits.applicableDays} />
            <InfoItem label="Phạm vi chi nhánh" value={usageBenefits.applicableBranches} />
          </div>
        </div>
      )}

      <div className="bg-white rounded-xl">
        <div className="border-b border-[#F1F5F9] pb-2 mb-3.5 min-[1680px]:mb-4">
          <h4 className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#011010] tracking-[-0.0074em] uppercase">
            {electronicContract ? 'HỢP ĐỒNG ĐIỆN TỬ & KÝ KẾT' : 'HỢP ĐỒNG & KÝ KẾT'}
          </h4>
        </div>
        <div className="px-2 sm:px-3 min-[1680px]:px-5 grid grid-cols-1 sm:grid-cols-3 gap-x-4 min-[1680px]:gap-x-8 gap-y-4 min-[1680px]:gap-y-8">
          <InfoItem
            label="Số hợp đồng"
            value={pkg.contractNumber || '—'}
            isHighlight
          />
          <InfoItem
            label="Ngày lập hợp đồng"
            value={pkg.contractDate ? formatDate(pkg.contractDate) : formatDate(pkg.createdDate)}
          />
          <InfoItem
            label="Hình thức hợp đồng"
            value={electronicContract ? 'Hợp đồng điện tử (e-Contract)' : 'Hợp đồng thường'}
          />

          <InfoItem
            label="Trạng thái ký"
            value={resolvedSignStatus}
          />
          <InfoItem
            label="Ngày khách ký"
            value={resolvedSignedDate}
          />
          <InfoItem
            label="Nhân viên tạo hợp đồng"
            value={pkg.salesEmployeeName || 'Lễ tân hệ thống'}
          />

          {electronicContract && (
            <>
              <InfoItem
                label="Email nhận hợp đồng"
                value={electronicContract.memberEmail}
              />
              <InfoItem
                label="Số Serial chứng thư số"
                value={electronicContract.certificateSerialNumber || 'Chưa niêm phong'}
              />
            </>
          )}
        </div>
      </div>

      {companyInvoice && (companyInvoice.taxCode || companyInvoice.companyName) && (
        <div className="bg-white rounded-xl">
          <div className="border-b border-[#F1F5F9] pb-2 mb-3.5 min-[1680px]:mb-4">
            <h4 className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#011010] tracking-[-0.0074em] uppercase">
              THÔNG TIN XUẤT HÓA ĐƠN CÔNG TY
            </h4>
          </div>
          <div className="px-2 sm:px-3 min-[1680px]:px-5 grid grid-cols-1 sm:grid-cols-3 gap-x-4 min-[1680px]:gap-x-8 gap-y-4 min-[1680px]:gap-y-8">
            <InfoItem label="Mã số thuế" value={companyInvoice.taxCode} isHighlight />
            <InfoItem label="Tên công ty" value={companyInvoice.companyName} />
            <InfoItem label="Email nhận hóa đơn" value={companyInvoice.email} />
            <InfoItem label="Địa chỉ xuất hóa đơn" value={companyInvoice.address} className="sm:col-span-3" />
          </div>
        </div>
      )}
    </>
  );
}
