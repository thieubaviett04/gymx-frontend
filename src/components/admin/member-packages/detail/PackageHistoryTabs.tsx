'use client';

import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from '@/i18n/routing';
import { useRoleBasePath } from '@/lib/hooks';
import { Loader2 } from 'lucide-react';
import { DataTable, InfoItem, type ColumnDef } from '@/components/ui';
import { adminMemberPackageService } from '@/lib/api/modules/adminMemberPackageService';
import { formatDate, formatDateTime, formatVND } from '@/lib/utils/formatters';
import { formatPaymentMethodLabel } from '@/lib/payments';
import type {
  AdminMemberPackageDetailDto,
  AdminMemberPackageInvoiceDto,
  AdminMemberPackageSummaryDto,
  MemberPackageFreezeHistoryItemDto,
  MemberPackageRenewalHistoryItemDto,
  TransferTicketSummaryDto,
} from '@/types/memberPackage';
import { TabEmptyState } from './packageDetailHelpers';

interface PackageHistoryTabsProps {
  activeTab: 'payment' | 'renewal' | 'freeze' | 'transfer';
  packageId: string;
  isOpen: boolean;
  detailData: AdminMemberPackageDetailDto;
  pkg: AdminMemberPackageSummaryDto;
  onClose: () => void;
}

const REFERENCE_TYPE_LABELS: Record<string, string> = {
  PACKAGE: 'Đăng ký gói tập',
  PT_SESSION: 'Gói PT',
  PACKAGE_RENEWAL: 'Gia hạn gói tập',
  PACKAGE_FREEZE: 'Phí bảo lưu',
  PACKAGE_TRANSFER: 'Phí sang nhượng',
  PACKAGE_CANCELLATION: 'Phí hủy hợp đồng',
};

