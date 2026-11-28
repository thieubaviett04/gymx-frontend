'use client';

import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Calendar,
  CheckCircle2,
  Clock,
  ExternalLink,
  FileText,
  Loader2,
  PauseCircle,
  RefreshCw,
  Send,
  User,
  X,
} from 'lucide-react';
import { adminMemberPackageService } from '@/lib/api/modules/adminMemberPackageService';
import { formatDate, formatVND } from '@/lib/utils/formatters';
import { formatPaymentMethodLabel } from '@/lib/payments';
import type {
  AdminMemberPackageDetailDto,
  AdminMemberPackageInvoiceDto,
  AdminMemberPackageSummaryDto,
} from '@/types/memberPackage';
import type { MemberPackageStatus } from '@/types/package';
import { MEMBER_PACKAGE_STATUS_LABELS } from '@/types/member';
import { cn } from '@/lib/utils';

interface MemberPackageDetailSlidePanelProps {
  packageId: string | null;
  isOpen: boolean;
  onClose: () => void;
  onNavigateAction?: (action: 'renew' | 'freeze' | 'reinstate' | 'transfer', pkg: AdminMemberPackageSummaryDto) => void;
}

export function getPackageStatusBadgeConfig(status: MemberPackageStatus | string, daysRemaining?: number) {
  const norm = (status || '').toUpperCase() as MemberPackageStatus;
  switch (norm) {
    case 'ACTIVE':
      if (daysRemaining !== undefined && daysRemaining <= 7 && daysRemaining > 0) {
        return {
          label: `Sắp hết hạn (${daysRemaining} ngày)`,
          bg: 'bg-[#F59E0B]',
          textColor: 'text-white',
        };
      }
      return {
        label: MEMBER_PACKAGE_STATUS_LABELS.ACTIVE || 'Đang hiệu lực',
        bg: 'bg-[#10B981]',
        textColor: 'text-white',
      };
    case 'PENDING_PAYMENT':
      return {
        label: MEMBER_PACKAGE_STATUS_LABELS.PENDING_PAYMENT || 'Chờ thanh toán',
        bg: 'bg-[#F59E0B]',
        textColor: 'text-white',
      };
    case 'SUSPENDED':
      return {
        label: MEMBER_PACKAGE_STATUS_LABELS.SUSPENDED || 'Đang bảo lưu',
        bg: 'bg-[#6366F1]',
        textColor: 'text-white',
      };
    case 'EXPIRED':
      return {
        label: MEMBER_PACKAGE_STATUS_LABELS.EXPIRED || 'Đã hết hạn',
        bg: 'bg-[#64748B]',
        textColor: 'text-white',
      };
    case 'CANCELLED':
      return {
        label: MEMBER_PACKAGE_STATUS_LABELS.CANCELLED || 'Đã hủy',
        bg: 'bg-[#EF4444]',
        textColor: 'text-white',
      };
    case 'TRANSFERRED_OUT':
      return {
        label: MEMBER_PACKAGE_STATUS_LABELS.TRANSFERRED_OUT || 'Đã chuyển nhượng',
        bg: 'bg-[#8B5CF6]',
        textColor: 'text-white',
      };
    default:
      return {
        label: status,
        bg: 'bg-slate-500',
        textColor: 'text-white',
      };
  }
}

