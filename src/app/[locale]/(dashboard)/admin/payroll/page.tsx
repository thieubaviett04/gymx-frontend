'use client';

import React, { useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Alert, ConfirmDialog } from '@/components/ui';
import { payrollPeriodService } from '@/lib/api';
import { parsePayrollPeriodBackendError } from '@/lib/utils/error-helper';
import { formatVND } from '@/lib/utils/formatters';
import { ConnectionErrorState } from '@/components/shared';
import type {
  PayrollPeriodDetailDto,
  PayrollPeriodStatus,
  PayrollPeriodSummaryDto,
  PayslipSummaryDto,
  TargetRole,
} from '@/types/payroll';
import {
  PayrollTopBar,
  AttendanceToolbar,
  AttendanceTable,
  PeriodToolbar,
  PeriodListView,
  PeriodDetailView,
  PayslipDetailModal,
  PayrollPagination,
} from '@/components/admin/payroll/periods';

export default function AdminPayrollPage() {
  const queryClient = useQueryClient();
  const today = new Date();

  const [activeTab, setActiveTab] = useState<'attendance' | 'periods'>('attendance');
  const [selectedMonth, setSelectedMonth] = useState(today.getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState(today.getFullYear());

  const [search, setSearch] = useState('');
  const [role, setRole] = useState<TargetRole | 'ALL'>('ALL');
  const [pageIndex, setPageIndex] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [periodYear, setPeriodYear] = useState(today.getFullYear());
  const [periodStatusFilter, setPeriodStatusFilter] = useState<PayrollPeriodStatus | 'ALL'>('ALL');
  const [periodPageIndex, setPeriodPageIndex] = useState(1);
  const [periodPageSize, setPeriodPageSize] = useState(10);

  const [selectedPeriodDetail, setSelectedPeriodDetail] = useState<PayrollPeriodDetailDto | null>(null);
  const [activePayslip, setActivePayslip] = useState<PayslipSummaryDto | null>(null);
  const [isLockConfirmOpen, setIsLockConfirmOpen] = useState(false);
  const [unlockTargetPeriod, setUnlockTargetPeriod] = useState<{ id: string; periodStart: string } | null>(null);
  const [isCalculateConfirmOpen, setIsCalculateConfirmOpen] = useState(false);

  const [toast, setToast] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const showToast = (type: 'success' | 'error', message: string) => {
    setToast({ type, message });
    setTimeout(() => {
      setToast(null);
    }, 4000);
  };

  const {
    data: periodsData,
    isLoading: isLoadingPeriods,
    isError: isErrorPeriods,
    error: errorPeriods,
    refetch: refetchPeriods,
  } = useQuery({
    queryKey: ['admin-payroll-periods', { year: periodYear, status: periodStatusFilter, pageIndex: periodPageIndex, pageSize: periodPageSize }],
    queryFn: async () => {
      const res = await payrollPeriodService.getPeriods({
        year: periodYear,
        status: periodStatusFilter !== 'ALL' ? periodStatusFilter : undefined,
        pageIndex: periodPageIndex,
        pageSize: periodPageSize,
      });
      return res.data;
    },
  });

  const {
    data: attendanceSummary,
    isLoading: isLoadingCurrentPeriod,
    isError: isErrorCurrentPeriod,
    error: errorCurrentPeriod,
    refetch: refetchCurrentPeriod,
  } = useQuery({
    queryKey: ['admin-payroll-current-month', { month: selectedMonth, year: selectedYear }],
    queryFn: async () => {
      const res = await payrollPeriodService.getAttendanceSummary(selectedMonth, selectedYear);
      return res.data;
    },
  });

  const calculateMutation = useMutation({
    mutationFn: (payload: { month: number; year: number }) =>
      payrollPeriodService.calculate(payload),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['admin-payroll-periods'] });
      queryClient.invalidateQueries({ queryKey: ['admin-payroll-current-month'] });
      showToast('success', `Đã tạo bảng lương Tháng ${selectedMonth}/${selectedYear} thành công.`);
      setIsCalculateConfirmOpen(false);
      if (res?.data) {
        setSelectedPeriodDetail(res.data);
        setActiveTab('periods');
      }
    },
    onError: (err) => {
      const { generalError } = parsePayrollPeriodBackendError(err);
      showToast('error', generalError);
      setIsCalculateConfirmOpen(false);
    },
  });

  const lockMutation = useMutation({
    mutationFn: (id: string) => payrollPeriodService.lockPeriod(id),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['admin-payroll-periods'] });
      queryClient.invalidateQueries({ queryKey: ['admin-payroll-current-month'] });
      queryClient.invalidateQueries({ queryKey: ['admin-expenses'] });
      showToast('success', 'Đã khóa kỳ lương và đóng sổ kế toán thành công.');
      setIsLockConfirmOpen(false);
      if (res?.data) {
        setSelectedPeriodDetail(res.data);
      }
    },
    onError: (err) => {
      const { generalError } = parsePayrollPeriodBackendError(err);
      showToast('error', generalError);
      setIsLockConfirmOpen(false);
    },
  });

  const unlockMutation = useMutation({
    mutationFn: (id: string) => payrollPeriodService.unlockPeriod(id),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['admin-payroll-periods'] });
      queryClient.invalidateQueries({ queryKey: ['admin-payroll-current-month'] });
      queryClient.invalidateQueries({ queryKey: ['admin-payroll-bonuses'] });
      queryClient.invalidateQueries({ queryKey: ['admin-kpi-progress'] });
      queryClient.invalidateQueries({ queryKey: ['admin-expenses'] });
      showToast('success', 'Đã mở khóa kỳ lương. Bạn có thể điều chỉnh dữ liệu và tính lại bảng lương.');
      setUnlockTargetPeriod(null);
      if (res?.data && selectedPeriodDetail?.id === res.data.id) {
        setSelectedPeriodDetail(res.data);
      }
    },
    onError: (err) => {
      const { generalError } = parsePayrollPeriodBackendError(err);
      showToast('error', generalError);
      setUnlockTargetPeriod(null);
    },
  });

  const handleExportExcel = () => {
    showToast('success', 'Đang tạo và tải tệp Excel dữ liệu...');
  };

  const handleViewPeriodDetail = async (periodSummary: PayrollPeriodSummaryDto) => {
    try {
      const res = await payrollPeriodService.getPeriodById(periodSummary.id);
      setSelectedPeriodDetail(res.data);
      setActiveTab('periods');
    } catch {
      showToast('error', 'Không thể tải chi tiết kỳ lương.');
    }
  };

  const activePeriod = selectedPeriodDetail;
  const currentPeriodStatus = selectedPeriodDetail
    ? selectedPeriodDetail.status
    : attendanceSummary?.periodStatus ?? null;

  const currentUnlockablePeriod: { id: string; periodStart: string } | null = selectedPeriodDetail
    ? { id: selectedPeriodDetail.id, periodStart: selectedPeriodDetail.periodStart }
    : attendanceSummary?.periodId
      ? {
          id: attendanceSummary.periodId,
          periodStart: `${selectedYear}-${String(selectedMonth).padStart(2, '0')}-01`,
        }
      : null;

  const formatPeriodLabel = (period?: { periodStart: string } | null) => {
    if (!period?.periodStart) return `Tháng ${selectedMonth}/${selectedYear}`;
    const d = new Date(period.periodStart);
    return `Tháng ${d.getMonth() + 1}/${d.getFullYear()}`;
  };

  const filteredAttendanceItems = (attendanceSummary?.items || []).filter((item) => {
    const matchSearch = search.trim()
      ? item.employeeName.toLowerCase().includes(search.toLowerCase()) ||
        item.employeeCode.toLowerCase().includes(search.toLowerCase())
      : true;
    const matchRole = role !== 'ALL' ? item.position === role : true;
    return matchSearch && matchRole;
  });

  const paginatedAttendanceItems = useMemo(() => {
    const start = (pageIndex - 1) * pageSize;
    return filteredAttendanceItems.slice(start, start + pageSize);
  }, [filteredAttendanceItems, pageIndex, pageSize]);

  const filteredPeriodItems = useMemo(() => {
    const items = periodsData?.items || [];
    return items.filter((p) => {
      if (periodStatusFilter === 'ALL') return true;
      if (periodStatusFilter === 'CONFIRMED' || periodStatusFilter === 'LOCKED') {
        return p.status === 'CONFIRMED' || p.status === 'LOCKED';
      }
      return p.status === periodStatusFilter;
    });
  }, [periodsData?.items, periodStatusFilter]);

  return (
    <div className="w-full flex-1 flex flex-col space-y-4 min-[1680px]:space-y-7">
      {toast && (
        <div className="fixed top-3.5 md:top-4 left-1/2 lg:left-[calc(50%+130px)] -translate-x-1/2 z-[100] max-w-[90vw] md:max-w-[620px] w-auto pointer-events-auto animate-in fade-in slide-in-from-top-3 duration-200">
          <Alert
            size="sm"
            variant={toast.type === 'success' ? 'success' : 'danger'}
            onClose={() => setToast(null)}
            className="w-auto min-w-[280px] max-w-[90vw] md:max-w-[620px] shadow-[0px_8px_24px_rgba(0,0,0,0.15)] border border-[#E5E5E5] bg-white pr-3"
          >
            <p className="text-[13px] font-normal text-[#202939] leading-snug break-words">
              {toast.message}
            </p>
          </Alert>
        </div>
      )}

      <PayrollTopBar
        activeTab={activeTab}
        onTabChange={(tab) => {
          setActiveTab(tab);
          setSelectedPeriodDetail(null);
        }}
        selectedMonth={selectedMonth}
        selectedYear={selectedYear}
        periodStatus={currentPeriodStatus}
        isCalculating={calculateMutation.isPending}
        isLocking={lockMutation.isPending}
        isUnlocking={unlockMutation.isPending}
        onCalculate={() => setIsCalculateConfirmOpen(true)}
        onLockPeriod={() => setIsLockConfirmOpen(true)}
        onUnlockPeriod={currentUnlockablePeriod ? () => setUnlockTargetPeriod(currentUnlockablePeriod) : undefined}
        onExportExcel={handleExportExcel}
        isInDetailMode={Boolean(selectedPeriodDetail)}
        stats={
          selectedPeriodDetail
            ? [
                {
                  label: formatPeriodLabel(selectedPeriodDetail),
                  value: `${selectedPeriodDetail.totalEmployees ?? selectedPeriodDetail.payslips?.length ?? 0} NV`,
                  tone: 'primary',
                },
                {
                  label: 'Quỹ lương',
                  value: formatVND(selectedPeriodDetail.totalSalary ?? 0),
                  tone: 'primary',
                },
              ]
            : [
                {
                  label: `Kỳ ${selectedMonth}/${selectedYear}`,
                  value:
                    attendanceSummary && attendanceSummary.totalEmployees > 0
                      ? `${attendanceSummary.totalEmployees} NV`
                      : 'Chưa phát sinh',
                  tone: attendanceSummary && attendanceSummary.totalEmployees > 0 ? 'primary' : 'default',
                },
                ...(attendanceSummary && attendanceSummary.totalSalary > 0
                  ? [
                      {
                        label: attendanceSummary.isLive ? 'Tạm tính' : 'Quỹ lương',
                        value: formatVND(attendanceSummary.totalSalary),
                        tone: 'primary' as const,
                      },
                    ]
                  : []),
              ]
        }
      />

      {activeTab === 'attendance' && (
        <div className="bg-white rounded-[8px] border border-[#E2E8F0] px-4 sm:px-5 min-[1680px]:px-6 pt-4 sm:pt-5 min-[1680px]:pt-6 pb-4 sm:pb-5 min-[1680px]:pb-6 shadow-xs flex-1 flex flex-col justify-between relative overflow-hidden">
          <div className="flex-1 flex flex-col justify-between space-y-4 min-[1680px]:space-y-6">
            <div className="space-y-4 min-[1680px]:space-y-6 flex-1 flex flex-col">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 min-[1680px]:gap-4 pb-0.5 min-[1680px]:pb-1 shrink-0">
                <div>
                  <div className="relative flex items-center min-h-[24px] min-[1680px]:min-h-[28px]">
                    <span className="absolute -left-4 sm:-left-5 min-[1680px]:-left-6 top-1/2 -translate-y-1/2 w-[4px] h-5 min-[1680px]:h-6 bg-[#064343] rounded-none pointer-events-none" />
                    <h2 className="text-[17px] min-[1680px]:text-[20px] font-bold text-[#011010] leading-none tracking-[-0.025em]">
                      Bảng chấm công
                    </h2>
                  </div>
                  <p className="text-[12.5px] min-[1680px]:text-[13px] text-[#64748B] mt-1 min-[1680px]:mt-1.5 font-normal">
                    Dữ liệu ngày công, ca trực, buổi dạy PT và khấu trừ vi phạm thực tế trong tháng
                  </p>
                </div>

                <AttendanceToolbar
                  month={selectedMonth}
                  year={selectedYear}
                  onMonthChange={(m) => {
                    setSelectedMonth(m);
                    setPageIndex(1);
                  }}
                  onYearChange={(y) => {
                    setSelectedYear(y);
                    setPageIndex(1);
                  }}
                  search={search}
                  onSearchChange={(s) => {
                    setSearch(s);
                    setPageIndex(1);
                  }}
                  role={role}
                  onRoleChange={(r) => {
                    setRole(r);
                    setPageIndex(1);
                  }}
                />
              </div>

              <div className="flex-1 flex flex-col">
                {isErrorCurrentPeriod ? (
                  <ConnectionErrorState
                    error={errorCurrentPeriod}
                    resourceLabel="bảng tổng hợp công & doanh số"
                    onRetry={() => refetchCurrentPeriod()}
                  />
                ) : (
                  <AttendanceTable
                    items={paginatedAttendanceItems}
                    isLoading={isLoadingCurrentPeriod}
                    pageIndex={pageIndex}
                    pageSize={pageSize}
                    onClearFilter={
                      search || role !== 'ALL'
                        ? () => {
                            setSearch('');
                            setRole('ALL');
                            setPageIndex(1);
                          }
                        : undefined
                    }
                    onViewPayslip={(payslip) => setActivePayslip(payslip)}
                  />
                )}
              </div>
            </div>

            {!isErrorCurrentPeriod && (
              <PayrollPagination
                pageIndex={pageIndex}
                pageSize={pageSize}
                totalCount={filteredAttendanceItems.length}
                totalPages={Math.ceil(filteredAttendanceItems.length / pageSize) || 1}
                hasPreviousPage={pageIndex > 1}
                hasNextPage={pageIndex * pageSize < filteredAttendanceItems.length}
                onPageChange={(p) => setPageIndex(p)}
                onPageSizeChange={(sz) => {
                  setPageSize(sz);
                  setPageIndex(1);
                }}
                itemUnit="nhân viên"
              />
            )}
          </div>
        </div>
      )}

      {activeTab === 'periods' && selectedPeriodDetail ? (
        <PeriodDetailView
          period={selectedPeriodDetail}
          onBack={() => setSelectedPeriodDetail(null)}
          onLockPeriod={() => setIsLockConfirmOpen(true)}
          onExportExcel={handleExportExcel}
          onViewPayslip={(payslip) => setActivePayslip(payslip)}
          isLocking={lockMutation.isPending}
        />
      ) : activeTab === 'periods' && (
        <div className="bg-white rounded-[8px] border border-[#E2E8F0] px-4 sm:px-5 min-[1680px]:px-6 pt-4 sm:pt-5 min-[1680px]:pt-6 pb-4 sm:pb-5 min-[1680px]:pb-6 shadow-xs flex-1 flex flex-col justify-between relative overflow-hidden">
          {isErrorPeriods ? (
            <ConnectionErrorState
              error={errorPeriods}
              resourceLabel="danh sách kỳ lương"
              onRetry={() => refetchPeriods()}
            />
          ) : (
            <div className="flex-1 flex flex-col justify-between space-y-4 min-[1680px]:space-y-6">
              <div className="space-y-4 min-[1680px]:space-y-6 flex-1 flex flex-col">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 min-[1680px]:gap-4 pb-0.5 min-[1680px]:pb-1 shrink-0">
                  <div>
                    <div className="relative flex items-center min-h-[24px] min-[1680px]:min-h-[28px]">
                      <span className="absolute -left-4 sm:-left-5 min-[1680px]:-left-6 top-1/2 -translate-y-1/2 w-[4px] h-5 min-[1680px]:h-6 bg-[#064343] rounded-none pointer-events-none" />
                      <h2 className="text-[17px] min-[1680px]:text-[20px] font-bold text-[#011010] leading-none tracking-[-0.025em]">
                        Danh sách các kỳ tính lương
                      </h2>
                    </div>
                    <p className="text-[12.5px] min-[1680px]:text-[13px] text-[#64748B] mt-1 min-[1680px]:mt-1.5 font-normal">
                      Lịch sử các kỳ tính lương, tổng quỹ lương thực chi và trạng thái khóa sổ kế toán
                    </p>
                  </div>

                  <PeriodToolbar
                    year={periodYear}
                    onYearChange={(y) => {
                      setPeriodYear(y);
                      setPeriodPageIndex(1);
                    }}
                    status={periodStatusFilter}
                    onStatusChange={(st) => {
                      setPeriodStatusFilter(st);
                      setPeriodPageIndex(1);
                    }}
                  />
                </div>

                <div className="flex-1 flex flex-col">
                  <PeriodListView
                    items={filteredPeriodItems}
                    isLoading={isLoadingPeriods}
                    pageIndex={periodPageIndex}
                    pageSize={periodPageSize}
                    onClearFilter={
                      periodStatusFilter !== 'ALL' || periodYear !== today.getFullYear()
                        ? () => {
                            setPeriodYear(today.getFullYear());
                            setPeriodStatusFilter('ALL');
                            setPeriodPageIndex(1);
                          }
                        : undefined
                    }
                    onViewDetail={handleViewPeriodDetail}
                    onUnlockPeriod={(period) => setUnlockTargetPeriod(period)}
                  />
                </div>
              </div>

              <PayrollPagination
                pageIndex={periodPageIndex}
                pageSize={periodPageSize}
                totalCount={periodsData?.totalCount || filteredPeriodItems.length}
                totalPages={periodsData?.totalPages || Math.ceil(filteredPeriodItems.length / periodPageSize) || 1}
                hasPreviousPage={periodPageIndex > 1}
                hasNextPage={periodPageIndex * periodPageSize < (periodsData?.totalCount || filteredPeriodItems.length)}
                onPageChange={(p) => setPeriodPageIndex(p)}
                onPageSizeChange={(sz) => {
                  setPeriodPageSize(sz);
                  setPeriodPageIndex(1);
                }}
                itemUnit="kỳ lương"
              />
            </div>
          )}
        </div>
      )}

      <PayslipDetailModal
        isOpen={Boolean(activePayslip)}
        onClose={() => setActivePayslip(null)}
        payslip={activePayslip}
        periodMonth={selectedMonth}
        periodYear={selectedYear}
      />

      <ConfirmDialog
        isOpen={isCalculateConfirmOpen}
        size="md"
        type="warning"
        onClose={() => setIsCalculateConfirmOpen(false)}
        onConfirm={() => {
          calculateMutation.mutate({
            month: selectedMonth,
            year: selectedYear,
          });
        }}
        title="Xác nhận tính toán bảng lương?"
        description={`Hệ thống sẽ tổng hợp số liệu chấm công, buổi dạy PT, hoa hồng và phạt của Tháng ${selectedMonth}/${selectedYear} để lập bảng lương. Bạn có chắc chắn muốn thực hiện?`}
        confirmText="Xác nhận tính"
        cancelText="Hủy bỏ"
        isLoading={calculateMutation.isPending}
      />

      <ConfirmDialog
        isOpen={isLockConfirmOpen}
        size="md"
        type="warning"
        onClose={() => setIsLockConfirmOpen(false)}
        onConfirm={() => {
          if (activePeriod) {
            lockMutation.mutate(activePeriod.id);
          }
        }}
        title="Xác nhận khóa kỳ lương?"
        description={`Sau khi khóa kỳ lương ${formatPeriodLabel(activePeriod)}, phiếu lương sẽ được chốt chính thức để chi trả, tự động ghi nhận phiếu chi lương và tạm khóa chỉnh sửa thưởng/vi phạm trong kỳ. Bạn có chắc chắn muốn khóa sổ?`}
        confirmText="Xác nhận khóa"
        cancelText="Hủy bỏ"
        isLoading={lockMutation.isPending}
      />

      <ConfirmDialog
        isOpen={Boolean(unlockTargetPeriod)}
        size="md"
        type="warning"
        onClose={() => setUnlockTargetPeriod(null)}
        onConfirm={() => {
          if (unlockTargetPeriod) {
            unlockMutation.mutate(unlockTargetPeriod.id);
          }
        }}
        title="Xác nhận mở khóa kỳ lương?"
        description={`Kỳ lương ${formatPeriodLabel(unlockTargetPeriod)} sẽ được mở lại trạng thái Đã tính để bạn điều chỉnh khen thưởng, vi phạm hoặc tính lại bảng lương. Phiếu chi lương tự động của kỳ này (nếu có) sẽ được hủy để tránh trùng chi phí.`}
        confirmText="Mở khóa kỳ lương"
        cancelText="Hủy bỏ"
        isLoading={unlockMutation.isPending}
      />
    </div>
  );
}
