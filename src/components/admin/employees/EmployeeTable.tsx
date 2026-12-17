'use client';

import React from 'react';
import {
  Badge,
  DataTable,
  EditPencilIcon,
  EyeViewIcon,
  TrashBinIcon,
  type ColumnDef,
} from '@/components/ui';
import { getMediaUrl } from '@/lib/utils/media-url';
import type { EmployeeSummary } from '@/types/employee';
import { TicketEmptyState } from '@/components/admin/member-packages/shared/TicketEmptyState';

interface EmployeeTableProps {
  items: EmployeeSummary[];
  isLoading: boolean;
  pageIndex: number;
  pageSize: number;
  onView: (emp: EmployeeSummary) => void;
  onEdit: (emp: EmployeeSummary) => void;
  onDelete: (emp: EmployeeSummary) => void;
  onClearFilter?: () => void;
}

function formatPosition(pos: string): string {
  const upper = (pos || '').toUpperCase().trim();
  switch (upper) {
    case 'TRAINER':
      return 'Huấn luyện viên';
    case 'RECEPTIONIST':
      return 'Lễ tân';
    case 'ADMIN':
      return 'Quản trị viên';
    case 'MANAGER':
      return 'Quản lý';
    case 'STAFF':
      return 'Tạp vụ';
    default:
      return pos || 'Nhân viên';
  }
}

export function EmployeeTable({
  items,
  isLoading,
  pageIndex,
  pageSize,
  onView,
  onEdit,
  onDelete,
  onClearFilter,
}: EmployeeTableProps) {
  const columns: ColumnDef<EmployeeSummary>[] = [
    {
      key: 'stt',
      header: 'STT',
      width: 'w-[5%]',
      render: (_, idx) => (pageIndex - 1) * pageSize + idx + 1,
    },
    {
      key: 'employeeCode',
      header: 'Mã NV',
      width: 'w-[10%]',
      className: 'text-[#064343]',
      render: (emp) => (
        <span className="text-[#064343] truncate block w-full" title={emp.employeeCode}>
          {emp.employeeCode}
        </span>
      ),
    },
    {
      key: 'fullName',
      header: 'Họ & Tên',
      width: 'w-[22%]',
      render: (emp) => (
        <div className="flex items-center gap-[10px] min-w-0">
          <div className="relative w-[28px] h-[28px] rounded-full overflow-hidden bg-slate-200 shrink-0 flex items-center justify-center">
            <span className="text-xs text-[#064343]">
              {emp.fullName?.charAt(0)?.toUpperCase() || 'U'}
            </span>
            {emp.avatarUrl && (
              <img
                src={getMediaUrl(emp.avatarUrl)}
                alt={emp.fullName}
                className="absolute inset-0 w-full h-full object-cover"
                onError={(e) => {
                  (e.target as HTMLElement).style.display = 'none';
                }}
              />
            )}
          </div>
          <span className="text-[#202939] truncate min-w-0 flex-1" title={emp.fullName}>
            {emp.fullName}
          </span>
        </div>
      ),
    },
    {
      key: 'position',
      header: 'Vai trò',
      width: 'w-[11%]',
      truncate: true,
      render: (emp) => formatPosition(emp.position),
    },
    {
      key: 'phoneNumber',
      header: 'Số điện thoại',
      width: 'w-[13%]',
      truncate: true,
      render: (emp) => emp.phoneNumber || '—',
    },
    {
      key: 'email',
      header: 'Email',
      width: 'w-[18%]',
      truncate: true,
      render: (emp) => emp.email || '—',
    },
    {
      key: 'hasFaceEnrolled',
      header: 'Face ID',
      width: 'w-[10%]',
      truncate: true,
      render: (emp) => (emp.hasFaceEnrolled ? 'Đã đăng ký' : 'Chưa có'),
    },
    {
      key: 'employmentStatus',
      header: 'Trạng thái',
      width: 'w-[10%]',
      render: (emp) => {
        const status = (emp.employmentStatus || '').toUpperCase();
        if (status === 'ACTIVE') {
          return <Badge variant="active">Đang làm</Badge>;
        }
        if (status === 'ON_LEAVE') {
          return <Badge variant="upcoming">Tạm nghỉ</Badge>;
        }
        return <Badge variant="discontinued">Đã nghỉ</Badge>;
      },
    },
    {
      key: 'actions',
      header: 'Hành động',
      width: 'w-[11%]',
      headerClassName: 'text-left pl-[15px]',
      render: (emp) => (
        <div className="flex items-center gap-[10px]">
          <button
            type="button"
            onClick={() => onView(emp)}
            title="Xem chi tiết"
            className="w-[28px] h-[28px] rounded-[6px] flex items-center justify-center hover:bg-[#FFB800]/15 transition-colors cursor-pointer"
            aria-label="Xem chi tiết"
          >
            <EyeViewIcon className="w-[18px] h-[18px]" color="#FFB800" />
          </button>

          <button
            type="button"
            onClick={() => onEdit(emp)}
            title="Chỉnh sửa thông tin"
            className="w-[28px] h-[28px] rounded-[6px] flex items-center justify-center hover:bg-[#064343]/10 transition-colors cursor-pointer"
            aria-label="Chỉnh sửa"
          >
            <EditPencilIcon className="w-[18px] h-[18px]" color="#064343" />
          </button>

          <button
            type="button"
            onClick={() => onDelete(emp)}
            title="Xóa / Vô hiệu hóa"
            className="w-[28px] h-[28px] rounded-[6px] flex items-center justify-center hover:bg-[#EE464C]/10 transition-colors cursor-pointer"
            aria-label="Xóa nhân viên"
          >
            <TrashBinIcon className="w-[18px] h-[18px]" color="#EE464C" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <DataTable
      columns={columns}
      data={items}
      isLoading={isLoading}
      keyExtractor={(emp) => emp.id}
      onClearFilter={onClearFilter}
      emptyState={
        onClearFilter ? undefined : (
          <TicketEmptyState
            illustration="users"
            title="Chưa có nhân viên nào"
            subtitle="Danh sách nhân viên sẽ hiển thị tại đây sau khi được tạo."
          />
        )
      }
    />
  );
}
