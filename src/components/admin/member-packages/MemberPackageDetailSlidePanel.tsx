'use client';

import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  X,
  Loader2,
  FileText,
  Clock,
  Sparkles,
  RefreshCw,
  PauseCircle,
  ArrowLeftRight,
  Receipt,
  User,
  History,
} from 'lucide-react';
import { adminMemberPackageService } from '@/lib/api/modules/adminMemberPackageService';
import { formatDate, formatDateTime, formatVND } from '@/lib/utils/formatters';
import type {
  AdminMemberPackageDetailDto,
  AdminMemberPackageInvoiceDto,
  AdminMemberPackageSummaryDto,
} from '@/types/memberPackage';
import type { MemberPackageStatus } from '@/types/package';
import { MEMBER_PACKAGE_STATUS_LABELS } from '@/types/member';
import { cn } from '@/lib/utils';
import { Tabs } from '@/components/ui';

interface MemberPackageDetailSlidePanelProps {
  packageId: string | null;
  isOpen: boolean;
  onClose: () => void;
  onNavigateAction?: (action: 'renew' | 'freeze' | 'reinstate' | 'transfer', pkg: AdminMemberPackageSummaryDto) => void;
}

export function getPackageStatusBadgeConfig(status: MemberPackageStatus | string, daysRemaining?: number | null) {
  const norm = (status || '').toUpperCase() as MemberPackageStatus;
  switch (norm) {
    case 'ACTIVE':
      if (daysRemaining !== undefined && daysRemaining !== null && daysRemaining <= 7 && daysRemaining > 0) {
        return {
          label: `Sắp hết hạn (${daysRemaining} ngày)`,
          bg: 'bg-amber-500',
          textColor: 'text-white',
        };
      }
      return {
        label: MEMBER_PACKAGE_STATUS_LABELS.ACTIVE || 'Đang hiệu lực',
        bg: 'bg-[#00D084]',
        textColor: 'text-white',
      };
    case 'PENDING_PAYMENT':
      return {
        label: MEMBER_PACKAGE_STATUS_LABELS.PENDING_PAYMENT || 'Chờ thanh toán',
        bg: 'bg-amber-500',
        textColor: 'text-white',
      };
    case 'SUSPENDED':
      return {
        label: MEMBER_PACKAGE_STATUS_LABELS.SUSPENDED || 'Đang bảo lưu',
        bg: 'bg-blue-500',
        textColor: 'text-white',
      };
    case 'EXPIRED':
      return {
        label: MEMBER_PACKAGE_STATUS_LABELS.EXPIRED || 'Đã hết hạn',
        bg: 'bg-slate-400',
        textColor: 'text-white',
      };
    case 'CANCELLED':
      return {
        label: MEMBER_PACKAGE_STATUS_LABELS.CANCELLED || 'Đã hủy',
        bg: 'bg-rose-500',
        textColor: 'text-white',
      };
    case 'TRANSFERRED_OUT':
      return {
        label: MEMBER_PACKAGE_STATUS_LABELS.TRANSFERRED_OUT || 'Đã chuyển nhượng',
        bg: 'bg-purple-500',
        textColor: 'text-white',
      };
    default:
      return {
        label: status,
        bg: 'bg-slate-400',
        textColor: 'text-white',
      };
  }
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
    <div className={cn('flex flex-col gap-1.5 min-w-0', className)}>
      <span className="text-[13px] font-medium text-[#64748B] leading-none">
        {label}
      </span>
      <div
        className={cn(
          'text-[14px] leading-relaxed break-words',
          isHighlight ? 'font-semibold text-[#064343]' : 'font-medium text-[#011010]'
        )}
      >
        {value || 'Chưa chọn'}
      </div>
    </div>
  );
}

const DETAIL_TABS = [
  { id: 'general', label: 'Thông tin chung' },
  { id: 'invoices', label: 'Hóa đơn & Biên lai' },
  { id: 'history', label: 'Lịch sử biến động' },
] as const;

