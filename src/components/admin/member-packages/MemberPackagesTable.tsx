'use client';

import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Calendar,
  CheckCircle2,
  Clock,
  Eye,
  FileText,
  Loader2,
  PauseCircle,
  RefreshCw,
  Search,
  Send,
  User,
} from 'lucide-react';
import { adminMemberPackageService } from '@/lib/api/modules/adminMemberPackageService';
import { formatDate, formatVND } from '@/lib/utils/formatters';
import type {
  AdminMemberPackageListResponse,
  AdminMemberPackageQueryParams,
  AdminMemberPackageSummaryDto,
} from '@/types/memberPackage';
import type { MemberPackageStatus } from '@/types/package';
import { MEMBER_PACKAGE_STATUS_LABELS } from '@/types/member';
import { getPackageStatusBadgeConfig } from './MemberPackageDetailSlidePanel';
import { cn } from '@/lib/utils';
import { KpiPagination } from '@/components/admin/kpi/KpiPagination';

interface MemberPackagesTableProps {
  initialStatus?: MemberPackageStatus | 'ALL';
  initialExpiringInDays?: number;
  fixedStatus?: boolean;
  onSelectPackage: (pkg: AdminMemberPackageSummaryDto) => void;
  onQuickAction?: (action: 'renew' | 'freeze' | 'reinstate' | 'transfer', pkg: AdminMemberPackageSummaryDto) => void;
  quickActionType?: 'renew' | 'reinstate';
}

const STATUS_FILTER_OPTIONS: { value: MemberPackageStatus | 'ALL'; label: string }[] = [
  { value: 'ALL', label: 'Tất cả trạng thái' },
  { value: 'ACTIVE', label: 'Đang hiệu lực' },
  { value: 'PENDING_PAYMENT', label: 'Chờ thanh toán' },
  { value: 'SUSPENDED', label: 'Đang bảo lưu' },
  { value: 'EXPIRED', label: 'Đã hết hạn' },
  { value: 'TRANSFERRED_OUT', label: 'Đã chuyển nhượng' },
  { value: 'CANCELLED', label: 'Đã hủy' },
];