export function PackageHistoryTabs({
  activeTab,
  packageId,
  isOpen,
  detailData,
  pkg,
  onClose,
}: PackageHistoryTabsProps) {
  const { basePath, isAdmin } = useRoleBasePath();
  const invoices = detailData.invoices || [];
  const freezeHistory = detailData.freezeHistory || [];
  const renewalHistory = detailData.renewalHistory || [];
  const paymentSummary = detailData.paymentSummary;

  const { data: transferHistory = [], isLoading: isLoadingTransfers } = useQuery<TransferTicketSummaryDto[]>({
    queryKey: ['member-package-transfer-history', packageId],
    queryFn: async () => {
      const res = await adminMemberPackageService.getTransferTickets({
        memberPackageId: packageId,
        page: 1,
        pageSize: 50,
      });
      const payload = res as unknown as { data?: { items?: TransferTicketSummaryDto[] }; items?: TransferTicketSummaryDto[] };
      return payload?.data?.items ?? payload?.items ?? [];
    },
    enabled: Boolean(packageId && isOpen && activeTab === 'transfer'),
  });

  const invoiceColumns: ColumnDef<AdminMemberPackageInvoiceDto>[] = [
    {
      key: 'invoiceNumber',
      header: 'Mã hóa đơn',
      width: 'w-[19%]',
      pr: 'pr-2',
      className: 'whitespace-nowrap',
      render: (inv) =>
        isAdmin ? (
          <Link
            href={`/admin/finance?tab=receipts&search=${encodeURIComponent(inv.invoiceNumber)}&status=ALL&open=1`}
            onClick={onClose}
            className="text-[12.5px] min-[1680px]:text-[13px] font-normal text-[#064343] hover:underline whitespace-nowrap"
          >
            {inv.invoiceNumber}
          </Link>
        ) : (
          <span className="text-[12.5px] min-[1680px]:text-[13px] font-normal text-[#064343] whitespace-nowrap">
            {inv.invoiceNumber}
          </span>
        ),
    },
    {
      key: 'referenceType',
      header: 'Nguồn thu',
      width: 'w-[22%]',
      pr: 'pr-2',
      render: (inv) => (
        <span className="text-[12.5px] min-[1680px]:text-[13px] font-normal text-[#202939] truncate block" title={inv.referenceType || 'Gói tập'}>
          {(inv.referenceType && REFERENCE_TYPE_LABELS[inv.referenceType]) || inv.referenceType || 'Gói tập'}
        </span>
      ),
    },
    {
      key: 'amount',
      header: 'Số tiền',
      width: 'w-[16%]',
      pr: 'pr-2',
      className: 'whitespace-nowrap',
      render: (inv) => (
        <span className="font-normal text-[12.5px] min-[1680px]:text-[13px] text-[#064343]">
          {formatVND(inv.amount)}
        </span>
      ),
    },
    {
      key: 'paymentMethod',
      header: 'Phương thức',
      width: 'w-[21%]',
      pr: 'pr-4',
      className: 'whitespace-nowrap',
      render: (inv) => (
        <span className="text-[12.5px] min-[1680px]:text-[13px] font-normal text-[#202939]">
          {formatPaymentMethodLabel(inv.paymentMethod)}
        </span>
      ),
    },
    {
      key: 'paidAt',
      header: 'Thời gian',
      width: 'w-[22%]',
      className: 'whitespace-nowrap',
      render: (inv) => (
        <span className="text-[12.5px] min-[1680px]:text-[13px] text-[#64748B]">
          {inv.paidAt ? formatDateTime(inv.paidAt) : formatDateTime(inv.issuedAt)}
        </span>
      ),
    },
  ];

  const renewalColumns: ColumnDef<MemberPackageRenewalHistoryItemDto>[] = [
    {
      key: 'ticketCode',
      header: 'Mã phiếu',
      width: 'w-[25%]',
      pr: 'pr-3',
      className: 'whitespace-nowrap',
      render: (r) => (
        <Link
          href={`${basePath}/renewals?tab=list&ticketId=${r.id}`}
          onClick={onClose}
          className="font-normal text-[12.5px] min-[1680px]:text-[13px] text-[#064343] hover:underline whitespace-nowrap"
        >
          {r.ticketCode || `#${r.renewalNumber}`}
        </Link>
      ),
    },
    {
      key: 'previousEndDate',
      header: 'Hạn cũ',
      width: 'w-[14%]',
      pr: 'pr-3',
      className: 'whitespace-nowrap',
      render: (r) => (
        <span className="font-normal text-[12.5px] min-[1680px]:text-[13px] text-[#64748B] whitespace-nowrap">
          {formatDate(r.previousEndDate)}
        </span>
      ),
    },
    {
      key: 'newEndDate',
      header: 'Hạn mới',
      width: 'w-[14%]',
      pr: 'pr-3',
      className: 'whitespace-nowrap',
      render: (r) => (
        <span className="font-normal text-[12.5px] min-[1680px]:text-[13px] text-[#011010] whitespace-nowrap">
          {formatDate(r.newEndDate)}
        </span>
      ),
    },
    {
      key: 'addedDuration',
      header: 'Gia hạn thêm',
      width: 'w-[17%]',
      pr: 'pr-3',
      className: 'whitespace-nowrap',
      render: (r) => (
        <span className="font-normal text-[12.5px] min-[1680px]:text-[13px] text-[#011010] whitespace-nowrap">
          {r.addedMonths > 0
            ? `${r.addedMonths} tháng${r.addedDays > 0 ? ` ${r.addedDays} ngày` : ''}`
            : r.addedSessions > 0
              ? `${r.addedSessions} buổi`
              : r.addedDays > 0
                ? `${r.addedDays} ngày`
                : '—'}
        </span>
      ),
    },
    {
      key: 'renewalFee',
      header: 'Phí gia hạn',
      width: 'w-[15%]',
      pr: 'pr-3',
      className: 'whitespace-nowrap',
      render: (r) => (
        <span className="font-normal text-[12.5px] min-[1680px]:text-[13px] text-[#011010] whitespace-nowrap">
          {formatVND(r.renewalFee)}
        </span>
      ),
    },
    {
      key: 'createdAt',
      header: 'Ngày gia hạn',
      width: 'w-[15%]',
      className: 'whitespace-nowrap',
      render: (r) => (
        <span className="font-normal text-[12.5px] min-[1680px]:text-[13px] text-[#64748B] whitespace-nowrap">
          {formatDate(r.createdAt)}
        </span>
      ),
    },
  ];

  const freezeColumns: ColumnDef<MemberPackageFreezeHistoryItemDto>[] = [
    {
      key: 'ticketCode',
      header: 'Mã phiếu',
      width: 'w-[24%]',
      pr: 'pr-3',
      className: 'whitespace-nowrap',
      render: (f) => (
        <Link
          href={`${basePath}/freezes?tab=list&ticketId=${f.id}`}
          onClick={onClose}
          className="font-normal text-[12.5px] min-[1680px]:text-[13px] text-[#064343] hover:underline whitespace-nowrap"
        >
          {f.ticketCode || `#${f.freezeNumber}`}
        </Link>
      ),
    },
    {
      key: 'freezeStartDate',
      header: 'Từ ngày',
      width: 'w-[14%]',
      pr: 'pr-3',
      className: 'whitespace-nowrap',
      render: (f) => (
        <span className="text-[12.5px] min-[1680px]:text-[13px] text-[#011010] whitespace-nowrap">
          {formatDate(f.freezeStartDate)}
        </span>
      ),
    },
    {
      key: 'resumeDate',
      header: 'Tập lại dự kiến',
      width: 'w-[16%]',
      pr: 'pr-3',
      className: 'whitespace-nowrap',
      render: (f) => (
        <span className="text-[12.5px] min-[1680px]:text-[13px] text-[#011010] whitespace-nowrap">
          {formatDate(f.resumeDate)}
        </span>
      ),
    },
    {
      key: 'actualResumeDate',
      header: 'Mở lại thực tế',
      width: 'w-[16%]',
      pr: 'pr-3',
      className: 'whitespace-nowrap',
      render: (f) => (
        <span className="text-[12.5px] min-[1680px]:text-[13px] text-[#64748B] whitespace-nowrap">
          {f.actualResumeDate ? formatDate(f.actualResumeDate) : '—'}
        </span>
      ),
    },
    {
      key: 'freezeDays',
      header: 'Số ngày',
      width: 'w-[13%]',
      pr: 'pr-3',
      align: 'center',
      className: 'whitespace-nowrap',
      render: (f) => (
        <span className="font-normal text-[12.5px] min-[1680px]:text-[13px] text-[#011010] whitespace-nowrap">
          {f.freezeDays} ngày
        </span>
      ),
    },
    {
      key: 'freezeFee',
      header: 'Phí bảo lưu',
      width: 'w-[17%]',
      className: 'whitespace-nowrap',
      render: (f) => (
        <span className="text-[12.5px] min-[1680px]:text-[13px] text-[#011010] whitespace-nowrap">
          {f.freezeFee > 0 ? formatVND(f.freezeFee) : 'Miễn phí'}
        </span>
      ),
    },
  ];

  const transferColumns: ColumnDef<TransferTicketSummaryDto>[] = [
    {
      key: 'ticketCode',
      header: 'Mã phiếu',
      width: 'w-[24%]',
      pr: 'pr-3',
      className: 'whitespace-nowrap',
      render: (t) => (
        <Link
          href={`${basePath}/transfers?tab=list&ticketId=${t.id}`}
          onClick={onClose}
          className="font-normal text-[12.5px] min-[1680px]:text-[13px] text-[#064343] hover:underline whitespace-nowrap"
        >
          {t.ticketCode}
        </Link>
      ),
    },
    {
      key: 'transferDate',
      header: 'Ngày chuyển',
      width: 'w-[14%]',
      pr: 'pr-3',
      className: 'whitespace-nowrap',
      render: (t) => (
        <span className="text-[12.5px] min-[1680px]:text-[13px] text-[#011010] whitespace-nowrap">
          {formatDate(t.transferDate)}
        </span>
      ),
    },
    {
      key: 'sourceMemberName',
      header: 'Người chuyển',
      width: 'w-[18%]',
      pr: 'pr-3',
      truncate: true,
      render: (t) => (
        <span className="text-[12.5px] min-[1680px]:text-[13px] text-[#011010] truncate block" title={t.sourceMemberName}>
          {t.sourceMemberName}
        </span>
      ),
    },
    {
      key: 'targetMemberName',
      header: 'Người nhận',
      width: 'w-[18%]',
      pr: 'pr-3',
      truncate: true,
      render: (t) => (
        <span className="text-[12.5px] min-[1680px]:text-[13px] text-[#011010] truncate block" title={t.targetMemberName}>
          {t.targetMemberName}
        </span>
      ),
    },
    {
      key: 'remainingDays',
      header: 'Thời gian',
      width: 'w-[12%]',
      pr: 'pr-3',
      className: 'whitespace-nowrap',
      render: (t) => (
        <span className="text-[12.5px] min-[1680px]:text-[13px] text-[#011010] whitespace-nowrap">
          {t.remainingDays} ngày
        </span>
      ),
    },
    {
      key: 'totalAmount',
      header: 'Phí chuyển',
      width: 'w-[14%]',
      className: 'whitespace-nowrap',
      render: (t) => (
        <span className="text-[12.5px] min-[1680px]:text-[13px] text-[#011010] whitespace-nowrap">
          {t.totalAmount > 0 ? formatVND(t.totalAmount) : 'Miễn phí'}
        </span>
      ),
    },
  ];

  if (activeTab === 'payment') {
    const paidInvoices = invoices.filter((inv) => inv.status === 'PAID');
    return (
      <div className="space-y-5 min-[1680px]:space-y-6">
        {pkg.status === 'PENDING_PAYMENT' && (
          <div className="bg-white rounded-xl">
            <div className="border-b border-[#F1F5F9] pb-2 mb-3.5 min-[1680px]:mb-4">
              <h4 className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#011010] tracking-[-0.0074em] uppercase">
                THÔNG TIN HÓA ĐƠN CHỜ THANH TOÁN
              </h4>
            </div>
            <div className="px-2 sm:px-3 min-[1680px]:px-5 grid grid-cols-1 sm:grid-cols-3 gap-x-4 min-[1680px]:gap-x-8 gap-y-4 min-[1680px]:gap-y-8">
              <InfoItem
                label="Mã hóa đơn"
                value={invoices.find((i) => i.status !== 'PAID')?.invoiceNumber || invoices[0]?.invoiceNumber || pkg.contractNumber}
                isHighlight
              />
              <InfoItem
                label="Ngày tạo hóa đơn"
                value={invoices[0]?.issuedAt ? formatDateTime(invoices[0].issuedAt) : (pkg.createdDate ? formatDateTime(pkg.createdDate) : '—')}
              />
              <InfoItem
                label="Số tiền cần thanh toán"
                value={formatVND(paymentSummary?.remainingDebt || pkg.price || 0)}
                isHighlight
              />
            </div>
          </div>
        )}

        <div className="space-y-3">
          <div className="border-b border-[#F1F5F9] pb-2">
            <h4 className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#011010] tracking-[-0.0074em] uppercase">
              LỊCH SỬ BIÊN LAI THANH TOÁN
            </h4>
          </div>

          <DataTable<AdminMemberPackageInvoiceDto>
            columns={invoiceColumns}
            data={paidInvoices}
            keyExtractor={(inv, idx) => inv.id || inv.invoiceId || inv.invoiceNumber || String(idx)}
            rowHeightClass="h-[37px] min-[1680px]:h-[43px]"
            tableClassName="w-full min-w-[540px] sm:min-w-full"
            emptyState={
              <TabEmptyState
                illustration="finance"
                title="Chưa có lịch sử biên lai hóa đơn"
                subtitle="Chưa có biên lai thanh toán thành công nào cho hợp đồng này."
              />
            }
          />
        </div>
      </div>
    );
  }

  if (activeTab === 'renewal') {
    return (
      <div className="space-y-3.5 min-[1680px]:space-y-4">
        <div className="border-b border-[#F1F5F9] pb-2">
          <h4 className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#011010] tracking-[-0.0074em] uppercase">
            LỊCH SỬ GIA HẠN HỢP ĐỒNG
          </h4>
        </div>

        <DataTable<MemberPackageRenewalHistoryItemDto>
          columns={renewalColumns}
          data={renewalHistory}
          keyExtractor={(r) => r.id}
          rowHeightClass="h-[37px] min-[1680px]:h-[43px]"
          tableClassName="w-full min-w-[540px] sm:min-w-full"
          emptyState={
            <TabEmptyState
              illustration="calendar"
              title="Chưa có lịch sử gia hạn"
              subtitle="Hợp đồng này chưa có lần gia hạn thời hạn hoặc số buổi nào."
            />
          }
        />
      </div>
    );
  }

  if (activeTab === 'freeze') {
    return (
      <div className="space-y-3.5 min-[1680px]:space-y-4">
        <div className="border-b border-[#F1F5F9] pb-2">
          <h4 className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#011010] tracking-[-0.0074em] uppercase">
            DANH SÁCH CÁC LẦN BẢO LƯU
          </h4>
        </div>

        {freezeHistory.length === 0 && (pkg.freezeStartDate || pkg.frozenUntil) ? (
          <div className="px-2 sm:px-3 min-[1680px]:px-5 grid grid-cols-1 sm:grid-cols-3 gap-x-4 min-[1680px]:gap-x-8 gap-y-4 min-[1680px]:gap-y-8">
            <InfoItem
              label="Từ ngày"
              value={pkg.freezeStartDate ? formatDate(pkg.freezeStartDate) : '—'}
            />
            <InfoItem
              label="Tập lại dự kiến"
              value={pkg.frozenUntil ? formatDate(pkg.frozenUntil) : '—'}
              isHighlight
            />
          </div>
        ) : (
          <DataTable<MemberPackageFreezeHistoryItemDto>
            columns={freezeColumns}
            data={freezeHistory}
            keyExtractor={(f) => f.id}
            rowHeightClass="h-[37px] min-[1680px]:h-[43px]"
            tableClassName="w-full min-w-[540px] sm:min-w-full"
            emptyState={
              <TabEmptyState
                illustration="calendar"
                title="Chưa có lịch sử bảo lưu"
                subtitle="Hợp đồng này chưa có yêu cầu tạm dừng bảo lưu nào."
              />
            }
          />
        )}
      </div>
    );
  }

  return (
    <div className="space-y-3.5 min-[1680px]:space-y-4">
      <div className="border-b border-[#F1F5F9] pb-2">
        <h4 className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#011010] tracking-[-0.0074em] uppercase">
          LỊCH SỬ SANG NHƯỢNG
        </h4>
      </div>

      {isLoadingTransfers ? (
        <div className="py-10 flex items-center justify-center gap-2 text-[#64748B] text-[12.5px] min-[1680px]:text-[13px]">
          <Loader2 className="w-4 h-4 animate-spin text-[#064343]" />
          <span>Đang tải lịch sử sang nhượng...</span>
        </div>
      ) : transferHistory.length === 0 && pkg.transferredToMemberId ? (
        <div className="px-2 sm:px-3 min-[1680px]:px-5 grid grid-cols-1 sm:grid-cols-3 gap-x-4 min-[1680px]:gap-x-8 gap-y-4 min-[1680px]:gap-y-8">
          <InfoItem
            label="Sang nhượng cho"
            value={`${pkg.transferredToMemberName || 'Hội viên'}${pkg.transferredToMemberCode ? ` (${pkg.transferredToMemberCode})` : ''}`}
            isHighlight
          />
          <InfoItem
            label="Thời gian sang nhượng"
            value={pkg.transferredAt ? formatDateTime(pkg.transferredAt) : '—'}
          />
          <InfoItem
            label="Phí sang nhượng"
            value={pkg.transferFee ? formatVND(pkg.transferFee) : 'Miễn phí'}
          />
        </div>
      ) : (
        <DataTable<TransferTicketSummaryDto>
          columns={transferColumns}
          data={transferHistory}
          keyExtractor={(t) => t.id}
          rowHeightClass="h-[37px] min-[1680px]:h-[43px]"
          tableClassName="w-full min-w-[540px] sm:min-w-full"
          emptyState={
            <TabEmptyState
              illustration="clipboard"
              title="Chưa có lịch sử sang nhượng"
              subtitle="Hợp đồng này chưa có giao dịch sang nhượng nào."
            />
          }
        />
      )}
    </div>
  );
}
