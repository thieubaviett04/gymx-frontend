"use client";

import React from "react";
import { X, Calendar, FileText, Loader2 } from "lucide-react";
import { EditPencilIcon, FolderOpenIcon } from "@/components/ui/icons";
import { Alert, Badge, Tabs } from "@/components/ui";
import type { EmployeeDetail } from "@/types/employee";
import {
  formatDateTime,
  formatPosition,
  type EmployeeDetailTab,
  type EmployeeDetailToast,
} from "./employeeDetailHelpers";

interface EmployeeDetailHeaderProps {
  employee: EmployeeDetail;
  isEditing: boolean;
  isTrainer: boolean;
  isPending: boolean;
  activeTab: EmployeeDetailTab;
  positionValue: string;
  employmentStatusValue: string;
  toast: EmployeeDetailToast | null;
  onDismissToast: () => void;
  onCloseClick: () => void;
  onTabChange: (tab: EmployeeDetailTab) => void;
}

export function EmployeeDetailHeader({
  employee,
  isEditing,
  isTrainer,
  isPending,
  activeTab,
  positionValue,
  employmentStatusValue,
  toast,
  onDismissToast,
  onCloseClick,
  onTabChange,
}: EmployeeDetailHeaderProps) {
  const effectiveStatus = (
    isEditing ? employmentStatusValue : employee.employmentStatus
  )?.toUpperCase();
  const isStatusActive = effectiveStatus === "ACTIVE";

  return (
    <>
      {toast && (
        <div className="absolute top-4 left-1/2 -translate-x-1/2 z-50 animate-in fade-in slide-in-from-top-2 duration-200 w-auto max-w-[90%]">
          <Alert
            size="sm"
            variant={toast.type === "success" ? "success" : "danger"}
            onClose={onDismissToast}
            className="shadow-md border border-[#E5E5E5] bg-white py-2 px-3.5"
          >
            <p className="text-[12.5px] min-[1680px]:text-[13px] font-normal text-[#202939] leading-snug">
              {toast.message}
            </p>
          </Alert>
        </div>
      )}

      <div className="pt-4 pb-2 min-[1680px]:pt-6 pr-4 min-[1680px]:pr-6 pl-0 flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center min-h-[24px] min-[1680px]:min-h-[26px] border-l-[4px] border-[#064343] pl-4 min-[1680px]:pl-5 min-w-0">
          <h2 className="text-[17px] min-[1680px]:text-[20px] font-bold text-[#011010] leading-snug tracking-[-0.025em]">
            {isEditing ? "Chỉnh sửa thông tin nhân viên" : "Chi tiết nhân viên"}
          </h2>
        </div>

        <button
          type="button"
          onClick={onCloseClick}
          disabled={isPending}
          className="w-8 h-8 rounded-full bg-[#F5F5F5] hover:bg-[#E5E5E5] text-[#525252] flex items-center justify-center transition-colors cursor-pointer disabled:opacity-50"
          aria-label="Đóng"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="px-4 sm:px-5 min-[1680px]:px-6 mt-2.5 min-[1680px]:mt-3.5 mb-1.5 min-[1680px]:mb-2 flex items-center flex-wrap gap-x-4 min-[1680px]:gap-x-5 gap-y-2 shrink-0 bg-white">
        <div className="flex items-center gap-1.5">
          <span className="text-[12.5px] min-[1680px]:text-[14px] font-normal text-[#64748B]">
            Mã nhân viên:
          </span>
          <span className="font-medium text-[12.5px] min-[1680px]:text-[14px] text-[#064343]">
            {employee.employeeCode}
          </span>
        </div>

        <div className="hidden sm:block w-[1px] h-4 bg-[#E2E8F0]" />

        <div className="flex items-center gap-1.5">
          <span className="text-[12.5px] min-[1680px]:text-[14px] font-normal text-[#64748B]">
            Ngày tạo:
          </span>
          <span className="text-[12.5px] min-[1680px]:text-[14px] font-medium text-[#202939]">
            {formatDateTime(employee.createdDate)}
          </span>
        </div>

        <div className="hidden sm:block w-[1px] h-4 bg-[#E2E8F0]" />

        <div className="flex items-center gap-1.5">
          <span className="text-[12.5px] min-[1680px]:text-[14px] font-normal text-[#64748B]">
            Chức danh:
          </span>
          <span className="text-[12.5px] min-[1680px]:text-[14px] font-medium text-[#064343]">
            {formatPosition(isEditing ? positionValue : employee.position)}
          </span>
        </div>

        <div className="hidden sm:block w-[1px] h-4 bg-[#E2E8F0]" />

        <div className="flex items-center gap-2">
          <span className="text-[12.5px] min-[1680px]:text-[14px] font-normal text-[#64748B]">
            Trạng thái:
          </span>
          <Badge variant={isStatusActive ? "active" : "discontinued"}>
            {isStatusActive ? "Đang làm việc" : "Đã nghỉ việc"}
          </Badge>
        </div>
      </div>

      <div className="mx-4 sm:mx-5 min-[1680px]:mx-6 h-[1px] bg-[#E2E8F0] my-3 min-[1680px]:my-4" />

      <div className="px-4 sm:px-5 min-[1680px]:px-6 pb-3.5 min-[1680px]:pb-5 shrink-0 bg-white">
        <Tabs
          tabs={[
            { id: "general", label: "Thông tin chung" },
            ...(isTrainer ? [{ id: "trainer", label: "Chuyên môn & Đánh giá" }] : []),
            { id: "schedule", label: "Lịch sử" },
            { id: "notes", label: "Ghi chú" },
          ]}
          activeTab={activeTab}
          onChange={(tabId) => {
            if (isEditing && (tabId === "schedule" || tabId === "notes")) return;
            onTabChange(tabId as EmployeeDetailTab);
          }}
        />
      </div>
    </>
  );
}

