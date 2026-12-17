'use client';

import React, { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Search, Plus, X } from 'lucide-react';
import {
  Badge,
  Checkbox,
  DataTable,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  TrashBinIcon,
  type ColumnDef,
} from '@/components/ui';
import { EmptySearchState } from '@/components/shared';
import { ViolationPagination } from '@/components/admin/violations/ViolationPagination';
import { adminMemberPackageService } from '@/lib/api/modules/adminMemberPackageService';
import { MEMBER_PACKAGE_STATUS_LABELS } from '@/types/member';
import type { AdminMemberPackageSummaryDto } from '@/types/memberPackage';
import type { MemberPackageStatus } from '@/types/package';
import { formatDate } from '@/lib/utils/formatters';
import { cn } from '@/lib/utils';

interface ContractSearchComboboxProps {
  value: AdminMemberPackageSummaryDto | null;
  onChange: (pkg: AdminMemberPackageSummaryDto | null) => void;
  allowedStatuses?: string[];
  disabledReason?: (pkg: AdminMemberPackageSummaryDto) => string | null;
  placeholder?: string;
  label?: string;
  required?: boolean;
  prioritizeExpiring?: boolean;
}

const STATUS_FILTER_OPTIONS: { value: MemberPackageStatus | 'ALL'; label: string }[] = [
  { value: 'ALL', label: 'Tất cả trạng thái' },
  { value: 'ACTIVE', label: 'Đang hiệu lực' },
  { value: 'PENDING_SIGNATURE', label: 'Chờ ký' },
  { value: 'PENDING_PAYMENT', label: 'Chờ thanh toán' },
  { value: 'PENDING', label: 'Chưa kích hoạt' },
  { value: 'SUSPENDED', label: 'Đang bảo lưu' },
  { value: 'EXPIRED', label: 'Đã hết hạn' },
  { value: 'TRANSFERRED_OUT', label: 'Đã chuyển nhượng' },
];

const getPackageStatusBadgeVariant = (
  status: MemberPackageStatus | string
): 'active' | 'inactive' | 'processing' | 'planning' | 'destructive' | 'upcoming' | 'muted' => {
  switch (status) {
    case 'ACTIVE':
      return 'active';
    case 'PENDING_SIGNATURE':
      return 'planning';
    case 'PENDING_PAYMENT':
      return 'inactive';
    case 'PENDING':
      return 'upcoming';
    case 'SUSPENDED':
      return 'inactive';
    case 'EXPIRED':
    case 'CANCELLED':
    case 'LOCKED':
      return 'destructive';
    case 'TRANSFERRED_OUT':
    default:
      return 'muted';
  }
};

