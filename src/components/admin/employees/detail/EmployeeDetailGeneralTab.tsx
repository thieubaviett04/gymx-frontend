"use client";

import React from "react";
import {
  DatePicker,
  InfoItem,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui";
import type { EmployeeDetail } from "@/types/employee";
import {
  formatDate,
  formatDateTime,
  formatPosition,
  formatSalary,
  type EmployeeEditFormState,
} from "./employeeDetailHelpers";

interface EmployeeDetailGeneralTabProps {
  employee: EmployeeDetail;
  isEditing: boolean;
  isActive: boolean;
  form: EmployeeEditFormState;
  errors: Record<string, string>;
  onFieldChange: <K extends keyof EmployeeEditFormState>(
    field: K,
    value: EmployeeEditFormState[K]
  ) => void;
}

export function EmployeeDetailGeneralTab({
  employee,
  isEditing,
  isActive,
  form,
  errors,
  onFieldChange,
}: EmployeeDetailGeneralTabProps) {
  return (
    <>
      <div className="bg-white">
        <div className="border-b border-[#F1F5F9] pb-1.5 min-[1680px]:pb-2.5 mb-3.5 min-[1680px]:mb-5">
          <h4 className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#011010] tracking-[-0.0074em] uppercase">
            THÔNG TIN CƠ BẢN
          </h4>
        </div>

        {!isEditing ? (
          <div className="pl-2 sm:pl-4 min-[1680px]:pl-5 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-x-5 min-[1680px]:gap-x-8 gap-y-4 min-[1680px]:gap-y-5">
            <InfoItem label="Họ và tên nhân viên" value={employee.fullName} />
            <InfoItem label="Mã nhân viên" value={employee.employeeCode} />
            <InfoItem
              label="Giới tính"
              value={
                employee.gender === "NAM"
                  ? "Nam"
                  : employee.gender === "NU"
                  ? "Nữ"
                  : employee.gender === "KHAC"
                  ? "Khác"
                  : employee.gender || "—"
              }
            />
            <InfoItem
              label="Ngày sinh"
              value={
                employee.dateOfBirth ? employee.dateOfBirth.split("T")[0] : "—"
              }
            />
            <InfoItem
              label="Trạng thái"
              value={isActive ? "Đang làm việc" : "Đã nghỉ việc"}
            />
            <InfoItem
              label="Vai trò"
              value={formatPosition(employee.position)}
            />
          </div>
        ) : (
          <div className="pl-2 sm:pl-4 min-[1680px]:pl-5 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-x-5 min-[1680px]:gap-x-8 gap-y-4 min-[1680px]:gap-y-5">
            <div className="flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0">
              <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939] flex items-center gap-1">
                Họ và tên nhân viên <span className="text-[#EE0033]">*</span>
              </label>
              <div
                className={`h-[38px] min-[1680px]:h-[42px] px-3 min-[1680px]:px-3.5 py-2 bg-white border rounded-[8px] flex items-center transition-all ${
                  errors.fullName
                    ? "border-red-400 bg-red-50/20"
                    : "border-[#CDD5DF] focus-within:border-[#064343] focus-within:ring-1 focus-within:ring-[#064343]"
                }`}
              >
                <input
                  type="text"
                  value={form.fullName}
                  onChange={(e) => onFieldChange("fullName", e.target.value)}
                  placeholder="Nhập họ và tên"
                  className="w-full bg-transparent text-[13px] min-[1680px]:text-[14px] text-[#202939] placeholder:text-[#697586] outline-none"
                />
              </div>
              {errors.fullName && (
                <p className="text-[11.5px] min-[1680px]:text-[12px] text-red-500 mt-0.5">
                  {errors.fullName}
                </p>
              )}
            </div>

            <div className="flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0">
              <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939]">
                Mã nhân viên (Hệ thống)
              </label>
              <div className="h-[38px] min-[1680px]:h-[42px] px-3 min-[1680px]:px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-[8px] flex items-center text-[13px] min-[1680px]:text-[14px] text-[#202939] cursor-not-allowed">
                {employee.employeeCode}
              </div>
            </div>

            <div className="flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0">
              <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939]">
                Giới tính
              </label>
              <Select
                value={form.gender}
                onValueChange={(val) => onFieldChange("gender", val)}
              >
                <SelectTrigger className="h-[38px] min-[1680px]:h-[42px] w-full rounded-[8px] border-[#CDD5DF] bg-white px-3 min-[1680px]:px-3.5 py-2 text-[13px] min-[1680px]:text-[14px] text-[#2F3D50] focus:border-[#064343] focus:ring-1 focus:ring-[#064343]">
                  <SelectValue placeholder="Chọn giới tính" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="NAM">Nam</SelectItem>
                  <SelectItem value="NU">Nữ</SelectItem>
                  <SelectItem value="KHAC">Khác</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0">
              <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939]">
                Ngày sinh
              </label>
              <DatePicker
                value={form.dateOfBirth}
                onChange={(val) => onFieldChange("dateOfBirth", val)}
                placeholder="Chọn ngày sinh"
              />
            </div>

            <div className="flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0">
              <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939] flex items-center gap-1">
                Trạng thái <span className="text-[#EE0033]">*</span>
              </label>
              <Select
                value={form.employmentStatus}
                onValueChange={(val) => onFieldChange("employmentStatus", val)}
              >
                <SelectTrigger className="h-[38px] min-[1680px]:h-[42px] w-full rounded-[8px] border-[#CDD5DF] bg-white px-3 min-[1680px]:px-3.5 py-2 text-[13px] min-[1680px]:text-[14px] text-[#2F3D50] focus:border-[#064343] focus:ring-1 focus:ring-[#064343]">
                  <SelectValue placeholder="Chọn trạng thái" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ACTIVE">Đang làm việc</SelectItem>
                  <SelectItem value="INACTIVE">Đã nghỉ việc</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0">
              <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939] flex items-center gap-1">
                Vai trò <span className="text-[#EE0033]">*</span>
              </label>
              <Select
                value={form.position}
                onValueChange={(val) => onFieldChange("position", val)}
              >
                <SelectTrigger
                  className={`h-[38px] min-[1680px]:h-[42px] w-full rounded-[8px] bg-white px-3 min-[1680px]:px-3.5 py-2 text-[13px] min-[1680px]:text-[14px] text-[#2F3D50] focus:border-[#064343] focus:ring-1 focus:ring-[#064343] ${
                    errors.position
                      ? "border-red-400 bg-red-50/20"
                      : "border-[#CDD5DF]"
                  }`}
                >
                  <SelectValue placeholder="Chọn vai trò" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="RECEPTIONIST">Lễ tân</SelectItem>
                  <SelectItem value="TRAINER">Huấn luyện viên</SelectItem>
                </SelectContent>
              </Select>
              {errors.position && (
                <p className="text-[11.5px] min-[1680px]:text-[12px] text-red-500 mt-0.5">
                  {errors.position}
                </p>
              )}
            </div>
          </div>
        )}
      </div>

      <div className="bg-white">
        <div className="border-b border-[#F1F5F9] pb-1.5 min-[1680px]:pb-2.5 mb-3.5 min-[1680px]:mb-5">
          <h4 className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#011010] tracking-[-0.0074em] uppercase">
            THÔNG TIN LIÊN LẠC & LƯƠNG
          </h4>
        </div>

        {!isEditing ? (
          <div className="pl-2 sm:pl-4 min-[1680px]:pl-5 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-x-5 min-[1680px]:gap-x-8 gap-y-4 min-[1680px]:gap-y-5">
            <InfoItem
              label="Số điện thoại di động"
              value={employee.phoneNumber || "—"}
            />
            <InfoItem label="Email công vụ" value={employee.email || "—"} />
            <InfoItem
              label="Địa chỉ thường trú"
              value={employee.address || "—"}
            />
            <InfoItem label="Số CCCD" value={employee.nationalId || "—"} />
            <InfoItem
              label="Mức lương cơ bản (VNĐ)"
              value={formatSalary(employee.baseSalaryRate)}
              isHighlight
            />
          </div>
        ) : (
          <div className="pl-2 sm:pl-4 min-[1680px]:pl-5 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-x-5 min-[1680px]:gap-x-8 gap-y-4 min-[1680px]:gap-y-5">
            <div className="flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0">
              <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939]">
                Số điện thoại di động
              </label>
              <div className="h-[38px] min-[1680px]:h-[42px] px-3 min-[1680px]:px-3.5 py-2 bg-white border border-[#CDD5DF] rounded-[8px] flex items-center focus-within:border-[#064343] focus-within:ring-1 focus-within:ring-[#064343]">
                <input
                  type="tel"
                  value={form.phoneNumber}
                  onChange={(e) => onFieldChange("phoneNumber", e.target.value)}
                  placeholder="Nhập số điện thoại"
                  className="w-full bg-transparent text-[13px] min-[1680px]:text-[14px] text-[#202939] placeholder:text-[#697586] outline-none"
                />
              </div>
            </div>

            <div className="flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0">
              <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939] flex items-center gap-1">
                Email công vụ <span className="text-[#EE0033]">*</span>
              </label>
              <div
                className={`h-[38px] min-[1680px]:h-[42px] px-3 min-[1680px]:px-3.5 py-2 bg-white border rounded-[8px] flex items-center transition-all ${
                  errors.email
                    ? "border-red-400 bg-red-50/20"
                    : "border-[#CDD5DF] focus-within:border-[#064343] focus-within:ring-1 focus-within:ring-[#064343]"
                }`}
              >
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => onFieldChange("email", e.target.value)}
                  placeholder="Nhập email"
                  className="w-full bg-transparent text-[13px] min-[1680px]:text-[14px] text-[#202939] placeholder:text-[#697586] outline-none"
                />
              </div>
              {errors.email && (
                <p className="text-[11.5px] min-[1680px]:text-[12px] text-red-500 mt-0.5">
                  {errors.email}
                </p>
              )}
            </div>

            <div className="flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0">
              <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939]">
                Địa chỉ thường trú
              </label>
              <div className="h-[38px] min-[1680px]:h-[42px] px-3 min-[1680px]:px-3.5 py-2 bg-white border border-[#CDD5DF] rounded-[8px] flex items-center focus-within:border-[#064343] focus-within:ring-1 focus-within:ring-[#064343]">
                <input
                  type="text"
                  value={form.address}
                  onChange={(e) => onFieldChange("address", e.target.value)}
                  placeholder="Nhập địa chỉ"
                  className="w-full bg-transparent text-[13px] min-[1680px]:text-[14px] text-[#202939] placeholder:text-[#697586] outline-none"
                />
              </div>
            </div>

            <div className="flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0">
              <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939]">
                Số CCCD (Cố định)
              </label>
              <div className="h-[38px] min-[1680px]:h-[42px] px-3 min-[1680px]:px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-[8px] flex items-center text-[13px] min-[1680px]:text-[14px] text-[#202939] cursor-not-allowed">
                {employee.nationalId || "—"}
              </div>
            </div>

            <div className="flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0">
              <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939] flex items-center gap-1">
                Mức lương cơ bản <span className="text-[#EE0033]">*</span>
              </label>
              <div
                className={`h-[38px] min-[1680px]:h-[42px] px-3 min-[1680px]:px-3.5 py-2 bg-white border rounded-[8px] flex items-center justify-between ${
                  errors.baseSalaryRate
                    ? "border-red-400 bg-red-50/20"
                    : "border-[#CDD5DF] focus-within:border-[#064343] focus-within:ring-1 focus-within:ring-[#064343]"
                }`}
              >
                <input
                  type="number"
                  min="0"
                  step="500000"
                  value={form.baseSalaryRate}
                  onChange={(e) =>
                    onFieldChange("baseSalaryRate", e.target.value)
                  }
                  placeholder="Nhập mức lương"
                  className="w-full bg-transparent text-[13px] min-[1680px]:text-[14px] text-[#202939] placeholder:text-[#697586] outline-none"
                />
                <div className="flex items-center gap-2 pl-2 select-none shrink-0">
                  <div className="w-[1px] h-4 bg-[#CDD5DF]" />
                  <span className="text-[12px] min-[1680px]:text-[13px] text-[#064343] font-semibold">
                    VND
                  </span>
                </div>
              </div>
              {errors.baseSalaryRate && (
                <p className="text-[11.5px] min-[1680px]:text-[12px] text-red-500 mt-0.5">
                  {errors.baseSalaryRate}
                </p>
              )}
            </div>
          </div>
        )}
      </div>

      <div className="bg-white pb-2">
        <div className="border-b border-[#F1F5F9] pb-1.5 min-[1680px]:pb-2.5 mb-3.5 min-[1680px]:mb-5">
          <h4 className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#011010] tracking-[-0.0074em] uppercase">
            THÔNG TIN KHÁC
          </h4>
        </div>

        <div className="pl-2 sm:pl-4 min-[1680px]:pl-5 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-x-5 min-[1680px]:gap-x-8 gap-y-4 min-[1680px]:gap-y-5">
          <InfoItem
            label="Ngày vào làm chính thức"
            value={formatDate(employee.hiredAt)}
          />
          <InfoItem
            label="Ngày tạo"
            value={formatDateTime(employee.createdDate)}
          />
          <InfoItem
            label="Ngày sửa gần nhất"
            value={formatDateTime(employee.createdDate)}
          />
          <InfoItem
            label="Ghi chú"
            value={employee.trainerInfo?.description || "—"}
          />
        </div>
      </div>
    </>
  );
}
