'use client';

import React, { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Search,
  X,
  RefreshCw,
  CheckCircle2,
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
import {
  Badge,
  DataTable,
  type ColumnDef,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  StatusDot,
  EyeViewIcon,
  TrashBinIcon,
} from '@/components/ui';
import { ViolationPagination } from '@/components/admin/violations/ViolationPagination';
import { TicketEmptyState } from './shared/TicketEmptyState';

interface MemberPackagesTableProps {
  title?: string;
  subtitle?: string;
  initialStatus?: MemberPackageStatus | 'ALL';
  initialExpiringInDays?: number;
  initialSearch?: string;
  lockedSearch?: string;
  embedded?: boolean;
  fixedStatus?: boolean;
  onSelectPackage: (pkg: AdminMemberPackageSummaryDto) => void;
  onQuickAction?: (action: 'renew' | 'freeze' | 'reinstate' | 'transfer', pkg: AdminMemberPackageSummaryDto) => void;
  quickActionType?: 'renew' | 'reinstate';
}

const STATUS_FILTER_OPTIONS: { value: MemberPackageStatus | 'ALL'; label: string }[] = [
  { value: 'ALL', label: 'Tất cả trạng thái' },
  { value: 'ACTIVE', label: 'Đang hiệu lực' },
  { value: 'PENDING_SIGNATURE', label: 'Chờ ký' },
  { value: 'PENDING_PAYMENT', label: 'Chờ thanh toán' },
  { value: 'PENDING', label: 'Chưa kích hoạt' },
  { value: 'SUSPENDED', label: 'Đang bảo lưu' },
  { value: 'EXPIRED', label: 'Đã hết hạn' },
  { value: 'TRANSFERRED_OUT', label: 'Đã sang nhượng' },
  { value: 'CANCELLED', label: 'Đã hủy' },
  { value: 'LOCKED', label: 'Đã khóa' },
];

export function MemberPackagesTable({
  title = 'Danh sách hợp đồng',
  subtitle = 'Danh sách các hợp đồng và gói tập của hội viên trong hệ thống',
  initialStatus = 'ALL',
  initialExpiringInDays,
  initialSearch = '',
  lockedSearch,
  embedded = false,
  fixedStatus = false,
  onSelectPackage,
  onQuickAction,
  quickActionType,
}: MemberPackagesTableProps) {
  const [search, setSearch] = useState(lockedSearch || initialSearch);
  const [localSearch, setLocalSearch] = useState(lockedSearch || initialSearch);
  const [status, setStatus] = useState<MemberPackageStatus | 'ALL'>(initialStatus);
  const [expiringInDays, setExpiringInDays] = useState<number | undefined>(initialExpiringInDays);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(localSearch);
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [localSearch]);

  const queryParams: AdminMemberPackageQueryParams = {
    search: (lockedSearch || search.trim()) || undefined,
    status: status !== 'ALL' ? status : undefined,
    expiringInDays,
    page,
    pageSize,
  };

  const { data, isLoading } = useQuery({
    queryKey: ['admin-member-packages', queryParams],
    queryFn: async () => {
      const res = await adminMemberPackageService.getMemberPackages(queryParams);
      return res.data;
    },
  });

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

  const hasActiveFilter = Boolean((!lockedSearch && localSearch.trim()) || (status !== 'ALL' && !fixedStatus));

  const handleResetFilters = () => {
    setLocalSearch('');
    setSearch('');
    if (!fixedStatus) {
      setStatus('ALL');
    }
    setPage(1);
  };

  const isFutureStartDate = (startDate?: string | null) => {
    if (!startDate) return false;
    const target = new Date(startDate);
    target.setHours(0, 0, 0, 0);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return target.getTime() > today.getTime();
  };

  const getStatusBadge = (statusValue: MemberPackageStatus, daysRemaining?: number | null, startDate?: string | null) => {
    const isUpcoming =
      statusValue === 'PENDING' ||
      (statusValue === 'ACTIVE' && isFutureStartDate(startDate));

    if (embedded) {
      if (isUpcoming) {
        return <StatusDot variant="warning">Chưa kích hoạt</StatusDot>;
      }
      switch (statusValue) {
        case 'ACTIVE':
          if (daysRemaining !== undefined && daysRemaining !== null && daysRemaining <= 7 && daysRemaining > 0) {
            return <StatusDot variant="upcoming">Sắp hết hạn còn {daysRemaining} ngày</StatusDot>;
          }
          return <StatusDot variant="active">Đang hiệu lực</StatusDot>;
        case 'PENDING_SIGNATURE':
          return <StatusDot variant="planning">Chờ ký</StatusDot>;
        case 'PENDING_PAYMENT':
          return <StatusDot variant="upcoming">Chờ thanh toán</StatusDot>;
        case 'SUSPENDED':
          return <StatusDot variant="processing">Đang bảo lưu</StatusDot>;
        case 'EXPIRED':
          return <StatusDot variant="muted">Đã hết hạn</StatusDot>;
        case 'TRANSFERRED_OUT':
          return <StatusDot variant="planning">Đã sang nhượng</StatusDot>;
        case 'CANCELLED':
          return <StatusDot variant="destructive">Đã hủy</StatusDot>;
        case 'LOCKED':
          return <StatusDot variant="destructive">Đã khóa</StatusDot>;
        default:
          return (
            <StatusDot variant="muted">
              {MEMBER_PACKAGE_STATUS_LABELS[statusValue] || statusValue}
            </StatusDot>
          );
      }
    }

    if (isUpcoming) {
      return (
        <Badge
          variant="upcoming"
          className="text-[12.5px] min-[1680px]:text-[13px] font-normal px-3 py-1 rounded-[6px] whitespace-nowrap"
        >
          Chưa kích hoạt
        </Badge>
      );
    }
    switch (statusValue) {
      case 'ACTIVE':
        if (daysRemaining !== undefined && daysRemaining !== null && daysRemaining <= 7 && daysRemaining > 0) {
          return (
            <Badge
              variant="upcoming"
              className="text-[12.5px] min-[1680px]:text-[13px] font-normal px-3 py-1 rounded-[6px] whitespace-nowrap"
            >
              Sắp hết hạn ({daysRemaining}d)
            </Badge>
          );
        }
        return (
          <Badge
            variant="active"
            className="text-[12.5px] min-[1680px]:text-[13px] font-normal px-3 py-1 rounded-[6px] whitespace-nowrap"
          >
            Đang hiệu lực
          </Badge>
        );
      case 'PENDING_SIGNATURE':
        return (
          <Badge
            variant="planning"
            className="text-[12.5px] min-[1680px]:text-[13px] font-normal px-3 py-1 rounded-[6px] whitespace-nowrap"
          >
            Chờ ký
          </Badge>
        );
      case 'PENDING_PAYMENT':
        return (
          <Badge
            variant="inactive"
            className="text-[12.5px] min-[1680px]:text-[13px] font-normal px-3 py-1 rounded-[6px] whitespace-nowrap"
          >
            Chờ thanh toán
          </Badge>
        );
      case 'SUSPENDED':
        return (
          <Badge
            variant="processing"
            className="text-[12.5px] min-[1680px]:text-[13px] font-normal px-3 py-1 rounded-[6px] whitespace-nowrap"
          >
            Đang bảo lưu
          </Badge>
        );
      case 'EXPIRED':
        return (
          <Badge
            variant="muted"
            className="text-[12.5px] min-[1680px]:text-[13px] font-normal px-3 py-1 rounded-[6px] whitespace-nowrap"
          >
            Đã hết hạn
          </Badge>
        );
      case 'TRANSFERRED_OUT':
        return (
          <Badge
            variant="planning"
            className="text-[12.5px] min-[1680px]:text-[13px] font-normal px-3 py-1 rounded-[6px] whitespace-nowrap"
          >
            Đã sang nhượng
          </Badge>
        );
      case 'CANCELLED':
        return (
          <Badge
            variant="destructive"
            className="text-[12.5px] min-[1680px]:text-[13px] font-normal px-3 py-1 rounded-[6px] whitespace-nowrap"
          >
            Đã hủy
          </Badge>
        );
      case 'LOCKED':
        return (
          <Badge
            variant="destructive"
            className="text-[12.5px] min-[1680px]:text-[13px] font-normal px-3 py-1 rounded-[6px] whitespace-nowrap"
          >
            Đã khóa
          </Badge>
        );
      default:
        return (
          <Badge
            variant="secondary"
            className="text-[12.5px] min-[1680px]:text-[13px] font-normal px-3 py-1 rounded-[6px] whitespace-nowrap"
          >
            {MEMBER_PACKAGE_STATUS_LABELS[statusValue] || statusValue}
          </Badge>
        );
    }
  };

  const columns: ColumnDef<AdminMemberPackageSummaryDto>[] = [
    {
      key: 'stt',
      header: 'STT',
      width: 'w-[4%]',
      render: (_: unknown, idx: number) => (
        <span className="text-[12.5px] min-[1680px]:text-[13.5px] font-normal text-[#202939] truncate block w-full">
          {(page - 1) * pageSize + idx + 1}
        </span>
      ),
    },
    {
      key: 'contractNumber',
      header: 'Mã hợp đồng',
      width: 'w-[11%]',
      pr: 'pr-3',
      render: (pkg) => (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onSelectPackage(pkg);
          }}
          className="text-[12.5px] min-[1680px]:text-[13.5px] font-normal text-[#064343] hover:underline cursor-pointer truncate block w-full text-left"
          title={pkg.contractNumber || pkg.packageCode || ''}
        >
          {pkg.contractNumber || pkg.packageCode || pkg.id.slice(0, 8).toUpperCase()}
        </button>
      ),
    },
    {
      key: 'memberCode',
      header: 'Mã hội viên',
      width: 'w-[8%]',
      pr: 'pr-3',
      render: (pkg) => (
        <span className="text-[12.5px] min-[1680px]:text-[13.5px] font-normal text-[#202939] truncate block w-full" title={pkg.memberCode}>
          {pkg.memberCode}
        </span>
      ),
    },
    {
      key: 'memberName',
      header: 'Tên hội viên',
      width: 'w-[12%]',
      truncate: true,
      pr: 'pr-3',
      render: (pkg) => (
        <div className="flex items-center gap-[8px] min-[1680px]:gap-[10px] min-w-0">
          <div className="relative w-[26px] h-[26px] min-[1680px]:w-[28px] min-[1680px]:h-[28px] rounded-full overflow-hidden bg-slate-200 shrink-0 flex items-center justify-center">
            <span className="font-semibold text-xs text-[#064343]">
              {pkg.memberName?.trim()?.charAt(0)?.toUpperCase() || 'H'}
            </span>
          </div>
          <button
            type="button"
            onClick={() => onSelectPackage(pkg)}
            className="text-left font-normal text-[#202939] hover:underline cursor-pointer truncate block w-full text-[12.5px] min-[1680px]:text-[13.5px]"
            title={pkg.memberName}
          >
            {pkg.memberName}
          </button>
        </div>
      ),
    },
    {
      key: 'memberPhone',
      header: 'Số điện thoại',
      width: 'w-[9%]',
      pr: 'pr-3',
      render: (pkg) => (
        <span className="text-[12.5px] min-[1680px]:text-[13.5px] font-normal text-[#202939] truncate block w-full" title={pkg.memberPhone || ''}>
          {pkg.memberPhone || '—'}
        </span>
      ),
    },
    {
      key: 'packageName',
      header: 'Gói tập',
      width: 'w-[11%]',
      truncate: true,
      pr: 'pr-3',
      render: (pkg) => (
        <span className="font-normal text-[#202939] text-[12.5px] min-[1680px]:text-[13.5px] truncate block w-full" title={pkg.packageName}>
          {pkg.packageName}
        </span>
      ),
    },
    {
      key: 'trainerName',
      header: 'PT phụ trách',
      width: 'w-[9%]',
      pr: 'pr-3',
      render: (pkg) => (
        <span className="text-[12.5px] min-[1680px]:text-[13.5px] font-normal text-[#202939] truncate block w-full" title={pkg.trainerName || ''}>
          {pkg.trainerName || '—'}
        </span>
      ),
    },
    {
      key: 'startDate',
      header: 'Ngày bắt đầu',
      width: 'w-[7%]',
      pr: 'pr-3',
      render: (pkg) => (
        <span className="text-[12.5px] min-[1680px]:text-[13.5px] font-normal text-[#202939] truncate block w-full" title={formatDate(pkg.startDate)}>
          {formatDate(pkg.startDate)}
        </span>
      ),
    },
    {
      key: 'endDate',
      header: 'Ngày kết thúc',
      width: 'w-[7%]',
      pr: 'pr-3',
      render: (pkg) => (
        <span className="text-[12.5px] min-[1680px]:text-[13.5px] font-normal text-[#202939] truncate block w-full" title={formatDate(pkg.endDate)}>
          {formatDate(pkg.endDate)}
        </span>
      ),
    },
    {
      key: 'price',
      header: 'Giá trị HĐ',
      width: 'w-[7%]',
      pr: 'pr-3',
      render: (pkg) => (
        <span className="font-medium text-[12.5px] min-[1680px]:text-[13.5px] text-[#202939] truncate block w-full" title={formatVND(pkg.price)}>
          {formatVND(pkg.price)}
        </span>
      ),
    },
    {
      key: 'status',
      header: embedded ? 'Tình trạng' : 'Trạng thái',
      width: 'w-[9%]',
      pr: 'pr-2',
      render: (pkg) => getStatusBadge(pkg.status, pkg.daysRemaining, pkg.startDate),
    },
    {
      key: 'actions',
      header: 'Thao tác',
      width: 'w-[6%]',
      headerClassName: 'text-left pl-[10px]',
      render: (pkg) => (
        <div className="flex items-center gap-[10px]" onClick={(e) => e.stopPropagation()}>
          {quickActionType === 'renew' && onQuickAction && pkg.status === 'ACTIVE' && (
            <button
              type="button"
              onClick={() => onQuickAction('renew', pkg)}
              className="px-2.5 py-1 bg-[#064343] hover:bg-[#053737] text-white text-[12px] font-medium rounded-[6px] transition-colors flex items-center gap-1 cursor-pointer shadow-2xs"
              title="Gia hạn gói này"
            >
              <RefreshCw className="w-3 h-3" />
              <span>Gia hạn</span>
            </button>
          )}

          {quickActionType === 'reinstate' && onQuickAction && pkg.status === 'SUSPENDED' && !pkg.freezeReason?.startsWith('Tạm ngưng dịch vụ ') && (
            <button
              type="button"
              onClick={() => onQuickAction('reinstate', pkg)}
              className="px-2.5 py-1 bg-[#064343] hover:bg-[#053737] text-white text-[12px] font-medium rounded-[6px] transition-colors flex items-center gap-1 cursor-pointer shadow-2xs"
              title="Mở lại gói"
            >
              <CheckCircle2 className="w-3 h-3" />
              <span>Mở lại</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => onSelectPackage(pkg)}
            title="Xem chi tiết"
            className="w-[28px] h-[28px] rounded-[6px] flex items-center justify-center hover:bg-[#FFB800]/15 transition-colors cursor-pointer"
            aria-label="Xem chi tiết"
          >
            <EyeViewIcon className="w-[18px] h-[18px]" color="#FFB800" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div
      className={
        embedded
          ? 'flex-1 flex flex-col space-y-3.5 min-[1680px]:space-y-4'
          : 'bg-white rounded-[8px] border border-[#E2E8F0] px-4 sm:px-5 min-[1680px]:px-6 pt-4 min-[1680px]:pt-6 pb-4 min-[1680px]:pb-6 shadow-xs min-[1680px]:min-h-[58vh] flex flex-col space-y-4 min-[1680px]:space-y-6 relative overflow-hidden'
      }
    >
      {!embedded && (
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 min-[1680px]:gap-4 pb-0.5 min-[1680px]:pb-1">
        {!embedded && (
          <div>
            <div className="relative flex items-center min-h-[24px] min-[1680px]:min-h-[28px]">
              <span className="absolute -left-4 sm:-left-5 min-[1680px]:-left-6 top-1/2 -translate-y-1/2 w-[4px] h-5 min-[1680px]:h-6 bg-[#064343] rounded-none pointer-events-none" />
              <h2 className="text-[17px] min-[1680px]:text-[20px] font-bold text-[#011010] leading-none tracking-[-0.025em]">
                {title}
              </h2>
            </div>
            <p className="text-[12.5px] min-[1680px]:text-[13px] text-[#64748B] mt-1 min-[1680px]:mt-1.5 font-normal">
              {subtitle}
            </p>
          </div>
        )}

        <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center justify-end gap-2.5 min-[1680px]:gap-3 w-full xl:w-auto">
          {!lockedSearch && (
            <div className="relative w-full sm:w-[220px] min-[1680px]:w-[280px] h-[40px] min-[1680px]:h-[48px] px-3 min-[1680px]:px-3.5 bg-slate-50 border border-slate-200 rounded-[8px] flex items-center transition-all focus-within:bg-white focus-within:border-[#064343] focus-within:ring-1 focus-within:ring-[#064343] shrink-0">
            <Search className="w-4 h-4 min-[1680px]:w-5 min-[1680px]:h-5 text-[#697586] mr-2 min-[1680px]:mr-2.5 shrink-0 pointer-events-none stroke-[2.2]" />
            <input
              type="text"
              value={localSearch}
              onChange={(e) => setLocalSearch(e.target.value)}
              placeholder="Tìm kiếm hợp đồng, hội viên..."
              className="w-full bg-transparent text-[13px] min-[1680px]:text-[14px] text-[#202939] placeholder:text-[#697586] outline-none"
            />
            {localSearch && (
              <button
                type="button"
                onClick={() => {
                  setLocalSearch('');
                  setSearch('');
                  setPage(1);
                }}
                className="text-[#697586] hover:text-[#202939] p-0.5 cursor-pointer ml-1"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
          )}

          {initialExpiringInDays !== undefined && (
            <Select
              value={expiringInDays !== undefined ? String(expiringInDays) : 'ALL'}
              onValueChange={(val) => {
                setExpiringInDays(val === 'ALL' ? undefined : Number(val));
                setPage(1);
              }}
            >
              <SelectTrigger className="w-full sm:w-[150px] min-[1680px]:w-[160px] h-[40px] min-[1680px]:h-[48px] px-3 min-[1680px]:px-3.5 bg-slate-50 border border-slate-200 rounded-[8px] text-[13px] min-[1680px]:text-[14px] font-normal text-[#2F3D50] shadow-2xs hover:border-[#CBD5E1] focus:border-[#064343] focus:ring-1 focus:ring-[#064343] cursor-pointer [&>svg]:w-4 [&>svg]:h-4 [&>svg]:text-[#064343] [&>svg]:stroke-[2.2]">
                <SelectValue placeholder="Sắp hết hạn" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="7">7 ngày tới</SelectItem>
                <SelectItem value="14">14 ngày tới</SelectItem>
                <SelectItem value="30">30 ngày tới</SelectItem>
                <SelectItem value="ALL">Tất cả thời hạn</SelectItem>
              </SelectContent>
            </Select>
          )}

          {!fixedStatus && (
            <Select
              value={status}
              onValueChange={(val) => {
                setStatus(val as MemberPackageStatus | 'ALL');
                setPage(1);
              }}
            >
              <SelectTrigger className="w-full sm:w-[165px] min-[1680px]:w-[180px] h-[40px] min-[1680px]:h-[48px] px-3 min-[1680px]:px-3.5 bg-slate-50 border border-slate-200 rounded-[8px] text-[13px] min-[1680px]:text-[14px] font-normal text-[#2F3D50] shadow-2xs hover:border-[#CBD5E1] focus:border-[#064343] focus:ring-1 focus:ring-[#064343] cursor-pointer [&>svg]:w-4 [&>svg]:h-4 [&>svg]:text-[#064343] [&>svg]:stroke-[2.2]">
                <SelectValue placeholder="Tất cả trạng thái" />
              </SelectTrigger>
              <SelectContent>
                {STATUS_FILTER_OPTIONS.map((opt) => (
                  <SelectItem key={opt.value} value={opt.value}>
                    {opt.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}

          {hasActiveFilter && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="h-[40px] min-[1680px]:h-[48px] px-4 min-[1680px]:px-5 min-w-[118px] min-[1680px]:min-w-[130px] bg-white border border-[#E2E8F0] active:scale-[0.98] text-[13px] min-[1680px]:text-[14px] font-normal leading-[20px] text-[#EE464C] rounded-[8px] shadow-2xs transition-transform flex items-center justify-center gap-2 cursor-pointer shrink-0"
              title="Xóa bộ lọc"
            >
              <TrashBinIcon className="w-4 h-4 min-[1680px]:w-5 min-[1680px]:h-5" color="#EE464C" />
              <span>Xóa bộ lọc</span>
            </button>
          )}
        </div>
      </div>
      )}

      <div className="w-full flex-1 flex flex-col">
        {!isLoading && items.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center">
            <TicketEmptyState
              title="Chưa có hợp đồng gói tập nào"
              subtitle={
                embedded
                  ? 'Hội viên chưa đăng ký hợp đồng gói tập nào.'
                  : 'Không tìm thấy hợp đồng gói tập nào phù hợp.'
              }
            />
          </div>
        ) : (
          <DataTable
            data={items}
            columns={columns}
            isLoading={isLoading}
            keyExtractor={(pkg) => pkg.id}
            onRowClick={(pkg) => onSelectPackage(pkg)}
            onClearFilter={handleResetFilters}
            rowHeightClass="h-[37px] min-[1680px]:h-[43px]"
            tableClassName={embedded ? 'w-full min-w-[720px] lg:min-w-full' : 'w-full min-w-[780px] lg:min-w-full'}
          />
        )}
      </div>

      <div className="mt-auto pt-2">
        <ViolationPagination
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
        />
      </div>
    </div>
  );
}

export default MemberPackagesTable;
