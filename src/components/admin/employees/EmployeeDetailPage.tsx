'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useParams } from 'next/navigation';
import { useRouter } from '@/i18n/routing';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Loader2, Plus } from 'lucide-react';
import { employeeService } from '@/lib/api';
import { useUiStore } from '@/lib/store/uiStore';
import { Alert, Badge, DataTable, Skeleton, type ColumnDef } from '@/components/ui';
import { EditPencilIcon, FolderOpenIcon } from '@/components/ui/icons';
import type { EmployeeDetail, EmployeeDetailPageProps } from '@/types/employee';
import { ConnectionErrorState } from '@/components/shared';
import { TicketEmptyState } from '@/components/admin/member-packages/shared/TicketEmptyState';
import { EmployeeFaceScanSlidePanel } from './face/EmployeeFaceScanSlidePanel';
import { useEmployeeDetailForm } from '@/lib/hooks';
import { formatPosition, formatDateTime } from '@/lib/utils';
import {
  GeneralInfoTab,
  TrainerProfileTab,
  HistoryTab,
} from './tabs';

export function EmployeeDetailPage({ id: propId }: EmployeeDetailPageProps) {
  const params = useParams();
  const router = useRouter();
  const setHeaderRightContent = useUiStore((s) => s.setHeaderRightContent);

  const employeeId = propId || (params?.id as string);
  const queryClient = useQueryClient();
  const [isFacePanelOpen, setIsFacePanelOpen] = useState(false);

  const {
    data: employeeRes,
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ['admin-employee', employeeId],
    queryFn: () => employeeService.byId(employeeId),
    enabled: !!employeeId,
  });

  const employee: EmployeeDetail | undefined = employeeRes?.data;

  const {
    activeTab,
    isEditing,
    formData,
    errors,
    toast,
    isSaving,
    isTrainer,
    changeTab,
    startEdit,
    cancelEdit,
    saveEdit,
    changeField,
    clearFieldError,
    dismissToast,
    showToast,
  } = useEmployeeDetailForm(employeeId, employee);

  const { data: faceDetailRes, isLoading: isFaceLoading } = useQuery({
    queryKey: ['admin-employee-face', employeeId],
    queryFn: () => employeeService.getFaceDetail(employeeId),
    enabled: !!employeeId && activeTab === 'biometrics',
  });
  const faceDetail = faceDetailRes?.data;
  const hasFaceEnrolled = Boolean(faceDetail?.hasFaceEnrolled ?? employee?.hasFaceEnrolled);

  const startEditRef = useRef(startEdit);
  startEditRef.current = startEdit;

  const cancelEditRef = useRef(cancelEdit);
  cancelEditRef.current = cancelEdit;

  const saveEditRef = useRef(saveEdit);
  saveEditRef.current = saveEdit;

  useEffect(() => {
    if (activeTab === 'history') {
      setHeaderRightContent(
        <div className="flex items-center gap-2.5 sm:gap-3">
          <button
            type="button"
            onClick={() => router.push('/admin/employees')}
            className="h-[38px] min-[1680px]:h-[44px] px-3.5 min-[1680px]:px-5 bg-white border border-[#CDD5DF] text-[#525252] text-[13px] min-[1680px]:text-[14px] font-normal leading-[20px] rounded-[10px] hover:bg-slate-50 transition-colors cursor-pointer inline-flex items-center justify-center active:scale-[0.98]"
          >
            <span>Quay lại</span>
          </button>
        </div>
      );
    } else if (activeTab === 'biometrics') {
      setHeaderRightContent(
        <div className="flex items-center gap-2.5 sm:gap-3">
          <button
            type="button"
            onClick={() => router.push('/admin/employees')}
            className="h-[38px] min-[1680px]:h-[44px] px-3.5 min-[1680px]:px-5 bg-white border border-[#CDD5DF] text-[#525252] text-[13px] min-[1680px]:text-[14px] font-normal leading-[20px] rounded-[10px] hover:bg-slate-50 transition-colors cursor-pointer inline-flex items-center justify-center active:scale-[0.98]"
          >
            <span>Quay lại</span>
          </button>

          <button
            type="button"
            onClick={() => setIsFacePanelOpen(true)}
            className="h-[38px] min-[1680px]:h-[44px] px-3.5 min-[1680px]:px-5 bg-[#064343] hover:bg-[#053737] text-white text-[13px] min-[1680px]:text-[14px] font-normal leading-[20px] rounded-[10px] shadow-[0px_6px_30px_0px_rgba(175,190,211,0.15)] transition-all cursor-pointer inline-flex items-center gap-2 active:scale-[0.98]"
          >
            {hasFaceEnrolled ? (
              <>
                <EditPencilIcon className="w-[16px] h-[16px] min-[1680px]:w-[18px] min-[1680px]:h-[18px]" color="#FFFFFF" />
                <span>Cập nhật FaceID</span>
              </>
            ) : (
              <>
                <Plus className="w-[16px] h-[16px] min-[1680px]:w-[18px] min-[1680px]:h-[18px] stroke-[2.5]" />
                <span>Thêm FaceID</span>
              </>
            )}
          </button>
        </div>
      );
    } else if (isEditing) {
      setHeaderRightContent(
        <div className="flex items-center gap-2.5 sm:gap-3">
          <button
            type="button"
            onClick={() => cancelEditRef.current()}
            disabled={isSaving}
            className="h-[38px] min-[1680px]:h-[44px] min-w-[80px] min-[1680px]:min-w-[90px] px-3.5 min-[1680px]:px-5 bg-white border border-[#CDD5DF] text-[#525252] text-[13px] min-[1680px]:text-[14px] font-normal leading-[20px] rounded-[10px] hover:bg-slate-50 transition-colors cursor-pointer inline-flex items-center justify-center active:scale-[0.98] disabled:opacity-50"
          >
            <span>Hủy</span>
          </button>

          <button
            type="button"
            onClick={() => saveEditRef.current()}
            disabled={isSaving}
            className="h-[38px] min-[1680px]:h-[44px] min-w-[110px] min-[1680px]:min-w-[120px] px-3.5 min-[1680px]:px-5 bg-[#064343] hover:bg-[#053737] text-white text-[13px] min-[1680px]:text-[14px] font-normal leading-[20px] rounded-[10px] shadow-[0px_6px_30px_0px_rgba(175,190,211,0.15)] transition-all cursor-pointer inline-flex items-center justify-center gap-2 active:scale-[0.98] disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {isSaving ? (
              <Loader2 className="w-[16px] h-[16px] min-[1680px]:w-5 min-[1680px]:h-5 animate-spin text-white" />
            ) : (
              <FolderOpenIcon className="w-[16px] h-[16px] min-[1680px]:w-5 min-[1680px]:h-5 text-white" />
            )}
            <span>{isSaving ? 'Đang lưu...' : 'Lưu thay đổi'}</span>
          </button>
        </div>
      );
    } else {
      setHeaderRightContent(
        <div className="flex items-center gap-2.5 sm:gap-3">
          <button
            type="button"
            onClick={() => router.push('/admin/employees')}
            className="h-[38px] min-[1680px]:h-[44px] px-3.5 min-[1680px]:px-5 bg-white border border-[#CDD5DF] text-[#525252] text-[13px] min-[1680px]:text-[14px] font-normal leading-[20px] rounded-[10px] hover:bg-slate-50 transition-colors cursor-pointer inline-flex items-center justify-center active:scale-[0.98]"
          >
            <span>Quay lại</span>
          </button>

          <button
            type="button"
            onClick={() => startEditRef.current()}
            className="h-[38px] min-[1680px]:h-[44px] px-3.5 min-[1680px]:px-5 bg-[#064343] hover:bg-[#053737] text-white text-[13px] min-[1680px]:text-[14px] font-normal leading-[20px] rounded-[10px] shadow-[0px_6px_30px_0px_rgba(175,190,211,0.15)] transition-all cursor-pointer inline-flex items-center gap-2 active:scale-[0.98]"
          >
            <EditPencilIcon className="w-[16px] h-[16px] min-[1680px]:w-5 min-[1680px]:h-5" color="#FFFFFF" />
            <span>Chỉnh sửa</span>
          </button>
        </div>
      );
    }

    return () => {
      setHeaderRightContent(null);
    };
  }, [activeTab, isEditing, isSaving, hasFaceEnrolled, router, setHeaderRightContent]);

  if (isLoading) {
    return (
      <div className="w-full bg-white rounded-[12px] p-4 sm:p-6 min-[1680px]:p-8 border border-[#E2E8F0] shadow-xs min-[1680px]:min-h-[58vh] space-y-4 min-[1680px]:space-y-6">
        <div className="flex items-center justify-between">
          <Skeleton className="h-7 w-44" />
          <div className="flex items-center gap-3">
            <Skeleton className="h-9 w-28" />
            <Skeleton className="h-9 w-24" />
          </div>
        </div>
        <div className="flex items-center gap-2">
          {[...Array(4)].map((_, i) => (
            <Skeleton key={i} className="h-8 min-[1680px]:h-9 w-28 rounded-[8px]" />
          ))}
        </div>
        <div className="space-y-3 min-[1680px]:space-y-4 pt-2">
          <Skeleton className="h-4 w-40" />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 min-[1680px]:gap-5">
            {[...Array(8)].map((_, i) => (
              <div key={i} className="space-y-2">
                <Skeleton className="h-3.5 w-24" />
                <Skeleton className="h-[38px] min-[1680px]:h-[42px] w-full rounded-[8px]" />
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (isError || !employee) {
    return (
      <div className="w-full bg-white rounded-[12px] p-5 sm:p-6 min-[1680px]:p-8 border border-[#E2E8F0] shadow-xs flex flex-col justify-center">
        <ConnectionErrorState
          error={error}
          variant={!isError && !employee ? 'not-found' : undefined}
          resourceLabel="hồ sơ nhân viên"
          onRetry={() => refetch()}
        />
      </div>
    );
  }

  const currentPosition = isEditing ? formData.position : employee?.position;
  const currentStatus = isEditing ? formData.employmentStatus : employee?.employmentStatus;
  const isActive = (currentStatus || 'ACTIVE').toUpperCase() === 'ACTIVE';

  return (
    <div className="w-full flex-1 flex flex-col min-h-full">
      {toast && (
        <div className="fixed top-3.5 md:top-4 left-1/2 lg:left-[calc(50%+130px)] -translate-x-1/2 z-[100] max-w-[calc(100vw-24px)] sm:max-w-[500px] w-auto pointer-events-auto animate-in fade-in slide-in-from-top-3 duration-200">
          <Alert
            size="sm"
            variant={toast.type === 'success' ? 'success' : 'danger'}
            onClose={dismissToast}
            className="w-auto min-w-[260px] max-w-[calc(100vw-24px)] sm:max-w-[500px] shadow-[0px_8px_24px_rgba(0,0,0,0.15)] border border-[#E5E5E5] bg-white"
          >
            <p className="text-[13px] font-normal !font-normal text-[#202939] leading-snug">
              {toast.message}
            </p>
          </Alert>
        </div>
      )}

      <div
        className={`relative w-full flex-1 min-h-[calc(100vh-140px)] min-[1680px]:min-h-[calc(100vh-150px)] bg-white rounded-[12px] px-4 sm:px-5 min-[1680px]:px-8 pt-4 min-[1680px]:pt-6 border border-[#E2E8F0] shadow-xs overflow-visible flex flex-col ${
          activeTab === 'general' || activeTab === 'trainer' ? 'pb-12 min-[1680px]:pb-20' : 'pb-8 min-[1680px]:pb-10'
        }`}
      >
        <div className="relative flex items-center min-h-[24px] min-[1680px]:min-h-[28px]">
          <span className="absolute -left-4 sm:-left-5 min-[1680px]:-left-8 top-1/2 -translate-y-1/2 w-[4px] h-5 min-[1680px]:h-6 bg-[#064343] rounded-none pointer-events-none" />
          <h2 className="text-[17px] min-[1680px]:text-[20px] font-bold text-[#011010] leading-none tracking-[-0.025em]">
            {isEditing ? 'Chỉnh sửa thông tin nhân viên' : 'Chi tiết nhân viên'}
          </h2>
        </div>

        <div className="w-full flex flex-wrap items-center justify-between gap-x-4 gap-y-2.5 my-3.5 min-[1680px]:my-5">
          <div className="flex flex-wrap items-center gap-1.5 min-[1680px]:gap-2 min-w-0 max-w-full">
            <button
              type="button"
              onClick={() => changeTab('general')}
              className={`h-[32px] min-[1680px]:h-[36px] inline-flex items-center px-2.5 min-[1680px]:px-4 rounded-[7px] min-[1680px]:rounded-[8px] text-[12px] min-[1680px]:text-[13px] leading-4 min-[1680px]:leading-5 transition-all cursor-pointer whitespace-nowrap ${
                activeTab === 'general'
                  ? 'bg-[#064343] text-white shadow-[0px_1px_2px_rgba(0,0,0,0.05)] font-semibold'
                  : 'bg-[#F8FAFC] border border-[#E2E8F0] text-[#202939] hover:bg-slate-100 font-medium'
              }`}
            >
              Thông tin chung
            </button>
            {isTrainer && (
              <button
                type="button"
                onClick={() => changeTab('trainer')}
                className={`h-[32px] min-[1680px]:h-[36px] inline-flex items-center px-2.5 min-[1680px]:px-4 rounded-[7px] min-[1680px]:rounded-[8px] text-[12px] min-[1680px]:text-[13px] leading-4 min-[1680px]:leading-5 transition-all cursor-pointer whitespace-nowrap ${
                  activeTab === 'trainer'
                    ? 'bg-[#064343] text-white shadow-[0px_1px_2px_rgba(0,0,0,0.05)] font-semibold'
                    : 'bg-[#F8FAFC] border border-[#E2E8F0] text-[#202939] hover:bg-slate-100 font-medium'
                }`}
              >
                Chuyên môn
              </button>
            )}
            <button
              type="button"
              onClick={() => changeTab('biometrics')}
              className={`h-[32px] min-[1680px]:h-[36px] inline-flex items-center px-2.5 min-[1680px]:px-4 rounded-[7px] min-[1680px]:rounded-[8px] text-[12px] min-[1680px]:text-[13px] leading-4 min-[1680px]:leading-5 transition-all cursor-pointer whitespace-nowrap ${
                activeTab === 'biometrics'
                  ? 'bg-[#064343] text-white shadow-[0px_1px_2px_rgba(0,0,0,0.05)] font-semibold'
                  : 'bg-[#F8FAFC] border border-[#E2E8F0] text-[#202939] hover:bg-slate-100 font-medium'
              }`}
            >
              Sinh trắc học
            </button>
            <button
              type="button"
              onClick={() => changeTab('history')}
              className={`h-[32px] min-[1680px]:h-[36px] inline-flex items-center px-2.5 min-[1680px]:px-4 rounded-[7px] min-[1680px]:rounded-[8px] text-[12px] min-[1680px]:text-[13px] leading-4 min-[1680px]:leading-5 transition-all cursor-pointer whitespace-nowrap ${
                activeTab === 'history'
                  ? 'bg-[#064343] text-white shadow-[0px_1px_2px_rgba(0,0,0,0.05)] font-semibold'
                  : 'bg-[#F8FAFC] border border-[#E2E8F0] text-[#202939] hover:bg-slate-100 font-medium'
              }`}
            >
              Lịch sử check-in
            </button>
          </div>

          <div className="min-h-[32px] min-[1680px]:min-h-[36px] flex flex-wrap items-center gap-x-3.5 min-[1680px]:gap-x-5 gap-y-1.5 text-[12.5px] min-[1680px]:text-[14px] shrink-0">
            <div className="flex items-center gap-1.5 whitespace-nowrap">
              <span className="text-[#64748B] font-medium">Mã nhân viên:</span>
              <span className="font-semibold text-[#064343]">
                {employee.employeeCode || '—'}
              </span>
            </div>

            <div className="hidden sm:block w-[1px] h-3.5 min-[1680px]:h-4 bg-[#E2E8F0]" />

            <div className="flex items-center gap-1.5 whitespace-nowrap">
              <span className="text-[#64748B] font-medium">Chức danh:</span>
              <span className="font-semibold text-[#064343]">
                {formatPosition(currentPosition)}
              </span>
            </div>

            <div className="hidden sm:block w-[1px] h-3.5 min-[1680px]:h-4 bg-[#E2E8F0]" />

            <div className="flex items-center gap-2 whitespace-nowrap">
              <span className="text-[#64748B] font-medium">Trạng thái:</span>
              <Badge variant={isActive ? 'active' : 'discontinued'}>
                {isActive ? 'Đang làm việc' : 'Đã nghỉ việc'}
              </Badge>
            </div>
          </div>
        </div>

        {activeTab === 'general' && (
          <GeneralInfoTab
            employee={employee}
            isEditing={isEditing}
            formData={formData}
            errors={errors}
            onChangeField={changeField}
            onClearFieldError={clearFieldError}
          />
        )}

        {activeTab === 'trainer' && isTrainer && (
          <TrainerProfileTab
            employee={employee}
            isEditing={isEditing}
            formData={formData}
            errors={errors}
            onChangeField={changeField}
            onClearFieldError={clearFieldError}
          />
        )}

        {activeTab === 'biometrics' && (
          <div className="flex-1 flex flex-col space-y-4 min-[1680px]:space-y-6">
            <div className="border-b border-[#F1F5F9] pb-2 min-[1680px]:pb-2.5">
              <h4 className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#011010] tracking-[-0.0074em] uppercase">
                SINH TRẮC HỌC &amp; ĐỊNH DANH TRUY CẬP
              </h4>
            </div>
            {!hasFaceEnrolled && !isFaceLoading ? (
              <div className="flex-1 flex flex-col items-center justify-center">
                <TicketEmptyState
                  illustration="users"
                  size="sm"
                  title="Chưa có dữ liệu sinh trắc học"
                  subtitle="Nhân viên chưa đăng ký khuôn mặt để chấm công tự động."
                />
              </div>
            ) : (
              <DataTable
                columns={[
                  {
                    key: 'stt',
                    header: 'STT',
                    width: 'w-[5%]',
                    render: () => 1,
                  },
                  {
                    key: 'type',
                    header: 'Loại sinh trắc học',
                    width: 'w-[18%]',
                    truncate: true,
                    render: () => <span>Khuôn mặt FaceID</span>,
                  },
                  {
                    key: 'externalFaceId',
                    header: 'Mã định danh',
                    width: 'w-[15%]',
                    truncate: true,
                    render: () =>
                      faceDetail?.externalFaceId ? (
                        <span
                          className="text-[12.5px] min-[1680px]:text-[14px] font-normal text-[#202939] truncate block"
                          title={faceDetail.externalFaceId}
                        >
                          {faceDetail.externalFaceId}
                        </span>
                      ) : (
                        <span className="text-[#9EA5C0]">—</span>
                      ),
                  },
                  {
                    key: 'provider',
                    header: 'Hệ thống',
                    width: 'w-[11%]',
                    truncate: true,
                    render: () =>
                      faceDetail?.provider === 'FACE_PLUS_PLUS'
                        ? 'Face++ AI'
                        : faceDetail?.provider || 'Face++ AI',
                  },
                  {
                    key: 'enrolledByName',
                    header: 'Người đăng ký',
                    width: 'w-[14%]',
                    truncate: true,
                    render: () => faceDetail?.enrolledByName || 'Hệ thống',
                  },
                  {
                    key: 'enrolledAt',
                    header: 'Ngày đăng ký',
                    width: 'w-[13%]',
                    className: 'whitespace-nowrap',
                    render: () =>
                      faceDetail?.enrolledAt ? formatDateTime(faceDetail.enrolledAt) : '—',
                  },
                  {
                    key: 'updatedAt',
                    header: 'Cập nhật gần nhất',
                    width: 'w-[13%]',
                    className: 'whitespace-nowrap',
                    render: () =>
                      faceDetail?.updatedAt
                        ? formatDateTime(faceDetail.updatedAt)
                        : faceDetail?.enrolledAt
                        ? formatDateTime(faceDetail.enrolledAt)
                        : '—',
                  },
                  {
                    key: 'status',
                    header: 'Tình trạng',
                    width: 'w-[11%]',
                    render: () => {
                      const isActiveFace = (faceDetail?.status || 'ACTIVE').toUpperCase() === 'ACTIVE';
                      return (
                        <span
                          className={`inline-flex items-center gap-1.5 min-[1680px]:gap-2 max-w-full overflow-hidden text-[12.5px] min-[1680px]:text-[13.5px] font-medium whitespace-nowrap ${
                            isActiveFace ? 'text-[#064343]' : 'text-[#F97316]'
                          }`}
                          title={isActiveFace ? 'Đang hoạt động' : 'Ngưng hoạt động'}
                        >
                          <span
                            className={`w-2 h-2 min-[1680px]:w-2.5 min-[1680px]:h-2.5 rounded-full shrink-0 ${
                              isActiveFace ? 'bg-[#064343]' : 'bg-[#F97316]'
                            }`}
                          />
                          <span className="truncate min-w-0 flex-1">{isActiveFace ? 'Đang hoạt động' : 'Ngưng hoạt động'}</span>
                        </span>
                      );
                    },
                  },
                ] satisfies ColumnDef<{ id: string }>[]}
                data={[{ id: employee.id }]}
                keyExtractor={(item) => item.id}
                isLoading={isFaceLoading}
              />
            )}
          </div>
        )}

        {activeTab === 'history' && <HistoryTab employeeId={employee.id} />}
      </div>

      <EmployeeFaceScanSlidePanel
        isOpen={isFacePanelOpen}
        onClose={() => setIsFacePanelOpen(false)}
        isUpdate={hasFaceEnrolled}
        employee={
          employee
            ? {
                id: employee.id,
                employeeCode: employee.employeeCode,
                fullName: employee.fullName,
              }
            : null
        }
        onSuccess={() => {
          queryClient.invalidateQueries({ queryKey: ['admin-employee', employeeId] });
          queryClient.invalidateQueries({ queryKey: ['admin-employee-face', employeeId] });
          queryClient.invalidateQueries({ queryKey: ['employees'] });
          showToast(
            'success',
            hasFaceEnrolled
              ? 'Cập nhật khuôn mặt (FaceID) thành công'
              : 'Đăng ký khuôn mặt (FaceID) thành công'
          );
        }}
      />
    </div>
  );
}

export default EmployeeDetailPage;
