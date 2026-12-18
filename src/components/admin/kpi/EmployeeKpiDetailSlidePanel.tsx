'use client';

import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { X, Loader2, Dumbbell, UserCheck } from 'lucide-react';
import { Badge, DataTable, InfoItem, RewardGiftIcon, Tabs, type ColumnDef, type TabItem } from '@/components/ui';
import { EmptyState } from '@/components/shared';
import { useRouter } from '@/i18n/routing';
import { formatVND, formatDate } from '@/lib/utils/formatters';
import { kpiService } from '@/lib/api/modules/kpiService';
import type { EmployeeKpiDetail } from '@/types/kpi';

interface EmployeeKpiDetailSlidePanelProps {
  isOpen: boolean;
  onClose: () => void;
  kpiId: string | null;
  queryKeyPrefix?: string;
  fetchDetailFn?: (id: string) => Promise<EmployeeKpiDetail | null>;
  hideRewardAction?: boolean;
}

type DetailTabId = 'general' | 'metrics';

interface KpiMetricRow {
  id: string;
  label: string;
  target: string;
  actual: string;
  progress: number;
}

const DETAIL_TABS: TabItem<DetailTabId>[] = [
  { id: 'general', label: 'Thông tin chung' },
  { id: 'metrics', label: 'Chỉ số nghiệm thu' },
];

function getKpiGrade(overallProgress: number): string {
  if (overallProgress >= 100) return 'Loại A';
  if (overallProgress >= 80) return 'Loại B';
  if (overallProgress >= 65) return 'Loại C';
  return 'Loại D';
}

function formatProgressPercent(value: number): string {
  const capped = Math.min(Math.max(value, 0), 100);
  return capped >= 100 ? '100%' : `${capped.toFixed(1)}%`;
}