export function MemberPackagesTable({
  initialStatus = 'ALL',
  initialExpiringInDays,
  fixedStatus = false,
  onSelectPackage,
  onQuickAction,
  quickActionType,
}: MemberPackagesTableProps) {
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<MemberPackageStatus | 'ALL'>(initialStatus);
  const [expiringInDays, setExpiringInDays] = useState<number | undefined>(initialExpiringInDays);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const queryParams: AdminMemberPackageQueryParams = {
    search: search.trim() || undefined,
    status: status !== 'ALL' ? status : undefined,
    expiringInDays: expiringInDays,
    page,
    pageSize,
  };

  const { data, isLoading, isFetching } = useQuery({
    queryKey: ['admin-member-packages', queryParams],
    queryFn: async () => {
      const res = await adminMemberPackageService.getMemberPackages(queryParams);
      return res.data;
    },
  });

  // Xử lý dữ liệu trả về từ backend (có thể là { items, totalCount } hoặc mảng thô)
  let items: AdminMemberPackageSummaryDto[] = [];
  let totalCount = 0;

  if (data) {
    if (Array.isArray(data)) {
      items = data;
      totalCount = data.length;
    } else {
      const paginated = data as AdminMemberPackageListResponse;
      items = paginated.items || [];
      totalCount = paginated.totalCount || items.length;
    }
  }

  const totalPages = Math.ceil(totalCount / pageSize) || 1;

  return (
    <div className="w-full space-y-4">
      {/* Thanh lọc & tìm kiếm */}
      <div className="w-full bg-white rounded-[12px] border border-[#EAEDF2] p-4 shadow-xs flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        {/* Input Tìm kiếm */}
        <div className="relative flex-1 max-w-full md:max-w-[380px]">
          <Search className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Tìm theo tên, mã HV, SĐT, tên gói..."
            className="w-full h-[40px] pl-10 pr-3.5 bg-slate-50 border border-slate-200 rounded-[8px] text-[13.5px] text-[#0F172A] placeholder:text-[#94A3B8] outline-none focus:bg-white focus:border-[#064343] focus:ring-1 focus:ring-[#064343] transition-colors"
          />
        </div>

        {/* Cụm Filter */}
        <div className="flex flex-wrap items-center gap-2.5">
          {!fixedStatus && (
            <select
              value={status}
              onChange={(e) => {
                setStatus(e.target.value as MemberPackageStatus | 'ALL');
                setPage(1);
              }}
              className="h-[40px] px-3 bg-white border border-slate-200 rounded-[8px] text-[13px] text-[#202939] font-medium outline-none cursor-pointer hover:border-slate-300 focus:border-[#064343]"
            >
              {STATUS_FILTER_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          )}

          {/* Quick toggle Sắp hết hạn (14 ngày) */}
          <button
            type="button"
            onClick={() => {
              setExpiringInDays((prev) => (prev ? undefined : 14));
              setPage(1);
            }}
            className={cn(
              'h-[40px] px-3.5 rounded-[8px] text-[12.5px] font-medium border transition-colors cursor-pointer inline-flex items-center gap-1.5',
              expiringInDays
                ? 'bg-amber-50 border-amber-300 text-amber-800 font-semibold'
                : 'bg-white border-slate-200 text-[#475569] hover:bg-slate-50'
            )}
          >
            <Clock className="w-3.5 h-3.5" />
            <span>Sắp hết hạn (14 ngày)</span>
          </button>
        </div>
      </div>

      {/* Bảng dữ liệu */}
      <div className="w-full bg-white rounded-[12px] border border-[#EAEDF2] shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-[13.5px]">
            <thead>
              <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#64748B] font-semibold text-[12.5px] uppercase tracking-wider">
                <th className="py-3 px-4">Hội viên</th>
                <th className="py-3 px-4">Gói tập</th>
                <th className="py-3 px-4">Thời hạn</th>
                <th className="py-3 px-4">Giá gói</th>
                <th className="py-3 px-4">Trạng thái</th>
                {status === 'SUSPENDED' && <th className="py-3 px-4">Bảo lưu đến</th>}
                {status === 'TRANSFERRED_OUT' && <th className="py-3 px-4">Người nhận</th>}
                <th className="py-3 px-4 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F5F9]">
              {isLoading ? (
                <tr>
                  <td colSpan={8} className="py-16 text-center text-[#64748B]">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <Loader2 className="w-6 h-6 animate-spin text-[#064343]" />
                      <span className="text-[13px]">Đang tải danh sách gói tập...</span>
                    </div>
                  </td>
                </tr>
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-16 text-center text-[#64748B]">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <FileText className="w-8 h-8 text-slate-300" />
                      <p className="text-[14px] font-medium text-[#202939]">
                        Không tìm thấy gói tập nào
                      </p>
                      <p className="text-[12px] text-[#64748B]">
                        Hãy thử điều chỉnh bộ lọc hoặc từ khóa tìm kiếm.
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                items.map((pkg) => {
                  const statusCfg = getPackageStatusBadgeConfig(pkg.status, pkg.daysRemaining);
                  return (
                    <tr
                      key={pkg.id}
                      onClick={() => onSelectPackage(pkg)}
                      className="hover:bg-slate-50/80 transition-colors cursor-pointer group"
                    >
                      {/* Hội viên */}
                      <td className="py-3.5 px-4">
                        <div className="flex flex-col">
                          <span className="font-semibold text-[#0F172A] group-hover:text-[#064343] transition-colors">
                            {pkg.memberName}
                          </span>
                          <span className="text-[12px] text-[#64748B]">
                            {pkg.memberCode} {pkg.memberPhone && `• ${pkg.memberPhone}`}
                          </span>
                        </div>
                      </td>

                      {/* Gói tập */}
                      <td className="py-3.5 px-4">
                        <div className="flex flex-col">
                          <span className="font-medium text-[#202939]">{pkg.packageName}</span>
                          <div className="flex items-center gap-1.5 flex-wrap mt-0.5">
                            <span className="text-[11.5px] text-[#64748B]">
                              {pkg.categoryName || pkg.packageCode}
                            </span>
                            {pkg.contractNumber && (
                              <span className="text-[11px] font-mono font-medium text-slate-600 bg-slate-100 px-1 rounded">
                                {pkg.contractNumber}
                              </span>
                            )}
                            {pkg.lastTicketCode && (
                              <span className="text-[11px] font-mono font-medium text-teal-800 bg-teal-50 border border-teal-200/60 px-1 rounded">
                                {pkg.lastTicketCode}
                              </span>
                            )}
                            {pkg.trainerName && (
                              <span className="px-1.5 py-0.2 rounded bg-emerald-50 text-emerald-800 border border-emerald-200/60 font-semibold text-[10.5px]">
                                PT: {pkg.trainerName}
                              </span>
                            )}
                          </div>
                        </div>
                      </td>

                      {/* Thời hạn */}
                      <td className="py-3.5 px-4">
                        <div className="flex flex-col">
                          <span className="text-[13px] text-[#202939]">
                            {formatDate(pkg.startDate)} → {formatDate(pkg.endDate)}
                          </span>
                          {pkg.status === 'ACTIVE' && pkg.daysRemaining !== null && (
                            <span
                              className={cn(
                                'text-[11.5px] font-medium mt-0.5',
                                pkg.daysRemaining <= 7 ? 'text-amber-600 font-bold' : 'text-slate-500'
                              )}
                            >
                              Còn {pkg.daysRemaining} ngày
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Giá gói */}
                      <td className="py-3.5 px-4 font-semibold text-[#064343]">
                        {formatVND(pkg.price)}
                      </td>

                      {/* Trạng thái */}
                      <td className="py-3.5 px-4">
                        <span
                          className={cn(
                            'h-[22px] px-2.5 rounded-[5px] text-[12px] font-medium leading-none inline-flex items-center justify-center',
                            statusCfg.bg,
                            statusCfg.textColor
                          )}
                        >
                          {statusCfg.label}
                        </span>
                      </td>

                      {/* Cột bảo lưu đến */}
                      {status === 'SUSPENDED' && (
                        <td className="py-3.5 px-4 text-[#6366F1] font-semibold text-[13px]">
                          {pkg.frozenUntil ? formatDate(pkg.frozenUntil) : '—'}
                        </td>
                      )}

                      {/* Cột người nhận */}
                      {status === 'TRANSFERRED_OUT' && (
                        <td className="py-3.5 px-4 text-[13px] text-[#202939]">
                          {pkg.transferredToMemberName ? (
                            <div>
                              <p className="font-semibold">{pkg.transferredToMemberName}</p>
                              <p className="text-[11.5px] text-slate-500">
                                {pkg.transferredToMemberCode}
                              </p>
                            </div>
                          ) : (
                            '—'
                          )}
                        </td>
                      )}

                      {/* Nút hành động */}
                      <td className="py-3.5 px-4 text-right" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center justify-end gap-1.5">
                          {quickActionType === 'renew' && onQuickAction && pkg.status === 'ACTIVE' && (
                            <button
                              type="button"
                              onClick={() => onQuickAction('renew', pkg)}
                              className="px-2.5 py-1.5 bg-[#064343] hover:bg-[#053737] text-white text-[12px] font-medium rounded-[6px] transition-colors flex items-center gap-1 cursor-pointer"
                              title="Gia hạn gói này"
                            >
                              <RefreshCw className="w-3 h-3" />
                              <span>Gia hạn ngay</span>
                            </button>
                          )}

                          {quickActionType === 'reinstate' && onQuickAction && pkg.status === 'SUSPENDED' && (
                            <button
                              type="button"
                              onClick={() => onQuickAction('reinstate', pkg)}
                              className="px-2.5 py-1.5 bg-[#064343] hover:bg-[#053737] text-white text-[12px] font-medium rounded-[6px] transition-colors flex items-center gap-1 cursor-pointer"
                              title="Mở lại gói"
                            >
                              <CheckCircle2 className="w-3 h-3" />
                              <span>Mở lại gói</span>
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => onSelectPackage(pkg)}
                            className="p-1.5 text-slate-500 hover:text-[#064343] hover:bg-slate-100 rounded-[6px] transition-colors cursor-pointer"
                            title="Xem chi tiết"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Phân trang */}
        {totalCount > 0 && (
          <div className="p-4 border-t border-[#F1F5F9]">
            <KpiPagination
              pageIndex={page}
              pageSize={pageSize}
              totalCount={totalCount}
              totalPages={totalPages}
              hasPreviousPage={page > 1}
              hasNextPage={page < totalPages}
              onPageChange={(p) => setPage(p)}
              onPageSizeChange={(sz) => {
                setPageSize(sz);
                setPage(1);
              }}
              unitLabel="gói tập"
            />
          </div>
        )}
      </div>
    </div>
  );
}

export default MemberPackagesTable;