export function ContractSearchCombobox({
  value,
  onChange,
  allowedStatuses,
  disabledReason,
  placeholder = 'Tìm theo mã HĐ, tên/mã/SĐT hội viên, tên gói...',
  label = 'Chọn hợp đồng',
  required = true,
  prioritizeExpiring = false,
}: ContractSearchComboboxProps) {
  const [open, setOpen] = useState(false);
  const [pendingSelected, setPendingSelected] = useState<AdminMemberPackageSummaryDto | null>(value);
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<MemberPackageStatus | 'ALL'>('ALL');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  useEffect(() => {
    if (open) {
      setPendingSelected(value);
    }
  }, [open, value]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const allowedStatusesKey = allowedStatuses && allowedStatuses.length > 0 ? allowedStatuses.join(',') : '';

  const { data, isLoading } = useQuery({
    queryKey: ['contract-slide-panel-search', debouncedSearch, allowedStatusesKey, statusFilter, page, pageSize, prioritizeExpiring],
    queryFn: async () => {
      const apiStatus = allowedStatusesKey || (prioritizeExpiring ? 'ACTIVE,EXPIRED,SUSPENDED' : 'ACTIVE');
      const res = await adminMemberPackageService.getMemberPackages({
        search: debouncedSearch || undefined,
        status: apiStatus,
        page,
        pageSize,
      });
      return res.data;
    },
    enabled: open,
  });

  let rawItems: AdminMemberPackageSummaryDto[] = [];
  let totalCount = 0;

  if (data) {
    if (Array.isArray(data)) {
      rawItems = data;
      totalCount = data.length;
    } else {
      rawItems = data.items ?? [];
      totalCount = data.totalCount ?? rawItems.length;
    }
  }

  const filteredItems = rawItems.filter((pkg) => {
    if (pkg.status === 'CANCELLED' || pkg.status === 'TRANSFERRED_OUT' || pkg.status === 'LOCKED') {
      return false;
    }
    if (allowedStatuses && allowedStatuses.length > 0 && !allowedStatuses.includes(pkg.status)) {
      return false;
    }
    return true;
  });
  const items = prioritizeExpiring
    ? [...filteredItems].sort((a, b) => {
        const getPriority = (pkg: AdminMemberPackageSummaryDto) => {
          const days = typeof pkg.daysRemaining === 'number'
            ? pkg.daysRemaining
            : Math.ceil((new Date(pkg.endDate).getTime() - Date.now()) / 86400000);
          if (pkg.status === 'EXPIRED' || days < 0) return 0;
          if (days <= 7) return 1;
          return 2;
        };
        const pa = getPriority(a);
        const pb = getPriority(b);
        if (pa !== pb) return pa - pb;
        return new Date(a.endDate).getTime() - new Date(b.endDate).getTime();
      })
    : filteredItems;
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));

  const getDisabledMessage = (pkg: AdminMemberPackageSummaryDto): string | null => {
    if (disabledReason) {
      const custom = disabledReason(pkg);
      if (custom) return custom;
    }
    if (allowedStatuses && allowedStatuses.length > 0 && !allowedStatuses.includes(pkg.status)) {
      return `Trạng thái "${MEMBER_PACKAGE_STATUS_LABELS[pkg.status] || pkg.status}" không hợp lệ`;
    }
    return null;
  };

  const handleToggleSelect = (pkg: AdminMemberPackageSummaryDto) => {
    setPendingSelected((prev) => (prev?.id === pkg.id ? null : pkg));
  };

  const columns: ColumnDef<AdminMemberPackageSummaryDto>[] = [
    {
      key: 'select',
      header: '',
      align: 'center',
      width: 'w-[44px]',
      headerClassName: 'w-[44px] !px-2 text-center',
      className: 'w-[44px] !px-2 text-center',
      render: (pkg) => {
        const reason = getDisabledMessage(pkg);
        const isDisabled = Boolean(reason);
        const isSelected = pendingSelected?.id === pkg.id;

        return (
          <div className="flex items-center justify-center h-[37px] min-[1680px]:h-[43px]" onClick={(e) => e.stopPropagation()}>
            <Checkbox
              checked={isSelected}
              disabled={isDisabled}
              onCheckedChange={() => {
                if (!isDisabled) {
                  handleToggleSelect(pkg);
                }
              }}
              aria-label={`Chọn hợp đồng ${pkg.contractNumber || pkg.id}`}
            />
          </div>
        );
      },
    },
    {
      key: 'contractNumber',
      header: 'Mã hợp đồng',
      width: 'w-[21%]',
      className: 'w-[21%] whitespace-nowrap',
      render: (pkg) => {
        const reason = getDisabledMessage(pkg);
        return (
          <div
            onClick={() => !reason && handleToggleSelect(pkg)}
            title={reason ?? undefined}
            className={cn(
              'h-[37px] min-[1680px]:h-[43px] flex items-center text-[12.5px] min-[1680px]:text-[13px] font-medium text-[#064343] whitespace-nowrap truncate',
              !reason && 'cursor-pointer'
            )}
          >
            {pkg.contractNumber || pkg.id.slice(0, 8)}
          </div>
        );
      },
    },
    {
      key: 'memberName',
      header: 'Tên hội viên',
      width: 'w-[19%]',
      className: 'w-[19%] whitespace-nowrap',
      render: (pkg) => {
        const reason = getDisabledMessage(pkg);
        return (
          <div
            onClick={() => !reason && handleToggleSelect(pkg)}
            title={reason || pkg.memberName || undefined}
            className={cn(
              'h-[37px] min-[1680px]:h-[43px] flex items-center text-[12.5px] min-[1680px]:text-[13px] font-normal text-[#202939] whitespace-nowrap truncate w-full',
              !reason && 'cursor-pointer'
            )}
          >
            {pkg.memberName}
          </div>
        );
      },
    },
    {
      key: 'packageName',
      header: 'Tên gói tập',
      width: 'w-[22%]',
      className: 'w-[22%] whitespace-nowrap',
      render: (pkg) => {
        const reason = getDisabledMessage(pkg);
        return (
          <div
            onClick={() => !reason && handleToggleSelect(pkg)}
            title={reason || pkg.packageName || undefined}
            className={cn(
              'h-[37px] min-[1680px]:h-[43px] flex items-center text-[12.5px] min-[1680px]:text-[13px] font-normal text-[#202939] whitespace-nowrap truncate w-full',
              !reason && 'cursor-pointer'
            )}
          >
            {pkg.packageName}
          </div>
        );
      },
    },
    {
      key: 'endDate',
      header: 'Hạn kết thúc',
      width: 'w-[13%]',
      className: 'w-[13%] whitespace-nowrap',
      render: (pkg) => {
        const reason = getDisabledMessage(pkg);
        return (
          <div
            onClick={() => !reason && handleToggleSelect(pkg)}
            title={reason ?? undefined}
            className={cn(
              'h-[37px] min-[1680px]:h-[43px] flex items-center text-[12.5px] min-[1680px]:text-[13px] font-normal text-[#202939] whitespace-nowrap',
              !reason && 'cursor-pointer'
            )}
          >
            {formatDate(pkg.endDate)}
          </div>
        );
      },
    },
    {
      key: 'status',
      header: 'Trạng thái',
      width: 'w-[19%]',
      className: 'w-[19%] whitespace-nowrap',
      render: (pkg) => (
        <div className="h-[37px] min-[1680px]:h-[43px] flex items-center max-w-full">
          <Badge variant={getPackageStatusBadgeVariant(pkg.status)}>
            {MEMBER_PACKAGE_STATUS_LABELS[pkg.status] || pkg.status}
          </Badge>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-1 min-[1680px]:space-y-1.5">
      {label && (
        <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#2F3D50] block">
          {label} {required && <span className="text-red-500">*</span>}
        </label>
      )}

      {!value ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="w-full h-[38px] min-[1680px]:h-[42px] px-3 min-[1680px]:px-3.5 bg-slate-50 border border-dashed border-[#064343]/50 hover:border-[#064343] hover:bg-[#F0F5F5] rounded-[8px] flex items-center justify-center gap-2 text-[12.5px] min-[1680px]:text-[13.5px] font-medium text-[#064343] cursor-pointer transition-colors overflow-hidden"
        >
          <Plus className="w-4 h-4 shrink-0" />
          <span className="truncate">Chọn hợp đồng</span>
        </button>
      ) : (
        <div className="w-full h-[38px] min-[1680px]:h-[42px] px-3 min-[1680px]:px-3.5 bg-slate-50 border border-slate-200 rounded-[8px] flex items-center justify-between gap-2 overflow-hidden min-w-0">
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="flex-1 min-w-0 text-left truncate text-[12.5px] min-[1680px]:text-[13.5px] font-medium text-[#202939] hover:text-[#064343] cursor-pointer"
            title={`${value.contractNumber || value.id.slice(0, 8)} — ${value.memberName} (${value.packageName})`}
          >
            {value.contractNumber || value.id.slice(0, 8)} — {value.memberName} ({value.packageName})
          </button>
          <button
            type="button"
            onClick={() => onChange(null)}
            className="w-6 h-6 rounded-[6px] flex items-center justify-center text-[#64748B] hover:text-red-600 hover:bg-red-50 cursor-pointer shrink-0"
            title="Bỏ chọn hợp đồng"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {open && (
        <div
          onClick={() => setOpen(false)}
          className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-[1px]"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:w-[760px] min-[1680px]:w-[950px] max-w-full bg-white h-full border-l border-[#E2E8F0] shadow-2xl flex flex-col animate-in slide-in-from-right duration-200"
          >
            <div className="px-4 sm:px-5 min-[1680px]:px-6 py-3 min-[1680px]:py-4 border-b border-[#F1F5F9] flex items-center justify-between relative">
              <div className="relative flex items-center min-h-[24px] min-[1680px]:min-h-[28px]">
                <div className="absolute -left-4 sm:-left-5 min-[1680px]:-left-6 top-1/2 -translate-y-1/2 w-[4px] h-5 min-[1680px]:h-6 bg-[#064343]" />
                <h3 className="text-[16px] min-[1680px]:text-[18px] font-bold text-[#011010] leading-none tracking-[-0.02em]">
                  Danh sách hợp đồng
                </h3>
              </div>
              <div className="flex items-center gap-2 min-[1680px]:gap-2.5">
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="h-[34px] min-[1680px]:h-[38px] px-4 min-[1680px]:px-5 bg-white border border-[#CDD5DF] text-[#525252] text-[12.5px] min-[1680px]:text-[13px] font-normal rounded-[8px] hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onChange(pendingSelected);
                    setOpen(false);
                  }}
                  className="h-[34px] min-[1680px]:h-[38px] px-4 min-[1680px]:px-5 bg-[#064343] hover:bg-[#053737] text-white text-[12.5px] min-[1680px]:text-[13px] font-normal rounded-[8px] transition-colors cursor-pointer"
                >
                  Xác nhận
                </button>
              </div>
            </div>

            <div className="px-4 sm:px-5 min-[1680px]:px-6 pt-3 min-[1680px]:pt-4 pb-2 flex flex-wrap items-center gap-2.5 min-[1680px]:gap-3">
              <div className="w-full sm:w-[320px] min-[1680px]:w-[360px] h-[38px] min-[1680px]:h-[44px] px-3 min-[1680px]:px-3.5 bg-slate-50 border border-slate-200 rounded-[8px] flex items-center gap-2 min-[1680px]:gap-2.5 focus-within:bg-white focus-within:border-[#064343] focus-within:ring-1 focus-within:ring-[#064343]">
                <Search className="w-4 h-4 text-[#697586] shrink-0" />
                <input
                  type="text"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder={placeholder}
                  className="w-full bg-transparent text-[12.5px] min-[1680px]:text-[13.5px] text-[#202939] placeholder:text-[#697586] outline-none"
                />
                {searchInput && (
                  <button
                    type="button"
                    onClick={() => setSearchInput('')}
                    className="text-[#697586] hover:text-[#202939] cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              {searchInput.trim() !== '' && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchInput('');
                    setDebouncedSearch('');
                    setPage(1);
                  }}
                  className="h-[38px] min-[1680px]:h-[44px] px-3.5 min-[1680px]:px-4 bg-white border border-[#E2E8F0] active:scale-[0.98] text-[12.5px] min-[1680px]:text-[13.5px] font-normal text-[#EE464C] rounded-[8px] shadow-2xs transition-transform flex items-center justify-center gap-2 cursor-pointer shrink-0"
                  title="Xóa bộ lọc"
                >
                  <TrashBinIcon className="w-4 h-4" color="#EE464C" />
                  <span>Xóa bộ lọc</span>
                </button>
              )}
            </div>

            <div className="flex-1 overflow-y-auto px-4 sm:px-5 min-[1680px]:px-6 py-2">
              <DataTable
                columns={columns}
                data={items}
                isLoading={isLoading}
                rowHeightClass="h-[37px] min-[1680px]:h-[43px]"
                tableClassName="w-full min-w-[640px] sm:min-w-full"
                emptyState={
                  <EmptySearchState
                    onClearFilter={() => {
                      setSearchInput('');
                      setDebouncedSearch('');
                      setStatusFilter('ALL');
                      setPage(1);
                    }}
                  />
                }
              />
            </div>

            <div className="px-4 sm:px-5 min-[1680px]:px-6 py-2.5 min-[1680px]:py-3.5 bg-white">
              <ViolationPagination
                pageIndex={page}
                pageSize={pageSize}
                totalCount={totalCount}
                totalPages={totalPages}
                hasPreviousPage={page > 1}
                hasNextPage={page < totalPages}
                onPageChange={setPage}
                onPageSizeChange={(size) => {
                  setPageSize(size);
                  setPage(1);
                }}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default ContractSearchCombobox;
