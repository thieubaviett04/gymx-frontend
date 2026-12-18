'use client';

import React, { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Search, X } from 'lucide-react';
import {
  Badge,
  Checkbox,
  DataTable,
  type ColumnDef,
} from '@/components/ui';
import { PopPlusIcon } from '@/components/ui/icons';
import { ConnectionErrorState, EmptySearchState } from '@/components/shared';
import { ViolationPagination } from '@/components/admin/violations/ViolationPagination';
import { adminMemberService } from '@/lib/api';
import { MEMBER_STATUS_LABELS, type MemberStatus, type MemberSummary } from '@/types/member';
import { cn } from '@/lib/utils';

export interface MemberPickerSelection {
  id: string;
  memberCode: string;
  fullName: string;
  phoneNumber?: string | null;
  email?: string | null;
}

interface MemberSearchComboboxProps {
  value: MemberPickerSelection | null;
  onChange: (member: MemberSummary | null) => void;
  excludeMemberId?: string;
  disabledReason?: (member: MemberSummary) => string | null;
  label?: string;
  labelRight?: React.ReactNode;
  buttonLabel?: string;
  placeholder?: string;
  required?: boolean;
  error?: string;
}

function getMemberStatusBadgeVariant(
  status: MemberStatus | string
): 'active' | 'inactive' | 'destructive' {
  switch (status) {
    case 'ACTIVE':
      return 'active';
    case 'SUSPENDED':
      return 'inactive';
    case 'INACTIVE':
    default:
      return 'destructive';
  }
}

