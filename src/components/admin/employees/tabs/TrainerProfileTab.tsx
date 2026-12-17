'use client';

import React, { useState } from 'react';
import { User } from 'lucide-react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from '@/i18n/routing';
import {
  Alert,
  ConfirmDialog,
  NumberStepper,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui';
import {
  TrainerDocumentDetailSlidePanel,
  TrainerDocumentTable,
} from '@/components/trainer/certificates';
import { trainerService } from '@/lib/api';
import { getErrorMessage } from '@/lib/utils/error-helper';
import type { EmployeeDetailTabProps } from '@/types/employee';
import { SPECIALIZATION_OPTIONS } from '@/types/employee';
import type { TrainerDocumentItem } from '@/types/trainer';
import { formatPosition, getSpecializationName } from '@/lib/utils';

export function TrainerProfileTab({
  employee,
  isEditing,
  formData,
  errors,
  onChangeField,
  onClearFieldError,
}: EmployeeDetailTabProps) {
  const queryClient = useQueryClient();
  const [selectedDoc, setSelectedDoc] = useState<TrainerDocumentItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<TrainerDocumentItem | null>(null);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const showToast = (type: 'success' | 'error', message: string) => {
    setToast({ type, message });
    setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev));
    }, 4500);
  };

  const currentPosition = isEditing ? formData.position : employee?.position;
  const isTrainer =
    (currentPosition || '').toUpperCase() === 'TRAINER' || !!employee?.trainerInfo;
  const trainerId = employee?.trainerInfo?.trainerId;

  const { data: trainerDocsRes, isLoading: isDocsLoading } = useQuery({
    queryKey: ['trainer-documents', 'employee-tab', trainerId],
    queryFn: () =>
      trainerService.getAdminDocuments({
        trainerId,
        pageIndex: 1,
        pageSize: 50,
      }),
    enabled: Boolean(isTrainer && trainerId && !isEditing),
    staleTime: 20000,
  });
  const trainerDocuments = trainerDocsRes?.data?.paged?.items ?? [];

  const deleteMutation = useMutation({
    mutationFn: (documentId: string) => trainerService.deleteAdminDocument(documentId),
    onSuccess: () => {
      const deletedId = deleteTarget?.id;
      setDeleteTarget(null);
      if (selectedDoc?.id === deletedId) {
        setSelectedDoc(null);
      }
      queryClient.invalidateQueries({ queryKey: ['trainer-documents'] });
      queryClient.invalidateQueries({ queryKey: ['public-trainers'] });
      showToast('success', 'Đã xóa chứng chỉ thành công.');
    },
    onError: (err) => {
      setDeleteTarget(null);
      showToast('error', getErrorMessage(err));
    },
  });

  if (!isTrainer) {
    return (
      <div className="p-8 bg-[#F8FAFC] border border-dashed border-[#CBD5E1] rounded-[10px] text-center flex flex-col items-center justify-center gap-2">
        <User className="w-8 h-8 text-[#94A3B8]" />
        <p className="text-[14px] text-[#64748B]">
          Nhân viên thuộc chức vụ{' '}
          <strong className="text-[#202939]">{formatPosition(employee.position)}</strong>.
        </p>
        <p className="text-[13px] text-[#94A3B8]">
          Mục Chuyên môn chỉ áp dụng cho bộ phận Huấn luyện viên.
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col space-y-5 min-[1680px]:space-y-8">
      {/* ── KHỐI 1: HỒ SƠ HLV ── */}
      <div className="bg-white">
        <div className="border-b border-[#F1F5F9] pb-2 min-[1680px]:pb-2.5 mb-3.5 min-[1680px]:mb-5 mr-2 sm:mr-5 flex items-center justify-between">
          <h4 className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#011010] tracking-[-0.0074em] uppercase">
            HỒ SƠ HUẤN LUYỆN VIÊN
          </h4>
        </div>

        <div className="px-1 sm:px-3 min-[1680px]:px-5 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-2 lg:grid-cols-4 gap-x-4 min-[1680px]:gap-x-6 gap-y-3 min-[1680px]:gap-y-5">
          {/* 1. Chuyên môn */}
          <div className="flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0">
            <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939] flex items-center gap-1">
              Chuyên môn {isEditing && <span className="text-[#EE0033]">*</span>}
            </label>
            {isEditing ? (
              <Select
                value={formData.specializationId}
                onValueChange={(val) => {
                  onChangeField('specializationId', val);
                  onClearFieldError?.('specializationId');
                }}
              >
                <SelectTrigger className="h-[38px] min-[1680px]:h-[42px] w-full rounded-[8px] border-slate-200 bg-slate-50 px-3 min-[1680px]:px-3.5 py-1.5 min-[1680px]:py-2 text-[13px] min-[1680px]:text-[14px] text-[#2F3D50] shadow-none focus:bg-white focus:border-[#064343] focus:ring-1 focus:ring-[#064343]">
                  <SelectValue placeholder="Chọn chuyên môn" />
                </SelectTrigger>
                <SelectContent>
                  {SPECIALIZATION_OPTIONS.map((opt) => (
                    <SelectItem key={opt.id} value={opt.id}>
                      {opt.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            ) : (
              <div className="h-[38px] min-[1680px]:h-[42px] px-3 min-[1680px]:px-3.5 py-1.5 min-[1680px]:py-2 bg-slate-50 border border-slate-200 rounded-[8px] flex items-center text-[13px] min-[1680px]:text-[14px] font-medium text-[#202939]">
                <span className="truncate w-full">
                  {getSpecializationName(
                    employee.trainerInfo?.specializationId,
                    employee.trainerInfo?.specializationName
                  )}
                </span>
              </div>
            )}
            {errors.specializationId && (
              <p className="text-xs text-red-500 mt-0.5">{errors.specializationId}</p>
            )}
          </div>

          {/* 2. Số năm kinh nghiệm */}
          <div className="flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0">
            <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939] flex items-center gap-1">
              Số năm kinh nghiệm {isEditing && <span className="text-[#EE0033]">*</span>}
            </label>
            {isEditing ? (
              <div
                className={`h-[38px] min-[1680px]:h-[42px] px-3 min-[1680px]:px-3.5 py-1.5 min-[1680px]:py-2 bg-slate-50 border rounded-[8px] flex items-center ${
                  errors.experienceYears
                    ? 'border-red-400 bg-red-50/20'
                    : 'border-slate-200 focus-within:bg-white focus-within:border-[#064343] focus-within:ring-1 focus-within:ring-[#064343]'
                }`}
              >
                <input
                  type="number"
                  min="1"
                  value={formData.experienceYears}
                  onChange={(e) => {
                    onChangeField('experienceYears', e.target.value);
                    onClearFieldError?.('experienceYears');
                  }}
                  placeholder="Số năm kinh nghiệm"
                  className="w-full bg-transparent text-[13px] min-[1680px]:text-[14px] text-[#202939] placeholder:text-[#697586] outline-none"
                />
                <NumberStepper className="ml-1.5" />
                <span className="text-[12px] min-[1680px]:text-[13px] text-[#064343] font-semibold pl-2 select-none shrink-0">
                  năm
                </span>
              </div>
            ) : (
              <div className="h-[38px] min-[1680px]:h-[42px] px-3 min-[1680px]:px-3.5 py-1.5 min-[1680px]:py-2 bg-slate-50 border border-slate-200 rounded-[8px] flex items-center text-[13px] min-[1680px]:text-[14px] font-medium text-[#202939]">
                <span className="truncate w-full">
                  {employee.trainerInfo?.experienceYears !== undefined &&
                  employee.trainerInfo?.experienceYears !== null
                    ? `${employee.trainerInfo.experienceYears} năm`
                    : '—'}
                </span>
              </div>
            )}
            {errors.experienceYears && (
              <p className="text-xs text-red-500 mt-0.5">{errors.experienceYears}</p>
            )}
          </div>

          {/* 3. Giá buổi tập */}
          <div className="flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0">
            <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939] flex items-center gap-1">
              Giá buổi tập {isEditing && <span className="text-[#EE0033]">*</span>}
            </label>
            {isEditing ? (
              <div
                className={`h-[38px] min-[1680px]:h-[42px] px-3 min-[1680px]:px-3.5 py-1.5 min-[1680px]:py-2 bg-slate-50 border rounded-[8px] flex items-center justify-between transition-all ${
                  errors.pricePerSession
                    ? 'border-red-400 bg-red-50/20'
                    : 'border-slate-200 focus-within:bg-white focus-within:border-[#064343] focus-within:ring-1 focus-within:ring-[#064343]'
                }`}
              >
                <input
                  type="number"
                  min="0"
                  step="10000"
                  value={formData.pricePerSession}
                  onChange={(e) => {
                    onChangeField('pricePerSession', e.target.value);
                    onClearFieldError?.('pricePerSession');
                  }}
                  placeholder="Nhập giá buổi tập"
                  className="w-full bg-transparent text-[13px] min-[1680px]:text-[14px] text-[#202939] placeholder:text-[#697586] outline-none"
                />
                <div className="flex items-center gap-2 pl-2 select-none shrink-0">
                  <div className="w-[1px] h-4 bg-[#CDD5DF]" />
                  <span className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#064343]">VND</span>
                </div>
              </div>
            ) : (
              <div className="h-[38px] min-[1680px]:h-[42px] px-3 min-[1680px]:px-3.5 py-1.5 min-[1680px]:py-2 bg-slate-50 border border-slate-200 rounded-[8px] flex items-center justify-between text-[13px] min-[1680px]:text-[14px] font-semibold text-[#064343]">
                <span className="truncate">
                  {employee.trainerInfo?.pricePerSession !== undefined &&
                  employee.trainerInfo?.pricePerSession !== null
                    ? Number(employee.trainerInfo.pricePerSession).toLocaleString('vi-VN')
                    : '0'}
                </span>
                <div className="flex items-center gap-2 text-[#064343] shrink-0">
                  <div className="w-[1px] h-4 bg-[#CDD5DF]" />
                  <span className="text-[12px] min-[1680px]:text-[13px] font-semibold">VND</span>
                </div>
              </div>
            )}
            {errors.pricePerSession && (
              <p className="text-xs text-red-500 mt-0.5">{errors.pricePerSession}</p>
            )}
          </div>

          <div className="flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0">
            <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939]">Ghi chú</label>
            {isEditing ? (
              <div className="h-[38px] min-[1680px]:h-[42px] px-3 min-[1680px]:px-3.5 py-1.5 min-[1680px]:py-2 bg-slate-50 border border-slate-200 rounded-[8px] flex items-center focus-within:bg-white focus-within:border-[#064343] focus-within:ring-1 focus-within:ring-[#064343]">
                <input
                  type="text"
                  value={formData.description}
                  onChange={(e) => onChangeField('description', e.target.value)}
                  placeholder="Nhập ghi chú chuyên môn"
                  className="w-full bg-transparent text-[13px] min-[1680px]:text-[14px] text-[#202939] placeholder:text-[#697586] outline-none"
                />
              </div>
            ) : (
              <div
                className="h-[38px] min-[1680px]:h-[42px] px-3 min-[1680px]:px-3.5 py-1.5 min-[1680px]:py-2 bg-slate-50 border border-slate-200 rounded-[8px] flex items-center text-[13px] min-[1680px]:text-[14px] font-medium text-[#202939]"
                title={employee.trainerInfo?.description || undefined}
              >
                <span className="truncate w-full">{employee.trainerInfo?.description || '—'}</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {!isEditing && (
        <div className="bg-white">
          <div className="border-b border-[#F1F5F9] pb-2 min-[1680px]:pb-2.5 mb-3.5 min-[1680px]:mb-5 mr-2 sm:mr-5 flex items-center justify-between gap-3">
            <h4 className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#011010] tracking-[-0.0074em] uppercase">
              CHỨNG CHỈ HÀNH NGHỀ
            </h4>
            <Link
              href="/admin/trainer-certificates"
              className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#064343] hover:underline"
            >
              Quản lý chứng chỉ huấn luyện viên
            </Link>
          </div>

          <div className="px-1 sm:px-3 min-[1680px]:px-5">
            <TrainerDocumentTable
              mode="admin"
              hideTrainerColumn
              inDetailTab
              items={trainerDocuments}
              isLoading={isDocsLoading}
              onView={(item) => setSelectedDoc(item)}
              onDelete={(item) => setDeleteTarget(item)}
            />
          </div>
        </div>
      )}

      <TrainerDocumentDetailSlidePanel
        key={selectedDoc?.id ?? 'empty'}
        mode="admin"
        isOpen={Boolean(selectedDoc)}
        onClose={() => setSelectedDoc(null)}
        documentItem={selectedDoc}
        onSuccessFeedback={(msg) => showToast('success', msg)}
        onErrorFeedback={(msg) => showToast('error', msg)}
      />

      {deleteTarget && (
        <ConfirmDialog
          isOpen
          onClose={() => !deleteMutation.isPending && setDeleteTarget(null)}
          onConfirm={() => deleteMutation.mutate(deleteTarget.id)}
          type="danger"
          size="sm"
          title="Xóa chứng chỉ"
          description={
            <span>
              Bạn có chắc muốn xóa chứng chỉ{' '}
              <strong className="font-semibold text-[#064343]">{deleteTarget.documentName}</strong>?
            </span>
          }
          cancelText="Hủy"
          confirmText="Xóa"
          isLoading={deleteMutation.isPending}
        />
      )}

      {toast && (
        <div className="fixed top-3.5 md:top-4 left-1/2 lg:left-[calc(50%+130px)] -translate-x-1/2 z-[120] w-auto max-w-[92vw] sm:max-w-[540px] pointer-events-auto animate-in fade-in slide-in-from-top-3 duration-200">
          <Alert
            size="sm"
            variant={toast.type === 'success' ? 'success' : 'danger'}
            onClose={() => setToast(null)}
            className="w-auto shadow-[0px_8px_24px_rgba(0,0,0,0.14)] border border-[#E5E5E5] bg-white"
          >
            <p className="text-[12px] min-[1680px]:text-[13px] text-[#202939] leading-snug">
              {toast.message}
            </p>
          </Alert>
        </div>
      )}
    </div>
  );
}