interface EmployeeDetailFooterProps {
  isEditing: boolean;
  isPending: boolean;
  onClose: () => void;
  onStartEdit: () => void;
  onCancelEdit: () => void;
  onSaveEdit: () => void;
}

export function EmployeeDetailFooter({
  isEditing,
  isPending,
  onClose,
  onStartEdit,
  onCancelEdit,
  onSaveEdit,
}: EmployeeDetailFooterProps) {
  return (
    <div className="min-h-[64px] min-[1680px]:h-[70px] py-2.5 min-[1680px]:py-3 px-4 sm:px-6 bg-[#F8FAFC] border-t border-[#E2E8F0] flex flex-nowrap items-center justify-end shrink-0">
      {!isEditing ? (
        <div className="flex items-center gap-2.5 min-[1680px]:gap-3">
          <button
            type="button"
            onClick={onClose}
            className="h-[36px] min-[1680px]:h-[40px] px-4 min-[1680px]:px-5 min-w-[78px] min-[1680px]:min-w-[84px] bg-white border border-[#E2E8F0] rounded-[10px] text-[12.5px] min-[1680px]:text-[14px] font-normal leading-[20px] text-[#202939] hover:bg-slate-50 transition-colors cursor-pointer flex items-center justify-center shrink-0"
          >
            <span>Đóng</span>
          </button>

          <button
            type="button"
            onClick={onStartEdit}
            className="h-[36px] min-[1680px]:h-[40px] px-4 min-[1680px]:px-5 min-w-[112px] min-[1680px]:min-w-[124px] bg-[#064343] hover:bg-[#053737] rounded-[10px] text-[12.5px] min-[1680px]:text-[14px] font-normal leading-[20px] text-white shadow-[0px_1px_2px_rgba(0,0,0,0.05)] transition-colors cursor-pointer flex items-center justify-center gap-1.5 min-[1680px]:gap-2 shrink-0"
          >
            <EditPencilIcon
              className="w-4 h-4 min-[1680px]:w-5 min-[1680px]:h-5"
              color="#FFFFFF"
            />
            <span>Chỉnh sửa</span>
          </button>
        </div>
      ) : (
        <div className="flex items-center gap-2.5 min-[1680px]:gap-3">
          <button
            type="button"
            onClick={onCancelEdit}
            disabled={isPending}
            className="h-[36px] min-[1680px]:h-[40px] px-4 min-[1680px]:px-5 min-w-[78px] min-[1680px]:min-w-[84px] bg-white border border-[#E2E8F0] rounded-[10px] text-[12.5px] min-[1680px]:text-[14px] font-normal leading-[20px] text-[#202939] hover:bg-slate-50 transition-colors cursor-pointer flex items-center justify-center shrink-0 disabled:opacity-50"
          >
            <span>Hủy bỏ</span>
          </button>

          <button
            type="button"
            onClick={onSaveEdit}
            disabled={isPending}
            className="h-[36px] min-[1680px]:h-[40px] px-4 min-[1680px]:px-5 min-w-[116px] min-[1680px]:min-w-[130px] bg-[#064343] hover:bg-[#053737] rounded-[10px] text-[12.5px] min-[1680px]:text-[14px] font-normal leading-[20px] text-white shadow-[0px_1px_2px_rgba(0,0,0,0.05)] transition-colors cursor-pointer flex items-center justify-center gap-1.5 min-[1680px]:gap-2 shrink-0 disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {isPending ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin text-white" />
                <span>Đang lưu...</span>
              </>
            ) : (
              <>
                <FolderOpenIcon className="w-4 h-4 text-white" />
                <span>Lưu thay đổi</span>
              </>
            )}
          </button>
        </div>
      )}
    </div>
  );
}

interface EmployeeDetailEmptyTabProps {
  variant: "schedule" | "notes";
}

export function EmployeeDetailEmptyTab({ variant }: EmployeeDetailEmptyTabProps) {
  const isSchedule = variant === "schedule";

  return (
    <div className="bg-white py-10 min-[1680px]:py-12 text-center">
      {isSchedule ? (
        <Calendar className="w-9 h-9 min-[1680px]:w-10 min-[1680px]:h-10 text-[#94A3B8] mx-auto mb-2" />
      ) : (
        <FileText className="w-9 h-9 min-[1680px]:w-10 min-[1680px]:h-10 text-[#94A3B8] mx-auto mb-2" />
      )}
      <h5 className="text-[14px] min-[1680px]:text-[15px] font-semibold text-[#011010]">
        {isSchedule ? "Lịch sử ca làm & Chấm công" : "Ghi chú nội bộ"}
      </h5>
      <p className="text-[12px] min-[1680px]:text-[13px] text-[#64748B] mt-1 max-w-[420px] mx-auto">
        {isSchedule
          ? "Chưa có dữ liệu chấm công hoặc ca làm việc được ghi nhận trong kỳ hiện tại cho nhân viên này."
          : "Chưa có ghi chú nội bộ nào được quản trị viên lưu lại cho nhân viên này."}
      </p>
    </div>
  );
}