export function MemberSearchCombobox({
  value,
  onChange,
  excludeMemberId,
  disabledReason,
  label = 'Chọn hội viên',
  labelRight,
  buttonLabel = 'Chọn hội viên',
  placeholder = 'Tìm theo tên, mã, SĐT hoặc email hội viên...',
  required = true,
  error,
}: MemberSearchComboboxProps) {
  const [open, setOpen] = useState(false);
  const [pendingSelected, setPendingSelected] = useState<MemberSummary | null>(null);
  const [pendingSelectedId, setPendingSelectedId] = useState<string | null>(value?.id ?? null);
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const handleOpenPanel = () => {
    setPendingSelected(null);
    setPendingSelectedId(value?.id ?? null);
    setOpen(true);
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    if (!open) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [open]);

  const { data, isLoading, isError, error: queryError, refetch } = useQuery({
    queryKey: ['member-slide-panel-search', debouncedSearch, page, pageSize],
    queryFn: async () => {
      const res = await adminMemberService.list({
        search: debouncedSearch || undefined,
        pageIndex: page,
        pageSize,
      });
      return res?.data;
    },
    enabled: open,
    placeholderData: (prev) => prev,
  });

  const items: MemberSummary[] = data?.items ?? [];
  const totalCount = data?.totalCount ?? items.length;
  const totalPages = Math.max(1, data?.totalPages ?? Math.ceil(totalCount / pageSize));

  const getDisabledMessage = (member: MemberSummary): string | null => {
    if (excludeMemberId && member.id === excludeMemberId) {
      return 'Không thể chọn cùng hội viên hiện tại';
    }
    if (member.status === 'SUSPENDED') {
      return 'Hội viên đang bị tạm ngưng dịch vụ';
    }
    if (member.status === 'INACTIVE') {
      return 'Tài khoản hội viên đã bị khóa';
    }
    if (disabledReason) {
      return disabledReason(member);
    }
    return null;
  };

  const handleToggleSelect = (member: MemberSummary) => {
    if (getDisabledMessage(member)) return;
    if (pendingSelectedId === member.id) {
      setPendingSelected(null);
      setPendingSelectedId(null);
    } else {
      setPendingSelected(member);
      setPendingSelectedId(member.id);
    }
  };

  const handleConfirm = () => {
    if (!pendingSelectedId) {
      onChange(null);
    } else if (pendingSelected) {
      onChange(pendingSelected);
    }
    setOpen(false);
  };

  const columns: ColumnDef<MemberSummary>[] = [
    {
      key: 'select',
      header: '',
      align: 'center',
      width: 'w-[44px]',
      headerClassName: 'w-[44px] !px-2 text-center',
      className: 'w-[44px] !px-2 text-center',
      render: (member) => {
        const reason = getDisabledMessage(member);
        const isDisabled = Boolean(reason);
        const isSelected = pendingSelectedId === member.id;
        return (
          <div
            className="flex items-center justify-center"
            onClick={(e) => e.stopPropagation()}
          >
            <Checkbox
              checked={isSelected}
              disabled={isDisabled}
              onCheckedChange={() => {
                if (!isDisabled) {
                  handleToggleSelect(member);
                }
              }}
              aria-label={`Chọn hội viên ${member.fullName}`}
            />
          </div>
        );
      },
    },
    {
      key: 'memberCode',
      header: 'Mã hội viên',
      width: 'w-[14%]',
      truncate: true,
      pr: 'pr-2',
      className: 'w-[14%]',
      render: (member) => {
        const reason = getDisabledMessage(member);
        return (
          <span
            title={reason || member.memberCode}
            className={cn(
              'block w-full truncate text-[12.5px] min-[1680px]:text-[14px] font-normal text-[#064343] tabular-nums',
              reason ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'
            )}
          >
            {member.memberCode || '—'}
          </span>
        );
      },
    },
    {
      key: 'fullName',
      header: 'Tên hội viên',
      width: 'w-[22%]',
      truncate: true,
      pr: 'pr-2',
      className: 'w-[22%]',
      render: (member) => {
        const reason = getDisabledMessage(member);
        return (
          <span
            title={reason || member.fullName}
            className={cn(
              'block w-full truncate text-[12.5px] min-[1680px]:text-[14px] font-normal text-[#202939]',
              reason ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'
            )}
          >
            {member.fullName}
          </span>
        );
      },
    },
    {
      key: 'phoneNumber',
      header: 'Số điện thoại',
      width: 'w-[16%]',
      truncate: true,
      pr: 'pr-2',
      className: 'w-[16%]',
      render: (member) => {
        const reason = getDisabledMessage(member);
        return (
          <span
            title={reason || member.phoneNumber || undefined}
            className={cn(
              'block w-full truncate text-[12.5px] min-[1680px]:text-[14px] font-normal text-[#202939] tabular-nums',
              reason ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'
            )}
          >
            {member.phoneNumber || '—'}
          </span>
        );
      },
    },
    {
      key: 'email',
      header: 'Email',
      truncate: true,
      pr: 'pr-2',
      render: (member) => {
        const reason = getDisabledMessage(member);
        return (
          <span
            title={reason || member.email || 'Chưa có email'}
            className={cn(
              'block w-full truncate text-[12.5px] min-[1680px]:text-[14px] font-normal',
              member.email ? 'text-[#202939]' : 'text-[#94A3B8]',
              reason ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'
            )}
          >
            {member.email || 'Chưa có email'}
          </span>
        );
      },
    },
    {
      key: 'status',
      header: 'Trạng thái',
      width: 'w-[140px] min-[1680px]:w-[152px]',
      className: 'w-[140px] min-[1680px]:w-[152px] whitespace-nowrap',
      render: (member) => (
        <div className="flex items-center">
          <Badge variant={getMemberStatusBadgeVariant(member.status)}>
            {MEMBER_STATUS_LABELS[member.status] || member.status}
          </Badge>
        </div>
      ),
    },
  ];

  return (
    <div className="flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0">
      {(label || labelRight) && (
        <div className="flex items-center justify-between gap-2">
          {label && (
            <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939] flex items-center gap-1">
              <span>{label}</span>
              {required && <span className="text-[#EE0033]">*</span>}
            </label>
          )}
          {labelRight}
        </div>
      )}

      {!value ? (
        <button
          type="button"
          onClick={handleOpenPanel}
          className={cn(
            'w-full h-[38px] min-[1680px]:h-[42px] px-3 min-[1680px]:px-3.5 border border-dashed rounded-[8px] flex items-center justify-center gap-2 text-[13px] min-[1680px]:text-[14px] font-normal cursor-pointer transition-colors overflow-hidden',
            error
              ? 'border-[#EE464C] bg-[#FFF5F5] text-[#EE464C]'
              : 'bg-slate-50 border-[#064343]/50 hover:border-[#064343] hover:bg-[#F0F5F5] text-[#064343]'
          )}
        >
          <PopPlusIcon size={15} className="w-4 h-4 shrink-0" />
          <span className="truncate">{buttonLabel}</span>
        </button>
      ) : (
        <div
          className={cn(
            'w-full h-[38px] min-[1680px]:h-[42px] px-3 min-[1680px]:px-3.5 bg-slate-50 border rounded-[8px] flex items-center justify-between gap-2 overflow-hidden min-w-0',
            error ? 'border-[#EE464C] bg-[#FFF5F5]' : 'border-slate-200'
          )}
        >
          <button
            type="button"
            onClick={handleOpenPanel}
            className="flex-1 min-w-0 text-left truncate text-[13px] min-[1680px]:text-[14px] font-normal text-[#202939] hover:text-[#064343] cursor-pointer"
            title={`${value.fullName}${value.memberCode ? ` (${value.memberCode})` : ''}`}
          >
            {value.fullName}
          </button>
          <button
            type="button"
            onClick={() => onChange(null)}
            className="w-5 h-5 rounded-[6px] inline-flex items-center justify-center text-[#94A3B8] hover:bg-[#FEE2E2]/80 hover:text-[#EE0033] transition-colors cursor-pointer shrink-0"
            title="Bỏ chọn hội viên"
          >
            <X className="w-3.5 h-3.5 stroke-[2.2]" />
          </button>
        </div>
      )}

      {error && (
        <p className="text-[11.5px] min-[1680px]:text-[12px] text-[#EE464C] font-normal leading-none mt-1 animate-in fade-in duration-200">
          {error}
        </p>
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
                  Danh sách hội viên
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
                  onClick={handleConfirm}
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
                  className="w-full bg-transparent text-[13px] min-[1680px]:text-[14px] font-normal text-[#202939] placeholder:text-[#697586] outline-none"
                />
                {searchInput && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchInput('');
                      setDebouncedSearch('');
                      setPage(1);
                    }}
                    className="w-5 h-5 rounded-[6px] inline-flex items-center justify-center text-[#94A3B8] hover:bg-[#FEE2E2]/80 hover:text-[#EE0033] transition-colors cursor-pointer shrink-0"
                    title="Xóa từ khóa tìm kiếm"
                  >
                    <X className="w-3.5 h-3.5 stroke-[2.2]" />
                  </button>
                )}
              </div>
            </div>

            <div className="flex-1 overflow-y-auto px-4 sm:px-5 min-[1680px]:px-6 py-2">
              {isError ? (
                <ConnectionErrorState
                  error={queryError}
                  size="sm"
                  resourceLabel="danh sách hội viên"
                  onRetry={() => refetch()}
                />
              ) : (
                <DataTable
                  columns={columns}
                  data={items}
                  isLoading={isLoading}
                  onRowClick={(member) => {
                    if (!getDisabledMessage(member)) {
                      handleToggleSelect(member);
                    }
                  }}
                  rowHeightClass="h-[37px] min-[1680px]:h-[43px]"
                  tableClassName="w-full min-w-[640px] sm:min-w-full"
                  emptyState={
                    <EmptySearchState
                      size="sm"
                      onClearFilter={() => {
                        setSearchInput('');
                        setDebouncedSearch('');
                        setPage(1);
                      }}
                    />
                  }
                />
              )}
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

export default MemberSearchCombobox;