export function EmployeeKpiDetailSlidePanel({
  isOpen,
  onClose,
  kpiId,
  queryKeyPrefix = 'admin-employee-kpi-detail',
  fetchDetailFn,
  hideRewardAction = false,
}: EmployeeKpiDetailSlidePanelProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<DetailTabId>('general');
  const [lastKpiId, setLastKpiId] = useState<string | null>(kpiId);

  if (kpiId !== lastKpiId) {
    setLastKpiId(kpiId);
    setActiveTab('general');
  }

  const { data: detailData, isLoading } = useQuery({
    queryKey: [queryKeyPrefix, kpiId],
    queryFn: async () => {
      if (!kpiId) return null;
      if (fetchDetailFn) return await fetchDetailFn(kpiId);
      const res = await kpiService.getEmployeeKpiById(kpiId);
      return res.data as EmployeeKpiDetail;
    },
    enabled: isOpen && !!kpiId,
    staleTime: 30000,
  });

  if (!isOpen || !kpiId) return null;

  const detail = detailData;
  const isTrainer = detail?.position === 'TRAINER';
  const isAchieved = detail?.status === 'ACHIEVED';
  const roleName = isTrainer ? 'Huấn luyện viên' : 'Lễ tân';
  const hasNote = Boolean(detail?.note && detail.note.trim().length > 0);

  const metricRows: KpiMetricRow[] = detail
    ? [
        {
          id: 'revenue',
          label: 'Doanh thu',
          target: detail.targetRevenue > 0 ? formatVND(detail.targetRevenue) : '—',
          actual: formatVND(detail.actualRevenue ?? 0),
          progress: detail.revenueProgress ?? 0,
        },
        ...(isTrainer
          ? [
              {
                id: 'pt-sessions',
                label: 'Buổi dạy PT',
                target:
                  detail.targetPtSessions && detail.targetPtSessions > 0
                    ? `${detail.targetPtSessions} buổi`
                    : '—',
                actual: `${detail.actualPtSessions ?? 0} buổi`,
                progress: detail.sessionProgress ?? 0,
              },
            ]
          : [
              {
                id: 'new-members',
                label: 'Hội viên mới',
                target:
                  detail.targetNewMembers && detail.targetNewMembers > 0
                    ? `${detail.targetNewMembers} hội viên`
                    : '—',
                actual: `${detail.actualNewMembers ?? 0} hội viên`,
                progress:
                  detail.targetNewMembers && detail.targetNewMembers > 0
                    ? Math.min(((detail.actualNewMembers ?? 0) / detail.targetNewMembers) * 100, 100)
                    : 0,
              },
            ]),
      ]
    : [];

  const metricColumns: ColumnDef<KpiMetricRow>[] = [
    {
      key: 'label',
      header: 'Hạng mục',
      width: 'w-[28%]',
      render: (row) => <span className="font-normal text-[#202939]">{row.label}</span>,
    },
    {
      key: 'target',
      header: 'Chỉ tiêu',
      width: 'w-[28%]',
      className: 'whitespace-nowrap',
      render: (row) => <span className="font-normal text-[#64748B]">{row.target}</span>,
    },
    {
      key: 'actual',
      header: 'Thực đạt',
      width: 'w-[28%]',
      className: 'whitespace-nowrap',
      render: (row) => <span className="font-normal text-[#202939]">{row.actual}</span>,
    },
    {
      key: 'progress',
      header: 'Hoàn thành',
      width: 'w-[16%]',
      className: 'whitespace-nowrap',
      render: (row) => (
        <span className="font-normal text-[#064343]">{formatProgressPercent(row.progress)}</span>
      ),
    },
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Chi tiết tiến độ KPI"
      className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-[1px] animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:w-[620px] min-[1680px]:w-[700px] max-w-full bg-white h-full shadow-[0px_25px_50px_-12px_rgba(0,0,0,0.25)] border-l border-[#E2E8F0] flex flex-col overflow-hidden animate-in slide-in-from-right duration-300"
      >
        <div className="pt-4 pb-3 min-[1680px]:pt-6 min-[1680px]:pb-4 pr-5 min-[1680px]:pr-6 pl-0 flex items-center justify-between shrink-0 bg-white border-b border-[#F1F5F9]">
          <div className="flex items-center h-[24px] min-[1680px]:h-[28px] border-l-[4px] border-[#064343] pl-4 min-[1680px]:pl-5 min-w-0">
            <h2 className="text-[17px] min-[1680px]:text-[22px] font-bold text-[#011010] leading-none tracking-[-0.025em]">
              Chi tiết tiến độ KPI
            </h2>
          </div>

          <div className="flex items-center gap-3 sm:gap-4 shrink-0">
            <div className="flex items-center gap-2">
              <span className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#64748B] hidden sm:inline">Trạng thái:</span>
              <Badge variant={isAchieved ? 'active' : 'inactive'}>
                {isAchieved ? 'Đạt chỉ tiêu' : 'Đang áp dụng'}
              </Badge>
            </div>

            <div className="w-[1px] h-4 bg-[#E2E8F0]" />

            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-full bg-[#F5F5F5] hover:bg-[#E5E5E5] text-[#525252] flex items-center justify-center transition-colors cursor-pointer ml-1"
              aria-label="Đóng"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="px-4 sm:px-5 min-[1680px]:px-6 py-3 min-[1680px]:py-5 shrink-0 bg-white">
          <Tabs
            tabs={DETAIL_TABS}
            activeTab={activeTab}
            onChange={(tab) => setActiveTab(tab)}
            tabClassName="px-3.5 min-[1680px]:px-4 py-1.5 min-[1680px]:py-2 text-[12.5px] min-[1680px]:text-[13px] font-medium whitespace-nowrap"
            className="gap-2"
          />
        </div>

        {isLoading ? (
          <div className="flex-1 flex flex-col items-center justify-center gap-3">
            <Loader2 className="w-7 h-7 min-[1680px]:w-8 min-[1680px]:h-8 text-[#064343] animate-spin" />
            <p className="text-[13px] min-[1680px]:text-[14px] text-[#64748B]">Đang tải chi tiết tiến độ...</p>
          </div>
        ) : !detail ? (
          <div className="flex-1 flex items-center justify-center text-[13px] min-[1680px]:text-[14px] text-[#64748B]">
            Không tìm thấy thông tin tiến độ KPI.
          </div>
        ) : activeTab === 'general' ? (
          <div className="flex-1 overflow-y-auto px-4 sm:px-5 min-[1680px]:px-6 pt-1 pb-6 min-[1680px]:pb-8 space-y-5 min-[1680px]:space-y-8">
            <div className="bg-white rounded-xl">
              <div className="border-b border-[#F1F5F9] pb-1.5 min-[1680px]:pb-2 mb-3.5 min-[1680px]:mb-4">
                <h4 className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#011010] tracking-[-0.0074em] uppercase">
                  THÔNG TIN NHÂN VIÊN
                </h4>
              </div>

              <div className="px-2 sm:px-4 min-[1680px]:px-5 grid grid-cols-1 sm:grid-cols-3 gap-x-5 min-[1680px]:gap-x-8 gap-y-4 min-[1680px]:gap-y-6">
                <InfoItem label="Mã NV" value={detail.employeeCode} isHighlight />
                <InfoItem label="Họ và tên" value={detail.fullName} />
                <InfoItem label="Vai trò" value={roleName} />
              </div>
            </div>

            <div className="bg-white rounded-xl">
              <div className="border-b border-[#F1F5F9] pb-1.5 min-[1680px]:pb-2 mb-3.5 min-[1680px]:mb-4">
                <h4 className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#011010] tracking-[-0.0074em] uppercase">
                  THÔNG TIN KỲ KPI
                </h4>
              </div>

              <div className="px-2 sm:px-4 min-[1680px]:px-5 grid grid-cols-1 sm:grid-cols-3 gap-x-5 min-[1680px]:gap-x-8 gap-y-4 min-[1680px]:gap-y-6">
                <InfoItem label="Mẫu KPI áp dụng" value={detail.templateName} />
                <InfoItem
                  label="Kỳ đánh giá"
                  value={`Tháng ${detail.month}/${detail.year}`}
                />
                <InfoItem
                  label="Ngày giao chỉ tiêu"
                  value={formatDate(detail.assignedAt)}
                />
                <InfoItem
                  label="Thưởng chỉ tiêu"
                  value={
                    detail.targetBonusAmount > 0
                      ? `+${formatVND(detail.targetBonusAmount)}`
                      : '—'
                  }
                  isHighlight={isAchieved}
                />
                <InfoItem
                  label="Xếp loại"
                  value={getKpiGrade(detail.overallProgress)}
                />
                <InfoItem
                  label="Tổng tiến độ"
                  value={formatProgressPercent(detail.overallProgress)}
                  isHighlight
                />
              </div>
            </div>

            <div className="bg-white rounded-xl">
              <div className="border-b border-[#F1F5F9] pb-1.5 min-[1680px]:pb-2 mb-3.5 min-[1680px]:mb-4">
                <h4 className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#011010] tracking-[-0.0074em] uppercase">
                  GHI CHÚ
                </h4>
              </div>

              {hasNote ? (
                <div className="px-2 sm:px-4 min-[1680px]:px-5">
                  <p className="text-[13px] min-[1680px]:text-[14px] text-[#011010] leading-relaxed whitespace-pre-wrap break-words">
                    {detail.note}
                  </p>
                </div>
              ) : (
                <EmptyState
                  illustration="clipboard"
                  size="sm"
                  title="Chưa có ghi chú"
                  description="Chưa có ghi chú đánh giá nào cho kỳ KPI này."
                />
              )}
            </div>
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto px-4 sm:px-5 min-[1680px]:px-6 pt-1 pb-6 min-[1680px]:pb-8 space-y-5 min-[1680px]:space-y-8">
            <div className="bg-white rounded-xl space-y-4">
              <div className="border-b border-[#F1F5F9] pb-1.5 min-[1680px]:pb-2">
                <h4 className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#011010] tracking-[-0.0074em] uppercase">
                  BẢNG SỐ LIỆU NGHIỆM THU
                </h4>
              </div>

              <DataTable
                data={metricRows}
                columns={metricColumns}
                keyExtractor={(row) => row.id}
                rowHeightClass="h-[37px] min-[1680px]:h-[43px]"
                tableClassName="w-full min-w-[460px] sm:min-w-full"
                maxHeightClassName="max-h-none"
              />
            </div>

            {detail.completedPtSessionsList && detail.completedPtSessionsList.length > 0 && (
              <div className="bg-white rounded-xl">
                <div className="border-b border-[#F1F5F9] pb-1.5 min-[1680px]:pb-2 mb-3.5 min-[1680px]:mb-4">
                  <h4 className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#011010] tracking-[-0.0074em] uppercase flex items-center gap-2">
                    <Dumbbell className="w-4 h-4 text-[#064343]" />
                    <span>DANH SÁCH BUỔI DẠY PT</span>
                  </h4>
                </div>

                <DataTable
                  data={detail.completedPtSessionsList}
                  keyExtractor={(session, idx) => session.sessionId || idx}
                  rowHeightClass="h-[37px] min-[1680px]:h-[43px]"
                  tableClassName="w-full min-w-[460px] sm:min-w-full"
                  maxHeightClassName="max-h-[240px]"
                  columns={[
                    {
                      key: 'memberName',
                      header: 'Hội viên',
                      width: 'w-[36%]',
                      truncate: true,
                    },
                    {
                      key: 'packageTitle',
                      header: 'Gói tập',
                      width: 'w-[38%]',
                      truncate: true,
                      render: (session) => session.packageTitle || 'Gói PT cá nhân',
                    },
                    {
                      key: 'completedAt',
                      header: 'Thời gian hoàn thành',
                      width: 'w-[26%]',
                      align: 'right',
                      render: (session) => (
                        <span className="text-[#64748B]">{formatDate(session.completedAt)}</span>
                      ),
                    },
                  ] as ColumnDef<NonNullable<EmployeeKpiDetail['completedPtSessionsList']>[number]>[]}
                />
              </div>
            )}

            {detail.achievedOrdersList && detail.achievedOrdersList.length > 0 && (
              <div className="bg-white rounded-xl">
                <div className="border-b border-[#F1F5F9] pb-1.5 min-[1680px]:pb-2 mb-3.5 min-[1680px]:mb-4">
                  <h4 className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#011010] tracking-[-0.0074em] uppercase flex items-center gap-2">
                    <UserCheck className="w-4 h-4 text-[#064343]" />
                    <span>DANH SÁCH ĐƠN HÀNG HOÀN THÀNH</span>
                  </h4>
                </div>

                <DataTable
                  data={detail.achievedOrdersList}
                  keyExtractor={(order, idx) => order.orderId || idx}
                  rowHeightClass="h-[37px] min-[1680px]:h-[43px]"
                  tableClassName="w-full min-w-[460px] sm:min-w-full"
                  maxHeightClassName="max-h-[240px]"
                  columns={[
                    {
                      key: 'orderCode',
                      header: 'Mã đơn',
                      width: 'w-[24%]',
                      render: (order) => (
                        <span className="text-[#064343]">{order.orderCode}</span>
                      ),
                    },
                    {
                      key: 'customerName',
                      header: 'Khách hàng',
                      width: 'w-[32%]',
                      truncate: true,
                    },
                    {
                      key: 'amount',
                      header: 'Giá trị đơn',
                      width: 'w-[24%]',
                      align: 'right',
                      render: (order) => (
                        <span className="text-[#064343]">{formatVND(order.amount)}</span>
                      ),
                    },
                    {
                      key: 'createdAt',
                      header: 'Ngày tạo',
                      width: 'w-[20%]',
                      align: 'right',
                      render: (order) => (
                        <span className="text-[#64748B]">{formatDate(order.createdAt)}</span>
                      ),
                    },
                  ] as ColumnDef<NonNullable<EmployeeKpiDetail['achievedOrdersList']>[number]>[]}
                />
              </div>
            )}
          </div>
        )}

        <div className="min-h-[64px] min-[1680px]:min-h-[68px] py-2.5 min-[1680px]:py-3 px-4 sm:px-6 bg-[#F8FAFC] border-t border-[#E2E8F0] flex flex-nowrap items-center justify-end gap-2.5 min-[1680px]:gap-3 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="h-[36px] min-[1680px]:h-[40px] px-4 min-[1680px]:px-5 min-w-[76px] min-[1680px]:min-w-[80px] bg-white border border-[#E2E8F0] rounded-[10px] text-[12.5px] min-[1680px]:text-[13px] font-medium leading-[20px] text-[#202939] hover:bg-slate-50 transition-colors cursor-pointer flex items-center justify-center shrink-0"
          >
            <span>Đóng</span>
          </button>

          {!hideRewardAction && isAchieved && (
            <button
              type="button"
              onClick={() => {
                onClose();
                router.push('/admin/payroll/rewards');
              }}
              className="h-[36px] min-[1680px]:h-[40px] px-4 min-[1680px]:px-5 rounded-[10px] text-[12.5px] min-[1680px]:text-[13px] font-normal leading-[20px] text-white bg-[#064343] hover:bg-[#053737] shadow-[0px_1px_2px_rgba(0,0,0,0.05)] transition-colors cursor-pointer flex items-center gap-1.5 min-[1680px]:gap-2 shrink-0"
            >
              <RewardGiftIcon className="w-4 h-4 text-white" color="#FFFFFF" />
              <span>Thưởng KPI</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export default EmployeeKpiDetailSlidePanel;