export function MemberPackageDetailSlidePanel({
  packageId,
  isOpen,
  onClose,
  onNavigateAction,
}: MemberPackageDetailSlidePanelProps) {
  const [activeTab, setActiveTab] = useState<'general' | 'invoices' | 'history'>('general');

  const { data: detailData, isLoading } = useQuery({
    queryKey: ['admin-member-package-detail', packageId],
    queryFn: async () => {
      if (!packageId) return null;
      const res = await adminMemberPackageService.getMemberPackageDetail(packageId);
      return res.data as AdminMemberPackageDetailDto;
    },
    enabled: isOpen && Boolean(packageId),
  });

  if (!isOpen || !packageId) return null;

  const pkg = detailData?.package;
  const invoices = detailData?.invoices || [];

  const statusConfig = pkg ? getPackageStatusBadgeConfig(pkg.status, pkg.daysRemaining) : null;

  const durationText = pkg
    ? `${formatDate(pkg.startDate)} → ${formatDate(pkg.endDate)}`
    : '—';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Chi tiết hợp đồng gói tập"
      className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-[1px] animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:w-[880px] max-w-full bg-white h-full shadow-[0px_25px_50px_-12px_rgba(0,0,0,0.25)] border-l border-[#E2E8F0] flex flex-col overflow-hidden animate-in slide-in-from-right duration-300"
      >
        {/* Header Drawer */}
        <div className="pt-6 pb-4 pr-6 pl-0 flex items-center justify-between shrink-0 bg-white border-b border-[#F1F5F9]">
          <div className="flex items-center h-[28px] border-l-[4px] border-[#064343] pl-5">
            <h2 className="text-[20px] sm:text-[22px] font-bold text-[#011010] leading-none tracking-[-0.025em]">
              Chi tiết hợp đồng gói tập
            </h2>
          </div>

          <div className="flex items-center gap-3 sm:gap-4">
            {statusConfig && (
              <div className="flex items-center gap-2">
                <span className="text-[13px] font-medium text-[#64748B] hidden sm:inline">Trạng thái:</span>
                <span
                  className={cn(
                    'text-[13px] font-medium leading-[16px] px-3 py-1 rounded-[6px]',
                    statusConfig.bg,
                    statusConfig.textColor
                  )}
                >
                  {statusConfig.label}
                </span>
              </div>
            )}

            <div className="hidden sm:block w-[1px] h-4 bg-[#E2E8F0]" />

            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-full bg-[#F5F5F5] hover:bg-[#E5E5E5] text-[#525252] flex items-center justify-center transition-colors cursor-pointer ml-1"
              aria-label="Đóng"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Tab Switcher */}
        <div className="px-6 py-4 shrink-0 bg-white border-b border-[#F1F5F9]">
          <Tabs
            tabs={DETAIL_TABS as unknown as { id: 'general' | 'invoices' | 'history'; label: string }[]}
            activeTab={activeTab}
            onChange={(tab) => setActiveTab(tab as 'general' | 'invoices' | 'history')}
          />
        </div>

        {/* Body Content */}
        <div className="flex-1 overflow-y-auto px-6 py-6 space-y-7">
          {isLoading ? (
            <div className="flex flex-col items-center justify-center py-24 text-[#64748B]">
              <Loader2 className="w-8 h-8 animate-spin text-[#064343] mb-3" />
              <p className="text-[14px]">Đang tải dữ liệu chi tiết hợp đồng...</p>
            </div>
          ) : !pkg ? (
            <div className="bg-slate-50 rounded-[12px] p-8 text-center text-[#64748B] border border-[#E2E8F0]">
              Không tìm thấy thông tin gói tập.
            </div>
          ) : activeTab === 'general' ? (
            <div className="space-y-7">
              {/* Khối 1: Thông tin hội viên */}
              <div className="bg-white rounded-xl">
                <div className="border-b border-[#F1F5F9] pb-2.5 mb-4">
                  <h4 className="text-[13px] font-semibold text-[#011010] tracking-[-0.0074em] uppercase">
                    THÔNG TIN HỘI VIÊN
                  </h4>
                </div>
                <div className="px-2 sm:px-4 grid grid-cols-1 sm:grid-cols-3 gap-x-8 gap-y-6">
                  <InfoItem label="Họ và tên" value={pkg.memberName} />
                  <InfoItem label="Mã hội viên" value={pkg.memberCode} isHighlight />
                  <InfoItem label="Số điện thoại" value={pkg.memberPhone || 'Chưa chọn'} />
                </div>
              </div>

              {/* Khối 2: Thông tin gói tập & thời hạn */}
              <div className="bg-white rounded-xl">
                <div className="border-b border-[#F1F5F9] pb-2.5 mb-4">
                  <h4 className="text-[13px] font-semibold text-[#011010] tracking-[-0.0074em] uppercase">
                    GÓI TẬP &amp; THỜI HẠN
                  </h4>
                </div>
                <div className="px-2 sm:px-4 grid grid-cols-1 sm:grid-cols-3 gap-x-8 gap-y-6">
                  <InfoItem label="Tên gói tập" value={pkg.packageName} isHighlight />
                  <InfoItem label="Mã gói tập" value={pkg.packageCode} />
                  <InfoItem label="Loại gói" value={pkg.categoryName || 'Gói thường'} />

                  <InfoItem label="Ngày bắt đầu" value={formatDate(pkg.startDate)} />
                  <InfoItem label="Ngày kết thúc" value={formatDate(pkg.endDate)} />
                  <InfoItem
                    label="Thời hạn còn lại"
                    value={
                      pkg.daysRemaining !== null ? (
                        <span className={cn(pkg.daysRemaining <= 7 ? 'text-amber-600 font-bold' : 'text-[#064343]')}>
                          {pkg.daysRemaining > 0 ? `Còn ${pkg.daysRemaining} ngày` : 'Đã hết hạn'}
                        </span>
                      ) : (
                        'Chưa chọn'
                      )
                    }
                  />

                  <InfoItem
                    label="Giá gói áp dụng"
                    value={formatVND(pkg.price)}
                    isHighlight
                  />

                  <InfoItem
                    label="Huấn luyện viên phụ trách"
                    value={
                      pkg.trainerName ? (
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200 font-semibold text-[13px]">
                          {pkg.trainerName}
                        </span>
                      ) : (
                        <span className="text-slate-400">Không áp dụng gói thường</span>
                      )
                    }
                  />

                  {pkg.totalSessions !== null && pkg.totalSessions > 0 && (
                    <InfoItem
                      label="Số buổi tập"
                      value={`Đã tập ${pkg.usedSessions || 0} / Tổng ${pkg.totalSessions} buổi`}
                    />
                  )}
                </div>
              </div>

              {/* Khối 3: Hợp đồng & điều khoản */}
              <div className="bg-white rounded-xl">
                <div className="border-b border-[#F1F5F9] pb-2.5 mb-4">
                  <h4 className="text-[13px] font-semibold text-[#011010] tracking-[-0.0074em] uppercase">
                    HỢP ĐỒNG &amp; KÝ KẾT
                  </h4>
                </div>
                <div className="px-2 sm:px-4 grid grid-cols-1 sm:grid-cols-3 gap-x-8 gap-y-6">
                  <InfoItem
                    label="Số hợp đồng"
                    value={pkg.contractNumber || 'Chưa chọn'}
                    isHighlight
                  />
                  <InfoItem
                    label="Ngày lập hợp đồng"
                    value={pkg.contractDate ? formatDate(pkg.contractDate) : formatDate(pkg.createdDate)}
                  />
                  <InfoItem
                    label="Nhân viên phụ trách"
                    value={pkg.salesEmployeeName || 'Lễ tân hệ thống'}
                  />

                  {Boolean(((pkg.discountPercent ?? 0) > 0) || ((pkg.discountAmount ?? 0) > 0)) && (
                    <InfoItem
                      label="Ưu đãi / Chiết khấu"
                      value={
                        (pkg.discountPercent ?? 0) > 0
                          ? `${pkg.discountPercent}% (${formatVND(pkg.discountAmount ?? 0)})`
                          : formatVND(pkg.discountAmount ?? 0)
                      }
                    />
                  )}

                  {Boolean(((pkg.bonusMonths ?? 0) > 0) || ((pkg.bonusDays ?? 0) > 0)) && (
                    <InfoItem
                      label="Thời gian tặng thêm"
                      value={`${(pkg.bonusMonths ?? 0) > 0 ? `${pkg.bonusMonths} tháng ` : ''}${(pkg.bonusDays ?? 0) > 0 ? `${pkg.bonusDays} ngày` : ''}`}
                    />
                  )}

                  <InfoItem
                    label="Ghi chú đăng ký"
                    value={pkg.note || 'Không có ghi chú'}
                    className="sm:col-span-3"
                  />
                </div>
              </div>
            </div>
          ) : activeTab === 'invoices' ? (
            <div className="space-y-5">
              <div className="border-b border-[#F1F5F9] pb-2.5 mb-4">
                <h4 className="text-[13px] font-semibold text-[#011010] tracking-[-0.0074em] uppercase">
                  DANH SÁCH HÓA ĐƠN &amp; BIÊN LAI THANH TOÁN ({invoices.length})
                </h4>
              </div>

              {invoices.length === 0 ? (
                <div className="bg-slate-50 rounded-[10px] p-8 text-center text-[#64748B] border border-[#E2E8F0]">
                  Chưa có lịch sử hóa đơn nào cho hợp đồng này.
                </div>
              ) : (
                <div className="border border-[#E2E8F0] rounded-[8px] overflow-hidden">
                  <table className="w-full text-left border-collapse text-[13px]">
                    <thead>
                      <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#64748B] font-semibold text-[12px] uppercase">
                        <th className="py-3 px-4">Mã hóa đơn</th>
                        <th className="py-3 px-4">Loại biên lai</th>
                        <th className="py-3 px-4">Số tiền</th>
                        <th className="py-3 px-4">Phương thức</th>
                        <th className="py-3 px-4">Thời gian</th>
                        <th className="py-3 px-4 text-center">Trạng thái</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F1F5F9] bg-white">
                      {invoices.map((inv) => (
                        <tr key={inv.invoiceId} className="hover:bg-slate-50/70 transition-colors">
                          <td className="py-3 px-4 font-semibold text-[#064343]">
                            {inv.invoiceNumber}
                          </td>
                          <td className="py-3 px-4 text-[#202939]">
                            {inv.referenceType === 'PACKAGE' ? 'Đăng ký gói tập' : inv.referenceType}
                          </td>
                          <td className="py-3 px-4 font-bold text-[#202939]">
                            {formatVND(inv.amount)}
                          </td>
                          <td className="py-3 px-4">
                            <span className="inline-flex items-center px-2 py-0.5 rounded text-[11.5px] font-medium bg-slate-100 text-slate-700">
                              {inv.paymentMethod === 'VIETQR' ? 'Chuyển khoản QR' : 'Tiền mặt tại quầy'}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-[#64748B]">
                            {inv.paidAt ? formatDateTime(inv.paidAt) : formatDateTime(inv.issuedAt)}
                          </td>
                          <td className="py-3 px-4 text-center">
                            <span
                              className={cn(
                                'inline-flex items-center px-2.5 py-0.5 rounded-full text-[11.5px] font-semibold',
                                inv.status === 'PAID'
                                  ? 'bg-[#00D084]/15 text-[#00875A]'
                                  : 'bg-amber-100 text-amber-800'
                              )}
                            >
                              {inv.status === 'PAID' ? 'ĐÃ THANH TOÁN' : inv.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-6">
              {/* Tab Lịch sử biến động: Bảo lưu & Sang nhượng */}
              <div className="bg-white rounded-xl">
                <div className="border-b border-[#F1F5F9] pb-2.5 mb-4">
                  <h4 className="text-[13px] font-semibold text-[#011010] tracking-[-0.0074em] uppercase">
                    LỊCH SỬ BẢO LƯU (FREEZE)
                  </h4>
                </div>

                {pkg.frozenUntil || pkg.freezeReason ? (
                  <div className="px-2 sm:px-4 grid grid-cols-1 sm:grid-cols-3 gap-x-8 gap-y-5">
                    <InfoItem
                      label="Bảo lưu đến ngày"
                      value={pkg.frozenUntil ? formatDate(pkg.frozenUntil) : '—'}
                      isHighlight
                    />
                    <InfoItem
                      label="Phí bảo lưu"
                      value={pkg.freezeFee ? formatVND(pkg.freezeFee) : 'Miễn phí'}
                    />
                    <InfoItem
                      label="Lý do bảo lưu"
                      value={pkg.freezeReason || 'Không có lý do cụ thể'}
                      className="sm:col-span-3"
                    />
                  </div>
                ) : (
                  <p className="text-[13.5px] text-[#64748B] px-2 sm:px-4">
                    Gói tập này chưa từng thực hiện bảo lưu.
                  </p>
                )}
              </div>

              <div className="bg-white rounded-xl">
                <div className="border-b border-[#F1F5F9] pb-2.5 mb-4">
                  <h4 className="text-[13px] font-semibold text-[#011010] tracking-[-0.0074em] uppercase">
                    LỊCH SỬ CHUYỂN NHƯỢNG (TRANSFER)
                  </h4>
                </div>

                {pkg.transferredToMemberId ? (
                  <div className="px-2 sm:px-4 grid grid-cols-1 sm:grid-cols-3 gap-x-8 gap-y-5">
                    <InfoItem
                      label="Chuyển nhượng sang"
                      value={`${pkg.transferredToMemberName || 'Hội viên'} (${pkg.transferredToMemberCode || ''})`}
                      isHighlight
                    />
                    <InfoItem
                      label="Thời gian chuyển"
                      value={pkg.transferredAt ? formatDateTime(pkg.transferredAt) : 'Chưa chọn'}
                    />
                    <InfoItem
                      label="Phí chuyển nhượng"
                      value={pkg.transferFee ? formatVND(pkg.transferFee) : 'Miễn phí'}
                    />
                  </div>
                ) : (
                  <p className="text-[13.5px] text-[#64748B] px-2 sm:px-4">
                    Gói tập chưa từng sang nhượng cho hội viên khác.
                  </p>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Panel Footer Actions */}
        <div className="p-4 sm:p-5 bg-[#F8FAFC] border-t border-[#E2E8F0] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2">
            {pkg && onNavigateAction && pkg.status === 'ACTIVE' && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onNavigateAction('renew', pkg);
                  }}
                  className="h-[38px] px-3.5 bg-white hover:bg-slate-50 border border-slate-200 text-[#202939] text-[13px] font-medium rounded-[8px] transition-colors inline-flex items-center gap-1.5 cursor-pointer shadow-2xs"
                >
                  <RefreshCw className="w-3.5 h-3.5 text-[#064343]" />
                  <span>Gia hạn gói</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onNavigateAction('freeze', pkg);
                  }}
                  className="h-[38px] px-3.5 bg-white hover:bg-slate-50 border border-slate-200 text-[#202939] text-[13px] font-medium rounded-[8px] transition-colors inline-flex items-center gap-1.5 cursor-pointer shadow-2xs"
                >
                  <PauseCircle className="w-3.5 h-3.5 text-blue-600" />
                  <span>Bảo lưu</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onNavigateAction('transfer', pkg);
                  }}
                  className="h-[38px] px-3.5 bg-white hover:bg-slate-50 border border-slate-200 text-[#202939] text-[13px] font-medium rounded-[8px] transition-colors inline-flex items-center gap-1.5 cursor-pointer shadow-2xs"
                >
                  <ArrowLeftRight className="w-3.5 h-3.5 text-purple-600" />
                  <span>Sang nhượng</span>
                </button>
              </>
            )}

            {pkg && onNavigateAction && pkg.status === 'SUSPENDED' && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onNavigateAction('reinstate', pkg);
                }}
                className="h-[38px] px-3.5 bg-[#064343] hover:bg-[#053737] text-white text-[13px] font-medium rounded-[8px] transition-colors inline-flex items-center gap-1.5 cursor-pointer shadow-2xs"
              >
                <span>Mở lại gói tập</span>
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            className="h-[38px] px-4 bg-slate-200 hover:bg-slate-300 text-[#202939] text-[13px] font-medium rounded-[8px] transition-colors cursor-pointer"
          >
            Đóng
          </button>
        </div>
      </div>
    </div>
  );
}

export default MemberPackageDetailSlidePanel;
