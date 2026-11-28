'use client';

import React, { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Search,
  X,
  Loader2,
  RefreshCw,
  CheckCircle2,
  Clock,
  Sparkles,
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
import { cn } from '@/lib/utils';
import {
  Badge,
  DataTable,
  type ColumnDef,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  EyeViewIcon,
} from '@/components/ui';
import { ViolationPagination } from '@/components/admin/violations/ViolationPagination';

interface MemberPackagesTableProps {
  title?: string;
  subtitle?: string;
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
  title = 'Danh sách hợp đồng',
  subtitle = 'Danh sách các hợp đồng và gói tập của hội viên trong hệ thống',
  initialStatus = 'ALL',
  initialExpiringInDays,
  fixedStatus = false,
  onSelectPackage,
  onQuickAction,
  quickActionType,
}: MemberPackagesTableProps) {
  const [search, setSearch] = useState('');
  const [localSearch, setLocalSearch] = useState('');
  const [status, setStatus] = useState<MemberPackageStatus | 'ALL'>(initialStatus);
  const [expiringInDays, setExpiringInDays] = useState<number | undefined>(initialExpiringInDays);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Debounce search
  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(localSearch);
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [localSearch]);

  const queryParams: AdminMemberPackageQueryParams = {
    search: search.trim() || undefined,
    status: status !== 'ALL' ? status : undefined,
    expiringInDays: expiringInDays,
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

  const getStatusBadge = (statusValue: MemberPackageStatus, daysRemaining?: number | null) => {
    switch (statusValue) {
      case 'ACTIVE':
        if (daysRemaining !== undefined && daysRemaining !== null && daysRemaining <= 7 && daysRemaining > 0) {
          return (
            <Badge
              variant="inactive"
              className="text-[12px] font-medium leading-[16px] px-2.5 py-[3px] rounded-[6px]"
            >
              Sắp hết hạn ({daysRemaining}d)
            </Badge>
          );
        }
        return (
          <Badge
            variant="active"
            className="text-[12px] font-medium leading-[16px] px-2.5 py-[3px] rounded-[6px]"
          >
            Đang hiệu lực
          </Badge>
        );
      case 'PENDING_PAYMENT':
        return (
          <Badge
            variant="inactive"
            className="text-[12px] font-medium leading-[16px] px-2.5 py-[3px] rounded-[6px]"
          >
            Chờ thanh toán
          </Badge>
        );
      case 'SUSPENDED':
        return (
          <Badge
            variant="processing"
            className="text-[12px] font-medium leading-[16px] px-2.5 py-[3px] rounded-[6px]"
          >
            Đang bảo lưu
          </Badge>
        );
      case 'EXPIRED':
        return (
          <Badge
            variant="muted"
            className="text-[12px] font-medium leading-[16px] px-2.5 py-[3px] rounded-[6px]"
          >
            Đã hết hạn
          </Badge>
        );
      case 'TRANSFERRED_OUT':
        return (
          <Badge
            variant="planning"
            className="text-[12px] font-medium leading-[16px] px-2.5 py-[3px] rounded-[6px]"
          >
            Đã chuyển nhượng
          </Badge>
        );
      case 'CANCELLED':
        return (
          <Badge
            variant="destructive"
            className="text-[12px] font-medium leading-[16px] px-2.5 py-[3px] rounded-[6px]"
          >
            Đã hủy
          </Badge>
        );
      default:
        return (
          <Badge
            variant="secondary"
            className="text-[12px] font-medium leading-[16px] px-2.5 py-[3px] rounded-[6px]"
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
      render: (_: unknown, idx: number) => (page - 1) * pageSize + idx + 1,
    },
    {
      key: 'contractNumber',
      header: 'Mã hợp đồng',
      width: 'w-[12%]',
      className: 'whitespace-nowrap',
      render: (pkg) => (
        <span className="font-semibold text-[13px] text-[#064343]">
          {pkg.contractNumber || pkg.packageCode || pkg.id.slice(0, 8).toUpperCase()}
        </span>
      ),
    },
    {
      key: 'memberName',
      header: 'Hội viên',
      width: 'w-[18%]',
      truncate: true,
      pr: 'pr-4',
      render: (pkg) => (
        <div className="flex items-center gap-[10px]">
          <div className="relative w-[28px] h-[28px] rounded-full overflow-hidden bg-slate-200 shrink-0 flex items-center justify-center">
            <span className="font-semibold text-xs text-[#064343]">
              {pkg.memberName?.charAt(0)?.toUpperCase() || 'H'}
            </span>
          </div>
          <button
            type="button"
            onClick={() => onSelectPackage(pkg)}
            className="text-left font-normal text-[#202939] hover:underline cursor-pointer truncate block w-full text-[13.5px]"
          >
            {pkg.memberName}
          </button>
        </div>
      ),
    },
    {
      key: 'packageName',
      header: 'Gói tập',
      width: 'w-[16%]',
      truncate: true,
      pr: 'pr-3',
      render: (pkg) => (
        <div className="min-w-0">
          <span className="font-medium text-[#202939] text-[13px] truncate block" title={pkg.packageName}>
            {pkg.packageName}
          </span>
          <span className="text-[11.5px] text-[#64748B] truncate block">
            {pkg.categoryName || pkg.packageCode}
          </span>
        </div>
      ),
    },
    {
      key: 'trainerName',
      header: 'PT phụ trách',
      width: 'w-[13%]',
      className: 'whitespace-nowrap',
      render: (pkg) =>
        pkg.trainerName ? (
          <span className="inline-flex items-center px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200/60 font-medium text-[12px]">
            {pkg.trainerName}
          </span>
        ) : (
          <span className="text-slate-400 text-[12.5px]">Chưa chọn</span>
        ),
    },
    {
      key: 'validity',
      header: 'Thời gian hiệu lực',
      width: 'w-[13%]',
      className: 'whitespace-nowrap',
      render: (pkg) => (
        <div className="text-[12.5px] text-[#202939] leading-tight">
          <p>{formatDate(pkg.startDate)}</p>
          <p className="text-[11px] text-[#64748B]">đến {formatDate(pkg.endDate)}</p>
        </div>
      ),
    },
    {
      key: 'price',
      header: 'Giá tiền',
      width: 'w-[11%]',
      className: 'whitespace-nowrap',
      render: (pkg) => (
        <span className="font-semibold text-[#064343]">
          {formatVND(pkg.price)}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Trạng thái',
      width: 'w-[11%]',
      align: 'center',
      className: 'whitespace-nowrap',
      render: (pkg) => getStatusBadge(pkg.status, pkg.daysRemaining),
    },
    {
      key: 'actions',
      header: 'Thao tác',
      width: 'w-[8%]',
      headerClassName: 'text-left pl-[15px]',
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

          {quickActionType === 'reinstate' && onQuickAction && pkg.status === 'SUSPENDED' && (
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
    <div className="bg-white rounded-[8px] border border-[#E2E8F0] px-5 sm:px-6 pt-4 pb-5 sm:pt-5 sm:pb-6 shadow-xs space-y-6 relative overflow-hidden">
      {/* Vạch chỉ báo xanh bên trái chuẩn thiết kế vi phạm */}
      <div className="absolute left-0 top-[20px] sm:top-[24px] w-[4px] h-6 bg-[#064343] rounded-none pointer-events-none" />

      {/* Header & Thanh lọc Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-1">
        <div>
          <div className="flex items-center">
            <h2 className="text-[20px] font-bold text-[#011010] leading-none tracking-[-0.025em]">
              {title}
            </h2>
          </div>
          <p className="text-[13px] text-[#64748B] mt-1.5 font-normal">
            {subtitle}
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-3 w-full lg:w-auto">
          {/* Ô tìm kiếm */}
          <div className="relative w-full sm:w-[240px] md:w-[280px] h-[48px] px-3.5 bg-slate-50 border border-slate-200 rounded-[8px] flex items-center transition-all focus-within:bg-white focus-within:border-[#064343] focus-within:ring-1 focus-within:ring-[#064343] shrink-0">
            <Search className="w-5 h-5 text-[#697586] mr-2.5 shrink-0 pointer-events-none stroke-[2.2]" />
            <input
              type="text"
              value={localSearch}
              onChange={(e) => setLocalSearch(e.target.value)}
              placeholder="Tìm kiếm hợp đồng, hội viên..."
              className="w-full bg-transparent text-[14px] text-[#202939] placeholder:text-[#697586] outline-none"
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

          {/* Lọc trạng thái */}
          {!fixedStatus && (
            <Select
              value={status}
              onValueChange={(val) => {
                setStatus(val as MemberPackageStatus | 'ALL');
                setPage(1);
              }}
            >
              <SelectTrigger className="w-full sm:w-[180px] h-[48px] px-3.5 bg-slate-50 border border-slate-200 rounded-[8px] text-[14px] font-normal text-[#2F3D50] shadow-2xs hover:border-[#CBD5E1] focus:border-[#064343] focus:ring-1 focus:ring-[#064343] cursor-pointer [&>svg]:w-4 [&>svg]:h-4 [&>svg]:text-[#064343] [&>svg]:stroke-[2.2]">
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

          {/* Nút lọc nhanh sắp hết hạn */}
          <button
            type="button"
            onClick={() => {
              setExpiringInDays((prev) => (prev ? undefined : 14));
              setPage(1);
            }}
            className={cn(
              'h-[48px] px-4 rounded-[8px] text-[13.5px] font-medium border transition-colors cursor-pointer inline-flex items-center gap-2 whitespace-nowrap shadow-2xs',
              expiringInDays
                ? 'bg-amber-50 border-amber-300 text-amber-800 font-semibold'
                : 'bg-slate-50 border-slate-200 text-[#2F3D50] hover:bg-slate-100'
            )}
          >
            <Clock className="w-4 h-4 text-amber-600" />
            <span>Sắp hết hạn (14 ngày)</span>
          </button>
        </div>
      </div>

      {/* Bảng dữ liệu chuẩn thiết kế theo component DataTable */}
      <div className="w-full flex-1 flex flex-col">
        <DataTable
          data={items}
          columns={columns}
          isLoading={isLoading}
          keyExtractor={(pkg) => pkg.id}
          onRowClick={(pkg) => onSelectPackage(pkg)}
          onClearFilter={() => {
            setLocalSearch('');
            setSearch('');
            setStatus('ALL');
            setExpiringInDays(undefined);
            setPage(1);
          }}
          rowHeightClass="h-[43px]"
        />
      </div>

      {/* Phân trang chuẩn ViolationPagination */}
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
  );
}

export default MemberPackagesTable;
