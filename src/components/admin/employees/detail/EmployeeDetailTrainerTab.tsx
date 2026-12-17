"use client";

import React from "react";
import { Award } from "lucide-react";
import {
  InfoItem,
  NumberStepper,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui";
import type { EmployeeDetail } from "@/types/employee";
import { SPECIALIZATION_OPTIONS } from "../CreateEmployeeForm";
import {
  formatPosition,
  type EmployeeEditFormState,
} from "./employeeDetailHelpers";

interface EmployeeDetailTrainerTabProps {
  employee: EmployeeDetail;
  isEditing: boolean;
  isTrainer: boolean;
  form: EmployeeEditFormState;
  errors: Record<string, string>;
  onFieldChange: <K extends keyof EmployeeEditFormState>(
    field: K,
    value: EmployeeEditFormState[K]
  ) => void;
}

export function EmployeeDetailTrainerTab({
  employee,
  isEditing,
  isTrainer,
  form,
  errors,
  onFieldChange,
}: EmployeeDetailTrainerTabProps) {
  return (
    <div className="bg-white pb-4">
      <div className="border-b border-[#F1F5F9] pb-1.5 min-[1680px]:pb-2.5 mb-3.5 min-[1680px]:mb-5 flex items-center justify-between">
        <h4 className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#011010] tracking-[-0.0074em] uppercase flex items-center gap-2">
          <Award className="w-4 h-4 text-[#064343]" />
          HỒ SƠ CHUYÊN MÔN HUẤN LUYỆN VIÊN
        </h4>
        {isTrainer && (
          <span className="text-[11.5px] min-[1680px]:text-[12px] font-medium px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
            Huấn luyện viên đủ điều kiện
          </span>
        )}
      </div>

      {!isEditing ? (
        isTrainer ? (
          <div className="pl-2 sm:pl-4 min-[1680px]:pl-5 space-y-5 min-[1680px]:space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-x-5 min-[1680px]:gap-x-8 gap-y-4 min-[1680px]:gap-y-5">
              <InfoItem
                label="Chuyên môn huấn luyện"
                value={
                  employee.trainerInfo?.specializationName || "Gym & Thể hình"
                }
              />
              <InfoItem
                label="Kinh nghiệm thực tế"
                value={
                  employee.trainerInfo?.experienceYears
                    ? `${employee.trainerInfo.experienceYears} năm kinh nghiệm`
                    : "1 năm kinh nghiệm"
                }
              />
              <InfoItem
                label="Giá buổi tập"
                value={
                  employee.trainerInfo?.pricePerSession !== undefined &&
                  employee.trainerInfo?.pricePerSession !== null
                    ? `${Number(employee.trainerInfo.pricePerSession).toLocaleString("vi-VN")} VND`
                    : "0 VND"
                }
              />
              <InfoItem
                label="Đánh giá trung bình từ học viên"
                value={
                  employee.trainerInfo?.ratingAvg &&
                  employee.trainerInfo.ratingAvg > 0
                    ? `${employee.trainerInfo.ratingAvg} / 5 ⭐ (${
                        employee.trainerInfo.ratingCount || 0
                      } lượt)`
                    : "Chưa có đánh giá"
                }
              />
            </div>

            {employee.trainerInfo?.description && (
              <div className="pt-4 border-t border-[#F1F5F9]">
                <InfoItem
                  label="Giới thiệu năng lực & Bằng cấp chi tiết"
                  value={employee.trainerInfo.description}
                />
              </div>
            )}
          </div>
        ) : (
          <div className="pl-2 sm:pl-4 min-[1680px]:pl-5 py-8 text-center text-[#64748B]">
            <p className="text-[13px] min-[1680px]:text-[14px]">
              Nhân viên thuộc bộ phận{" "}
              <strong className="text-[#011010]">
                {formatPosition(employee.position)}
              </strong>
              .
            </p>
            <p className="text-[12px] min-[1680px]:text-[13px] mt-1 text-[#94A3B8]">
              Hồ sơ chuyên môn chỉ áp dụng cho nhóm Huấn luyện viên.
            </p>
          </div>
        )
      ) : isTrainer ? (
        <div className="pl-2 sm:pl-4 min-[1680px]:pl-5 space-y-4 min-[1680px]:space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-x-5 min-[1680px]:gap-x-8 gap-y-4 min-[1680px]:gap-y-5">
            <div className="flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0">
              <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939] flex items-center gap-1">
                Chuyên môn huấn luyện viên <span className="text-[#EE0033]">*</span>
              </label>
              <Select
                value={form.specializationId}
                onValueChange={(val) => onFieldChange("specializationId", val)}
              >
                <SelectTrigger
                  className={`h-[38px] min-[1680px]:h-[42px] w-full rounded-[8px] bg-white px-3 min-[1680px]:px-3.5 py-2 text-[13px] min-[1680px]:text-[14px] text-[#2F3D50] focus:border-[#064343] focus:ring-1 focus:ring-[#064343] ${
                    errors.specializationId
                      ? "border-red-400 bg-red-50/20"
                      : "border-[#CDD5DF]"
                  }`}
                >
                  <SelectValue placeholder="Chọn chuyên môn" />
                </SelectTrigger>
                <SelectContent>
                  {SPECIALIZATION_OPTIONS.map((item) => (
                    <SelectItem key={item.id} value={item.id}>
                      {item.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.specializationId && (
                <p className="text-[11.5px] min-[1680px]:text-[12px] text-red-500 mt-0.5">
                  {errors.specializationId}
                </p>
              )}
            </div>

            <div className="flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0">
              <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939] flex items-center gap-1">
                Số năm kinh nghiệm <span className="text-[#EE0033]">*</span>
              </label>
              <div
                className={`h-[38px] min-[1680px]:h-[42px] px-3 min-[1680px]:px-3.5 py-2 bg-white border rounded-[8px] flex items-center ${
                  errors.experienceYears
                    ? "border-red-400 bg-red-50/20"
                    : "border-[#CDD5DF] focus-within:border-[#064343] focus-within:ring-1 focus-within:ring-[#064343]"
                }`}
              >
                <input
                  type="number"
                  min="1"
                  value={form.experienceYears}
                  onChange={(e) =>
                    onFieldChange("experienceYears", e.target.value)
                  }
                  placeholder="Nhập số năm kinh nghiệm"
                  className="w-full bg-transparent text-[13px] min-[1680px]:text-[14px] text-[#202939] placeholder:text-[#697586] outline-none"
                />
                <NumberStepper className="ml-1.5" />
              </div>
              {errors.experienceYears && (
                <p className="text-[11.5px] min-[1680px]:text-[12px] text-red-500 mt-0.5">
                  {errors.experienceYears}
                </p>
              )}
            </div>

            <div className="flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0">
              <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939]">
                Giá buổi tập
              </label>
              <div className="h-[38px] min-[1680px]:h-[42px] px-3 min-[1680px]:px-3.5 py-2 bg-white border border-[#CDD5DF] rounded-[8px] flex items-center justify-between focus-within:border-[#064343] focus-within:ring-1 focus-within:ring-[#064343]">
                <input
                  type="number"
                  min="0"
                  step="10000"
                  value={form.pricePerSession}
                  onChange={(e) =>
                    onFieldChange("pricePerSession", e.target.value)
                  }
                  placeholder="Nhập giá buổi tập"
                  className="w-full bg-transparent text-[13px] min-[1680px]:text-[14px] text-[#202939] placeholder:text-[#697586] outline-none"
                />
                <div className="flex items-center gap-2 pl-2 select-none">
                  <div className="w-[1px] h-4 bg-[#CDD5DF]" />
                  <span className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#064343]">
                    VND
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0 pt-1 min-[1680px]:pt-2">
            <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939]">
              Mô tả giới thiệu chuyên môn & Thành tích
            </label>
            <textarea
              rows={3}
              value={form.description}
              onChange={(e) => onFieldChange("description", e.target.value)}
              placeholder="Nhập thông tin giới thiệu, chứng chỉ, giải thưởng của huấn luyện viên..."
              className="w-full p-2.5 min-[1680px]:p-3 bg-white border border-[#CDD5DF] rounded-[8px] text-[13px] min-[1680px]:text-[14px] text-[#202939] placeholder:text-[#697586] outline-none focus:border-[#064343] focus:ring-1 focus:ring-[#064343] resize-none"
            />
          </div>
        </div>
      ) : (
        <div className="pl-2 sm:pl-4 min-[1680px]:pl-5 py-8 text-center text-[#64748B]">
          <p className="text-[13px] min-[1680px]:text-[14px]">
            Nhân viên thuộc bộ phận{" "}
            <strong className="text-[#011010]">
              {formatPosition(form.position)}
            </strong>
            .
          </p>
          <p className="text-[12px] min-[1680px]:text-[13px] mt-1 text-[#94A3B8]">
            Chọn vai trò Huấn luyện viên ở Tab Thông tin chung để mở hồ sơ này.
          </p>
        </div>
      )}
    </div>
  );
}