export function MemberPackageDetailSlidePanel({
  packageId,
  isOpen,
  onClose,
  onNavigateAction,
}: MemberPackageDetailSlidePanelProps) {
  const [activeTab, setActiveTab] = useState<'summary' | 'invoices'>('summary');

  const { data: detailData, isLoading } = useQuery({
    queryKey: ['admin-member-package-detail', packageId],
    queryFn: async () => {
      if (!packageId) return null;
      const res = await adminMemberPackageService.getMemberPackageDetail(packageId);
      return res.data;
    },
    enabled: isOpen && Boolean(packageId),
  });

  if (!isOpen || !packageId) return null;

  const pkg = detailData?.package;
  const invoices = detailData?.invoices || [];

  const statusConfig = pkg ? getPackageStatusBadgeConfig(pkg.status, pkg.daysRemaining) : null;

  // Tính toán phần trăm tiến độ
  let progressPercent = 0;
  let progressLabel = '';
  if (pkg) {
    if (pkg.totalSessions && pkg.totalSessions > 0) {
      const used = pkg.usedSessions || 0;
      progressPercent = Math.min(100, Math.max(0, Math.round((used / pkg.totalSessions) * 100)));
      progressLabel = `${used}/${pkg.totalSessions} buổi (${progressPercent}%)`;
    } else {
      const start = new Date(pkg.startDate).getTime();
      const end = new Date(pkg.endDate).getTime();
      const now = Date.now();
      if (!isNaN(start) && !isNaN(end) && end > start) {
        const totalDuration = end - start;
        const elapsed = Math.max(0, now - start);
        progressPercent = Math.min(100, Math.max(0, Math.round((elapsed / totalDuration) * 100)));
        const remDays = Math.max(0, pkg.daysRemaining ?? 0);
        progressLabel = `Còn ${remDays} ngày (${100 - progressPercent}%)`;
      } else {
        progressLabel = pkg.daysRemaining !== null ? `Còn ${pkg.daysRemaining} ngày` : '—';
      }
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-[1px] animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="w-full sm:w-[760px] max-w-full bg-[#F8FAFC] h-full shadow-[0px_25px_50px_-12px_rgba(0,0,0,0.25)] border-l border-[#E2E8F0] flex flex-col overflow-hidden animate-in slide-in-from-right duration-300"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Panel Header */}
        <div className="h-[68px] px-6 bg-white border-b border-[#E2E8F0] flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-full bg-[#F0F5F5] flex items-center justify-center shrink-0 text-[#064343]">
              <FileText className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-[17px] font-bold text-[#0F172A] leading-tight truncate">
                Chi tiết Hợp đồng gói tập
              </h2>
              <p className="text-[12px] text-[#64748B] truncate mt-0.5">
                {pkg ? `${pkg.packageName} • ${pkg.memberCode} - ${pkg.memberName}` : 'Đang tải thông tin...'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-[#F1F5F9] hover:bg-[#E2E8F0] text-[#64748B] flex items-center justify-center transition-colors cursor-pointer"
            aria-label="Đóng"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Top Tab Bar: Tóm tắt / Lịch sử thanh toán */}
        <div className="px-6 pt-3 bg-white border-b border-[#E2E8F0] flex items-center gap-6 shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab('summary')}
            className={cn(
              'pb-3 text-[14px] font-medium transition-colors border-b-2 cursor-pointer',
              activeTab === 'summary'
                ? 'border-[#064343] text-[#064343] font-semibold'
                : 'border-transparent text-[#64748B] hover:text-[#0F172A]'
            )}
          >
            Tóm tắt hợp đồng
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('invoices')}
            className={cn(
              'pb-3 text-[14px] font-medium transition-colors border-b-2 cursor-pointer flex items-center gap-1.5',
              activeTab === 'invoices'
                ? 'border-[#064343] text-[#064343] font-semibold'
                : 'border-transparent text-[#64748B] hover:text-[#0F172A]'
            )}
          >
            <span>Lịch sử thanh toán</span>
            {invoices.length > 0 && (
              <span className="px-1.5 py-0.2 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-700">
                {invoices.length}
              </span>
            )}
          </button>
        </div>

        {/* Panel Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {isLoading ? (
            <div className="flex flex-col items-center justify-center py-20 text-[#64748B]">
              <Loader2 className="w-8 h-8 animate-spin text-[#064343] mb-3" />
              <p className="text-[13px]">Đang tải dữ liệu hợp đồng...</p>
            </div>
          ) : !pkg ? (
            <div className="bg-white rounded-[12px] p-8 text-center text-[#64748B] border border-[#E2E8F0]">
              Không tìm thấy thông tin gói tập.
            </div>
          ) : activeTab === 'summary' ? (
            /* TAB 1: TÓM TẮT - Card 3 cột chuẩn Figma node-id 1532-10845 */
            <div className="space-y-4">
              <div className="bg-white rounded-[12px] border border-[#EAEDF2] shadow-[0px_6px_30px_0px_rgba(175,190,211,0.12)] py-5 overflow-hidden">
                {/* Header Card Figma */}
                <div className="flex items-center justify-between pb-5 border-b border-[#F1F5F9] px-6">
                  {/* Left: Bar 4x24 #005994 + Tiêu đề 20px font-600 #202939 */}
                  <div className="flex items-center gap-3">
                    <div className="w-[4px] h-[24px] bg-[#005994] rounded-r-[12px]" />
                    <h3 className="text-[20px] font-semibold text-[#202939] tracking-tight leading-none">
                      Thông tin cơ bản
                    </h3>
                  </div>

                  {/* Right: Label Trạng thái 14px #777E90 + Badge */}
                  <div className="flex items-center gap-2">
                    <span className="text-[14px] text-[#777E90]">Trạng thái :</span>
                    {statusConfig && (
                      <span
                        className={cn(
                          'h-[24px] px-3 py-[5px] rounded-[6px] text-[13px] font-medium leading-none inline-flex items-center justify-center',
                          statusConfig.bg,
                          statusConfig.textColor
                        )}
                      >
                        {statusConfig.label}
                      </span>
                    )}
                  </div>
                </div>

                {/* Grid 3 cột theo Figma: gap: 24px, padding: 20px 24px 0 */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 px-6 pt-5">
                  {/* Hàng 1 */}
                  <div>
                    <p className="text-[14px] font-medium text-[#697586] mb-1">Hội viên</p>
                    <p className="text-[15px] font-medium text-[#202939]">
                      {pkg.memberName}{' '}
                      <span className="text-[13px] text-[#64748B]">({pkg.memberCode})</span>
                    </p>
                  </div>

                  <div>
                    <p className="text-[14px] font-medium text-[#697586] mb-1">Số điện thoại</p>
                    <p className="text-[15px] font-medium text-[#202939]">
                      {pkg.memberPhone || '—'}
                    </p>
                  </div>

                  <div>
                    <p className="text-[14px] font-medium text-[#697586] mb-1">Gói tập</p>
                    <p className="text-[15px] font-medium text-[#202939]">
                      {pkg.packageName}{' '}
                      <span className="text-[13px] text-[#64748B]">({pkg.packageCode})</span>
                    </p>
                  </div>

                  {/* Hàng 2 */}
                  <div>
                    <p className="text-[14px] font-medium text-[#697586] mb-1">Ngày bắt đầu</p>
                    <p className="text-[15px] font-medium text-[#202939]">
                      {formatDate(pkg.startDate)}
                    </p>
                  </div>

                  <div>
                    <p className="text-[14px] font-medium text-[#697586] mb-1">Ngày kết thúc</p>
                    <p className="text-[15px] font-medium text-[#202939]">
                      {formatDate(pkg.endDate)}
                    </p>
                  </div>

                  <div>
                    <p className="text-[14px] font-medium text-[#697586] mb-1">Giá gói (VNĐ)</p>
                    <p className="text-[16px] font-semibold text-[#2970FF]">
                      {formatVND(pkg.price)}
                    </p>
                  </div>

                  {/* Hàng 3 */}
                  <div>
                    <p className="text-[14px] font-medium text-[#697586] mb-1.5">Tiến độ sử dụng</p>
                    <div className="flex items-center gap-2">
                      <div className="w-[100px] h-[9px] bg-[#EEF2F6] rounded-[6px] overflow-hidden">
                        <div
                          className="h-full bg-[#064343] rounded-[6px] transition-all"
                          style={{ width: `${progressPercent}%` }}
                        />
                      </div>
                      <span className="text-[12px] font-medium text-[#202939]">
                        {progressLabel}
                      </span>
                    </div>
                  </div>

                  <div>
                    <p className="text-[14px] font-medium text-[#697586] mb-1">PT phụ trách</p>
                    <p className="text-[15px] font-medium text-[#202939]">
                      {pkg.trainerName ? (
                        <span className="inline-flex items-center gap-1.5 text-[#064343] font-semibold">
                          <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
                          <span>{pkg.trainerName}</span>
                        </span>
                      ) : (
                        <span className="text-[#94A3B8]">Chưa phân công PT</span>
                      )}
                    </p>
                  </div>

                  <div>
                    <p className="text-[14px] font-medium text-[#697586] mb-1">Phân loại</p>
                    <p className="text-[15px] font-medium text-[#202939]">
                      {pkg.categoryName || 'Gói thông thường'}
                    </p>
                  </div>

                  {/* Hàng 4: Hợp đồng & Nhân viên phụ trách */}
                  <div>
                    <p className="text-[14px] font-medium text-[#697586] mb-1">Mã hợp đồng</p>
                    <p className="text-[15px] font-medium text-[#202939]">
                      {pkg.contractNumber || '—'}
                    </p>
                  </div>

                  <div>
                    <p className="text-[14px] font-medium text-[#697586] mb-1">Nhân viên bán</p>
                    <p className="text-[15px] font-medium text-[#202939]">
                      {pkg.salesEmployeeName || 'Hệ thống'}
                    </p>
                  </div>

                  <div>
                    <p className="text-[14px] font-medium text-[#697586] mb-1">Ngày tạo hợp đồng</p>
                    <p className="text-[15px] font-medium text-[#202939]">
                      {formatDate(pkg.createdDate)}
                    </p>
                  </div>

                  {/* Hàng 5: Ưu đãi nếu có */}
                  {(Boolean(pkg.discountAmount) || Boolean(pkg.discountPercent) || Boolean(pkg.bonusMonths) || Boolean(pkg.bonusDays)) && (
                    <>
                      <div>
                        <p className="text-[14px] font-medium text-[#697586] mb-1">Chiết khấu / Giảm giá</p>
                        <p className="text-[15px] font-semibold text-emerald-700">
                          {pkg.discountAmount ? formatVND(pkg.discountAmount) : ''}
                          {pkg.discountPercent ? ` (${pkg.discountPercent}%)` : ''}
                        </p>
                      </div>
                      <div>
                        <p className="text-[14px] font-medium text-[#697586] mb-1">Thời hạn tặng thêm</p>
                        <p className="text-[15px] font-medium text-[#202939]">
                          {[
                            pkg.bonusMonths ? `${pkg.bonusMonths} tháng` : null,
                            pkg.bonusDays ? `${pkg.bonusDays} ngày` : null,
                          ].filter(Boolean).join(' + ') || '—'}
                        </p>
                      </div>
                      <div />
                    </>
                  )}

                  {/* Nếu có mã phiếu gần nhất */}
                  {pkg.lastTicketCode && (
                    <div>
                      <p className="text-[14px] font-medium text-[#697586] mb-1">Mã phiếu gần nhất</p>
                      <p className="text-[15px] font-mono font-semibold text-[#064343]">
                        {pkg.lastTicketCode}
                      </p>
                    </div>
                  )}

                  {/* Hàng: Nếu đang bảo lưu */}
                  {pkg.status === 'SUSPENDED' && (
                    <>
                      <div>
                        <p className="text-[14px] font-medium text-[#697586] mb-1">Bảo lưu từ ngày</p>
                        <p className="text-[15px] font-medium text-[#202939]">
                          {pkg.freezeStartDate ? formatDate(pkg.freezeStartDate) : '—'}
                        </p>
                      </div>
                      <div>
                        <p className="text-[14px] font-medium text-[#697586] mb-1">Bảo lưu đến</p>
                        <p className="text-[15px] font-semibold text-[#6366F1]">
                          {pkg.frozenUntil ? formatDate(pkg.frozenUntil) : '—'}
                        </p>
                      </div>
                      <div>
                        <p className="text-[14px] font-medium text-[#697586] mb-1">Phí bảo lưu</p>
                        <p className="text-[15px] font-semibold text-[#064343]">
                          {pkg.freezeFee ? formatVND(pkg.freezeFee) : 'Miễn phí'}
                        </p>
                      </div>
                      <div className="md:col-span-3">
                        <p className="text-[14px] font-medium text-[#697586] mb-1">Lý do bảo lưu</p>
                        <p className="text-[15px] font-medium text-[#202939]">
                          {pkg.freezeReason || 'Không có lý do'}
                        </p>
                      </div>
                    </>
                  )}

                  {/* Hàng: Nếu đã chuyển nhượng */}
                  {pkg.status === 'TRANSFERRED_OUT' && (
                    <>
                      <div>
                        <p className="text-[14px] font-medium text-[#697586] mb-1">Chuyển nhượng cho</p>
                        <p className="text-[15px] font-semibold text-[#8B5CF6]">
                          {pkg.transferredToMemberName || '—'}{' '}
                          {pkg.transferredToMemberCode && `(${pkg.transferredToMemberCode})`}
                        </p>
                      </div>
                      <div>
                        <p className="text-[14px] font-medium text-[#697586] mb-1">Ngày chuyển</p>
                        <p className="text-[15px] font-medium text-[#202939]">
                          {pkg.transferredAt ? formatDate(pkg.transferredAt) : '—'}
                        </p>
                      </div>
                      <div>
                        <p className="text-[14px] font-medium text-[#697586] mb-1">Phí & người trả</p>
                        <p className="text-[15px] font-medium text-[#202939]">
                          {pkg.transferFee ? formatVND(pkg.transferFee) : 'Miễn phí'}{' '}
                          {pkg.feePayer ? `(${pkg.feePayer === 'RECIPIENT' ? 'Người nhận trả' : 'Người chuyển trả'})` : ''}
                        </p>
                      </div>
                    </>
                  )}
                </div>
              </div>

              {/* Lịch sử hóa đơn thu nhỏ trong tab Tóm tắt */}
              {invoices.length > 0 && (
                <div className="bg-white rounded-[12px] border border-[#EAEDF2] p-5 shadow-xs">
                  <h4 className="text-[14px] font-semibold text-[#202939] mb-3">
                    Hóa đơn thanh toán liên quan
                  </h4>
                  <div className="space-y-2">
                    {invoices.map((inv) => (
                      <div
                        key={inv.invoiceId}
                        className="p-3 rounded-[8px] bg-slate-50 border border-slate-200 flex items-center justify-between gap-3 text-[13px]"
                      >
                        <div>
                          <p className="font-semibold text-[#0F172A]">{inv.invoiceNumber}</p>
                          <p className="text-[11.5px] text-[#64748B] mt-0.5">
                            {formatPaymentMethodLabel(inv.paymentMethod)} • {formatDate(inv.issuedAt)}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="font-bold text-[#064343]">{formatVND(inv.amount)}</p>
                          <span
                            className={cn(
                              'text-[11px] font-medium px-2 py-0.5 rounded-[4px] mt-0.5 inline-block',
                              inv.status === 'PAID'
                                ? 'bg-emerald-100 text-emerald-700'
                                : inv.status === 'PENDING'
                                ? 'bg-amber-100 text-amber-700'
                                : 'bg-slate-100 text-slate-600'
                            )}
                          >
                            {inv.status === 'PAID' ? 'Đã thu' : inv.status === 'PENDING' ? 'Chờ thu' : 'Đã hủy'}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            /* TAB 2: LỊCH SỬ THANH TOÁN */
            <div className="bg-white rounded-[12px] border border-[#EAEDF2] p-5 shadow-xs">
              <h4 className="text-[15px] font-bold text-[#202939] mb-4">
                Danh sách hóa đơn phiếu thu
              </h4>
              {invoices.length === 0 ? (
                <div className="py-12 text-center text-[#64748B] text-[13px]">
                  Chưa có lịch sử thanh toán cho hợp đồng này.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-[13px] border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 text-[#64748B] font-medium">
                        <th className="py-2.5 px-3">Mã hóa đơn</th>
                        <th className="py-2.5 px-3">Nguồn thu</th>
                        <th className="py-2.5 px-3">Phương thức</th>
                        <th className="py-2.5 px-3">Số tiền</th>
                        <th className="py-2.5 px-3">Trạng thái</th>
                        <th className="py-2.5 px-3">Thời gian</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {invoices.map((inv) => (
                        <tr key={inv.invoiceId} className="hover:bg-slate-50/80 transition-colors">
                          <td className="py-3 px-3 font-semibold text-[#0F172A]">
                            {inv.invoiceNumber}
                          </td>
                          <td className="py-3 px-3 text-[#334155]">
                            {inv.referenceType === 'PACKAGE'
                              ? 'Gói tập'
                              : inv.referenceType === 'PT_SESSION'
                              ? 'Buổi PT'
                              : 'Khác'}
                          </td>
                          <td className="py-3 px-3 text-[#334155]">
                            {formatPaymentMethodLabel(inv.paymentMethod)}
                          </td>
                          <td className="py-3 px-3 font-bold text-[#064343]">
                            {formatVND(inv.amount)}
                          </td>
                          <td className="py-3 px-3">
                            <span
                              className={cn(
                                'text-[11.5px] font-medium px-2 py-0.5 rounded-[4px] inline-block',
                                inv.status === 'PAID'
                                  ? 'bg-emerald-100 text-emerald-700'
                                  : inv.status === 'PENDING'
                                  ? 'bg-amber-100 text-amber-700'
                                  : 'bg-rose-100 text-rose-700'
                              )}
                            >
                              {inv.status === 'PAID' ? 'Đã thu' : inv.status === 'PENDING' ? 'Chờ thu' : 'Đã hủy'}
                            </span>
                          </td>
                          <td className="py-3 px-3 text-[#64748B]">
                            {formatDate(inv.paidAt || inv.issuedAt)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Panel Footer: Quick Actions */}
        <div className="h-[68px] px-6 bg-white border-t border-[#E2E8F0] flex items-center justify-end gap-3 shrink-0">
          {pkg && onNavigateAction && (
            <>
              {pkg.status === 'ACTIVE' && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      onNavigateAction('renew', pkg);
                      onClose();
                    }}
                    className="h-[40px] px-4 rounded-[10px] bg-white border border-[#CDD5DF] hover:bg-slate-50 text-[13px] font-medium text-[#202939] transition-colors cursor-pointer flex items-center gap-1.5"
                  >
                    <RefreshCw className="w-3.5 h-3.5 text-[#064343]" />
                    <span>Gia hạn</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      onNavigateAction('freeze', pkg);
                      onClose();
                    }}
                    className="h-[40px] px-4 rounded-[10px] bg-white border border-[#CDD5DF] hover:bg-slate-50 text-[13px] font-medium text-[#202939] transition-colors cursor-pointer flex items-center gap-1.5"
                  >
                    <PauseCircle className="w-3.5 h-3.5 text-indigo-600" />
                    <span>Bảo lưu</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      onNavigateAction('transfer', pkg);
                      onClose();
                    }}
                    className="h-[40px] px-4 rounded-[10px] bg-white border border-[#CDD5DF] hover:bg-slate-50 text-[13px] font-medium text-[#202939] transition-colors cursor-pointer flex items-center gap-1.5"
                  >
                    <Send className="w-3.5 h-3.5 text-purple-600" />
                    <span>Sang nhượng</span>
                  </button>
                </>
              )}

              {pkg.status === 'SUSPENDED' && (
                <button
                  type="button"
                  onClick={() => {
                    onNavigateAction('reinstate', pkg);
                    onClose();
                  }}
                  className="h-[40px] px-4 rounded-[10px] bg-[#064343] hover:bg-[#053737] text-white text-[13px] font-medium transition-colors cursor-pointer flex items-center gap-1.5"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Mở lại gói</span>
                </button>
              )}
            </>
          )}

          <button
            type="button"
            onClick={onClose}
            className="h-[40px] px-5 min-w-[80px] bg-white border border-[#CDD5DF] hover:bg-slate-50 rounded-[10px] text-[13.5px] font-medium text-[#202939] transition-colors cursor-pointer flex items-center justify-center"
          >
            Đóng
          </button>
        </div>
      </div>
    </div>
  );
}

export default MemberPackageDetailSlidePanel;
