"use client";

import React from "react";
import { Badge, EyeViewIcon, EditPencilIcon, Skeleton, TrashBinIcon } from "@/components/ui";
import { getMediaUrl } from "@/lib/utils/media-url";
import type { EmployeeSummary } from "@/types/employee";
import { TicketEmptyState } from "@/components/admin/member-packages/shared/TicketEmptyState";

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
  const upper = (pos || "").toUpperCase().trim();
  switch (upper) {
    case "TRAINER":
      return "Trainer";
    case "RECEPTIONIST":
      return "Lễ tân";
    case "ADMIN":
      return "Quản trị viên";
    case "MANAGER":
      return "Quản lý";
    case "STAFF":
      return "Tạp vụ";
    default:
      return pos || "Nhân viên";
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
  if (isLoading) {
    return (
      <div className="w-full space-y-2 py-1">
        <div className="flex items-center gap-3 px-2.5 py-2">
          <Skeleton className="h-4 w-10" />
          <Skeleton className="h-4 w-20" />
          <Skeleton className="h-4 flex-1 max-w-[160px]" />
          <Skeleton className="h-4 w-20" />
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-4 flex-1 max-w-[160px]" />
          <Skeleton className="h-4 w-16" />
          <Skeleton className="h-4 w-20" />
          <Skeleton className="h-4 w-20" />
        </div>
        <div className="space-y-1.5">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="h-[43px] px-2.5 rounded-[6px] bg-[#F8FAFC] flex items-center gap-3">
              <Skeleton className="h-3.5 w-8" />
              <Skeleton className="h-3.5 w-20" />
              <div className="flex items-center gap-2.5 flex-1">
                <Skeleton className="w-7 h-7 rounded-full shrink-0" />
                <Skeleton className="h-3.5 flex-1 max-w-[140px]" />
              </div>
              <Skeleton className="h-3.5 w-20" />
              <Skeleton className="h-3.5 w-24" />
              <Skeleton className="h-3.5 flex-1 max-w-[150px]" />
              <Skeleton className="h-5 w-14 rounded-full" />
              <Skeleton className="h-5 w-20 rounded-[6px]" />
              <Skeleton className="h-4 w-16" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (!items || items.length === 0) {
    return (
      <TicketEmptyState
        title="Chưa có nhân viên nào"
        subtitle="Danh sách nhân viên sẽ hiển thị tại đây sau khi được tạo."
      />
    );
  }

  return (
    <div className="w-full max-h-[68vh] min-[1680px]:max-h-[58vh] overflow-auto [scrollbar-width:thin] [scrollbar-color:#CBD5E1_transparent] [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar]:h-1.5 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-slate-300/80 hover:[&::-webkit-scrollbar-thumb]:bg-slate-400">
      <table className="w-full min-w-[780px] lg:min-w-full text-left border-separate border-spacing-y-[3px] min-[1680px]:border-spacing-y-[4px] table-fixed">
        <thead className="sticky top-0 z-10 bg-white">
          <tr className="bg-white">
            <th title="STT" className="sticky top-0 z-10 bg-white py-2 min-[1680px]:py-2.5 px-2 min-[1680px]:px-2.5 text-[12px] min-[1680px]:text-[13px] font-medium leading-[16px] min-[1680px]:leading-[17px] text-[#0A0A0A] relative select-none whitespace-nowrap overflow-hidden after:content-[''] after:absolute after:right-0 after:top-1/2 after:-translate-y-1/2 after:w-[1px] after:h-[14px] min-[1680px]:after:h-[16px] after:bg-[#CDD5DF] w-[5%]">
              <span className="truncate block w-full">STT</span>
            </th>
            <th title="Mã NV" className="sticky top-0 z-10 bg-white py-2 min-[1680px]:py-2.5 px-2 min-[1680px]:px-2.5 text-[12px] min-[1680px]:text-[13px] font-medium leading-[16px] min-[1680px]:leading-[17px] text-[#0A0A0A] relative select-none whitespace-nowrap overflow-hidden after:content-[''] after:absolute after:right-0 after:top-1/2 after:-translate-y-1/2 after:w-[1px] after:h-[14px] min-[1680px]:after:h-[16px] after:bg-[#CDD5DF] w-[10%]">
              <span className="truncate block w-full">Mã NV</span>
            </th>
            <th title="Họ & Tên" className="sticky top-0 z-10 bg-white py-2 min-[1680px]:py-2.5 px-2 min-[1680px]:px-2.5 text-[12px] min-[1680px]:text-[13px] font-medium leading-[16px] min-[1680px]:leading-[17px] text-[#0A0A0A] relative select-none whitespace-nowrap overflow-hidden after:content-[''] after:absolute after:right-0 after:top-1/2 after:-translate-y-1/2 after:w-[1px] after:h-[14px] min-[1680px]:after:h-[16px] after:bg-[#CDD5DF] w-[22%]">
              <span className="truncate block w-full">Họ &amp; Tên</span>
            </th>
            <th title="Vai trò" className="sticky top-0 z-10 bg-white py-2 min-[1680px]:py-2.5 px-2 min-[1680px]:px-2.5 text-[12px] min-[1680px]:text-[13px] font-medium leading-[16px] min-[1680px]:leading-[17px] text-[#0A0A0A] relative select-none whitespace-nowrap overflow-hidden after:content-[''] after:absolute after:right-0 after:top-1/2 after:-translate-y-1/2 after:w-[1px] after:h-[14px] min-[1680px]:after:h-[16px] after:bg-[#CDD5DF] w-[11%]">
              <span className="truncate block w-full">Vai trò</span>
            </th>
            <th title="Số điện thoại" className="sticky top-0 z-10 bg-white py-2 min-[1680px]:py-2.5 px-2 min-[1680px]:px-2.5 text-[12px] min-[1680px]:text-[13px] font-medium leading-[16px] min-[1680px]:leading-[17px] text-[#0A0A0A] relative select-none whitespace-nowrap overflow-hidden after:content-[''] after:absolute after:right-0 after:top-1/2 after:-translate-y-1/2 after:w-[1px] after:h-[14px] min-[1680px]:after:h-[16px] after:bg-[#CDD5DF] w-[13%]">
              <span className="truncate block w-full">Số điện thoại</span>
            </th>
            <th title="Email" className="sticky top-0 z-10 bg-white py-2 min-[1680px]:py-2.5 px-2 min-[1680px]:px-2.5 text-[12px] min-[1680px]:text-[13px] font-medium leading-[16px] min-[1680px]:leading-[17px] text-[#0A0A0A] relative select-none whitespace-nowrap overflow-hidden after:content-[''] after:absolute after:right-0 after:top-1/2 after:-translate-y-1/2 after:w-[1px] after:h-[14px] min-[1680px]:after:h-[16px] after:bg-[#CDD5DF] w-[18%]">
              <span className="truncate block w-full">Email</span>
            </th>
            <th title="Face ID" className="sticky top-0 z-10 bg-white py-2 min-[1680px]:py-2.5 px-2 min-[1680px]:px-2.5 text-[12px] min-[1680px]:text-[13px] font-medium leading-[16px] min-[1680px]:leading-[17px] text-[#0A0A0A] relative select-none whitespace-nowrap overflow-hidden after:content-[''] after:absolute after:right-0 after:top-1/2 after:-translate-y-1/2 after:w-[1px] after:h-[14px] min-[1680px]:after:h-[16px] after:bg-[#CDD5DF] w-[10%]">
              <span className="truncate block w-full">Face ID</span>
            </th>
            <th title="Trạng thái" className="sticky top-0 z-10 bg-white py-2 min-[1680px]:py-2.5 px-2 min-[1680px]:px-2.5 text-[12px] min-[1680px]:text-[13px] font-medium leading-[16px] min-[1680px]:leading-[17px] text-[#0A0A0A] relative select-none whitespace-nowrap overflow-hidden after:content-[''] after:absolute after:right-0 after:top-1/2 after:-translate-y-1/2 after:w-[1px] after:h-[14px] min-[1680px]:after:h-[16px] after:bg-[#CDD5DF] w-[10%]">
              <span className="truncate block w-full">Trạng thái</span>
            </th>
            <th title="Hành động" className="sticky top-0 z-10 bg-white py-2 min-[1680px]:py-2.5 pl-3 min-[1680px]:pl-[15px] pr-2.5 text-[12px] min-[1680px]:text-[13px] font-medium leading-[16px] min-[1680px]:leading-[17px] text-[#0A0A0A] text-left select-none whitespace-nowrap overflow-hidden w-[11%]">
              <span className="truncate block w-full">Hành động</span>
            </th>
          </tr>
        </thead>
        <tbody className="text-[12.5px] min-[1680px]:text-[14px] leading-[17px] min-[1680px]:leading-[18px]">
          {items.map((emp, idx) => {
            const stt = (pageIndex - 1) * pageSize + idx + 1;
            const isActive =
              (emp.employmentStatus || '').toUpperCase() === 'ACTIVE';
            const rowBg = 'bg-[#F0F5F5]';

            return (
              <tr
                key={emp.id}
                className={`${rowBg} transition-colors hover:bg-[#E3EDED] group h-[37px] min-[1680px]:h-[43px]`}
              >
                <td className="h-[37px] min-[1680px]:h-[43px] px-2 min-[1680px]:px-[10px] py-0 align-middle rounded-l-[6px] text-[#202939] font-normal overflow-hidden truncate">
                  {stt}
                </td>

                <td className="h-[37px] min-[1680px]:h-[43px] px-2 min-[1680px]:px-[10px] py-0 align-middle text-[#064343] font-normal overflow-hidden truncate" title={emp.employeeCode}>
                  {emp.employeeCode}
                </td>

                <td className="h-[37px] min-[1680px]:h-[43px] px-2 min-[1680px]:px-[10px] py-0 align-middle overflow-hidden">
                  <div className="flex items-center gap-[10px] min-w-0">
                    <div className="relative w-[28px] h-[28px] rounded-full overflow-hidden bg-slate-200 shrink-0 flex items-center justify-center">
                      <span className="font-semibold text-xs text-[#064343]">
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
                    <span className="text-[#202939] font-normal truncate min-w-0 flex-1" title={emp.fullName}>
                      {emp.fullName}
                    </span>
                  </div>
                </td>

                <td className="h-[37px] min-[1680px]:h-[43px] px-2 min-[1680px]:px-[10px] py-0 align-middle text-[#202939] font-normal overflow-hidden truncate" title={formatPosition(emp.position)}>
                  {formatPosition(emp.position)}
                </td>

                <td className="h-[37px] min-[1680px]:h-[43px] px-2 min-[1680px]:px-[10px] py-0 align-middle text-[#202939] font-normal overflow-hidden truncate" title={emp.phoneNumber || ''}>
                  {emp.phoneNumber || '—'}
                </td>

                <td className="h-[37px] min-[1680px]:h-[43px] px-2 min-[1680px]:px-[10px] py-0 align-middle text-[#353945] font-normal overflow-hidden truncate" title={emp.email || ''}>
                  {emp.email}
                </td>

                <td className="h-[37px] min-[1680px]:h-[43px] px-2 min-[1680px]:px-[10px] py-0 align-middle overflow-hidden">
                  <span className="text-[#202939] font-normal truncate block w-full">
                    {emp.hasFaceEnrolled ? 'Đã đăng ký' : 'Chưa có'}
                  </span>
                </td>

                <td className="h-[37px] min-[1680px]:h-[43px] px-2 min-[1680px]:px-[10px] py-0 align-middle overflow-hidden">
                  {isActive ? (
                    <Badge variant="active">
                      Đang làm
                    </Badge>
                  ) : (emp.employmentStatus || '').toUpperCase() === 'ON_LEAVE' ? (
                    <Badge variant="upcoming">
                      Tạm nghỉ
                    </Badge>
                  ) : (
                    <Badge variant="discontinued">
                      Đã nghỉ
                    </Badge>
                  )}
                </td>

                <td className="h-[37px] min-[1680px]:h-[43px] px-2 min-[1680px]:px-[10px] py-0 align-middle rounded-r-[6px]">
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
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
