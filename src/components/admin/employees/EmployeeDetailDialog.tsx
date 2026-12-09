"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { employeeService } from "@/lib/api";
import type { EmployeeDetail, UpdateEmployeePayload } from "@/types/employee";
import {
  INITIAL_FORM_STATE,
  buildFormStateFromEmployee,
  buildUpdateEmployeePayload,
  mapApiFieldErrors,
  validateEmployeeForm,
  type EmployeeDetailTab,
  type EmployeeDetailToast,
  type EmployeeEditFormState,
} from "./detail/employeeDetailHelpers";
import {
  EmployeeDetailEmptyTab,
  EmployeeDetailFooter,
  EmployeeDetailHeader,
} from "./detail/EmployeeDetailChrome";
import { EmployeeDetailGeneralTab } from "./detail/EmployeeDetailGeneralTab";
import { EmployeeDetailTrainerTab } from "./detail/EmployeeDetailTrainerTab";

interface EmployeeDetailDialogProps {
  isOpen: boolean;
  employee: EmployeeDetail | null;
  onClose: () => void;
  onEdit?: (emp: EmployeeDetail) => void;
}

interface ApiErrorShape {
  response?: {
    data?: {
      errors?: Record<string, unknown>;
      error?: { description?: string };
      message?: string;
    };
  };
}

export function EmployeeDetailDialog({
  isOpen,
  employee: initialEmployee,
  onClose,
}: EmployeeDetailDialogProps) {
  const queryClient = useQueryClient();

  const [employee, setEmployee] = useState<EmployeeDetail | null>(initialEmployee);
  const [isEditing, setIsEditing] = useState(false);
  const [activeTab, setActiveTab] = useState<EmployeeDetailTab>("general");
  const [form, setForm] = useState<EmployeeEditFormState>(INITIAL_FORM_STATE);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [toast, setToast] = useState<EmployeeDetailToast | null>(null);

  useEffect(() => {
    if (initialEmployee) {
      setEmployee(initialEmployee);
      setForm(buildFormStateFromEmployee(initialEmployee));
      setIsEditing(false);
      setErrors({});
      setToast(null);
      setActiveTab("general");
    }
  }, [initialEmployee, isOpen]);

  const handleCancelEdit = useCallback(() => {
    if (employee) {
      setForm(buildFormStateFromEmployee(employee));
    }
    setErrors({});
    setIsEditing(false);
  }, [employee]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (isEditing) {
          handleCancelEdit();
        } else {
          onClose();
        }
      }
    };

    if (isOpen) {
      window.addEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "hidden";
    }

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "unset";
    };
  }, [isOpen, isEditing, onClose, handleCancelEdit]);

  const updateMutation = useMutation({
    mutationFn: (payload: UpdateEmployeePayload) =>
      employeeService.update(employee!.id, payload),
    onSuccess: async (res) => {
      queryClient.invalidateQueries({ queryKey: ["admin-employees"] });

      try {
        const fresh = await employeeService.byId(employee!.id);
        setEmployee(fresh.data);
        setForm(buildFormStateFromEmployee(fresh.data));
      } catch {}

      setToast({
        type: "success",
        message: res.message || "Cập nhật thông tin nhân viên thành công!",
      });
      setTimeout(() => setToast(null), 3000);
      setIsEditing(false);
      setErrors({});
    },
    onError: (err: ApiErrorShape) => {
      const data = err?.response?.data;
      if (data?.errors && typeof data.errors === "object") {
        setErrors(mapApiFieldErrors(data.errors));
      }
      setToast({
        type: "error",
        message:
          data?.error?.description ||
          data?.message ||
          "Có lỗi xảy ra khi cập nhật nhân viên.",
      });
      setTimeout(() => setToast(null), 4000);
    },
  });

  const handleFieldChange = useCallback(
    <K extends keyof EmployeeEditFormState>(
      field: K,
      value: EmployeeEditFormState[K]
    ) => {
      setForm((prev) => ({ ...prev, [field]: value }));
      setErrors((prev) => (prev[field] ? { ...prev, [field]: "" } : prev));
    },
    []
  );

  const handleSaveEdit = () => {
    setToast(null);
    const newErrors = validateEmployeeForm(form);
    setErrors(newErrors);
    if (Object.keys(newErrors).length > 0) return;

    updateMutation.mutate(buildUpdateEmployeePayload(form));
  };

  const isTrainer =
    (isEditing ? form.position : employee?.position)?.toUpperCase() === "TRAINER";

  useEffect(() => {
    if (!isTrainer && activeTab === "trainer") {
      setActiveTab("general");
    }
  }, [isTrainer, activeTab]);

  if (!isOpen || !employee) return null;

  const isActive =
    (employee.employmentStatus || "").toUpperCase() === "ACTIVE" ||
    (employee.employmentStatus || "").toUpperCase() === "HOAT_DONG";

  const handleCloseAction = () => {
    if (isEditing) handleCancelEdit();
    else onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Chi tiết nhân viên"
      className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-[1px] animate-in fade-in duration-200"
      onClick={() => {
        if (!updateMutation.isPending) {
          handleCloseAction();
        }
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:w-[780px] min-[1680px]:w-[880px] max-w-full bg-white h-full shadow-[-12px_0px_40px_0px_rgba(0,0,0,0.15)] flex flex-col overflow-hidden animate-in slide-in-from-right duration-300"
      >
        <EmployeeDetailHeader
          employee={employee}
          isEditing={isEditing}
          isTrainer={isTrainer}
          isPending={updateMutation.isPending}
          activeTab={activeTab}
          positionValue={form.position}
          employmentStatusValue={form.employmentStatus}
          toast={toast}
          onDismissToast={() => setToast(null)}
          onCloseClick={handleCloseAction}
          onTabChange={setActiveTab}
        />

        <div className="flex-1 overflow-y-auto px-4 sm:px-5 min-[1680px]:px-6 pt-3.5 min-[1680px]:pt-5 pb-6 min-[1680px]:pb-8 space-y-5 min-[1680px]:space-y-8">
          {activeTab === "general" && (
            <EmployeeDetailGeneralTab
              employee={employee}
              isEditing={isEditing}
              isActive={isActive}
              form={form}
              errors={errors}
              onFieldChange={handleFieldChange}
            />
          )}

          {activeTab === "trainer" && isTrainer && (
            <EmployeeDetailTrainerTab
              employee={employee}
              isEditing={isEditing}
              isTrainer={isTrainer}
              form={form}
              errors={errors}
              onFieldChange={handleFieldChange}
            />
          )}

          {!isEditing && activeTab === "schedule" && (
            <EmployeeDetailEmptyTab variant="schedule" />
          )}

          {!isEditing && activeTab === "notes" && (
            <EmployeeDetailEmptyTab variant="notes" />
          )}
        </div>

        <EmployeeDetailFooter
          isEditing={isEditing}
          isPending={updateMutation.isPending}
          onClose={onClose}
          onStartEdit={() => setIsEditing(true)}
          onCancelEdit={handleCancelEdit}
          onSaveEdit={handleSaveEdit}
        />
      </div>
    </div>
  );
}
