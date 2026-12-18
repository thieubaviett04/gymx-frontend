'use client';

import React from 'react';
import { X } from 'lucide-react';
import { Badge, ContractDocumentIcon, InfoItem, Tabs, type TabItem } from '@/components/ui';
import { formatVND } from '@/lib/utils/formatters';
import type { PayslipSummaryDto } from '@/types/payroll';

interface PayslipDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  payslip: PayslipSummaryDto | null;
  periodMonth?: number;
  periodYear?: number;
}

const DETAIL_TABS: TabItem<'general'>[] = [
  { id: 'general', label: 'Thông tin phiếu' },
];

export function PayslipDetailModal({
  isOpen,
  onClose,
  payslip,
  periodMonth,
  periodYear,
}: PayslipDetailModalProps) {
  if (!isOpen || !payslip) return null;

  const isTrainer = payslip.position === 'TRAINER';
  const ptAmount = payslip.ptTeachingAmount ?? (isTrainer ? payslip.bonusAmount : 0);
  const commAmount = payslip.commissionAmount ?? (!isTrainer ? payslip.bonusAmount : 0);
  const kpiBonus =
    payslip.kpiBonusAmount ??
    Math.max(0, (payslip.bonusAmount ?? 0) - (ptAmount + commAmount));

  const month = periodMonth ?? new Date().getMonth() + 1;
  const year = periodYear ?? new Date().getFullYear();
  const totalLateEarly = (payslip.lateCount || 0) + (payslip.earlyLeaveCount || 0);
  const isLocked = payslip.status === 'PAID' || payslip.status === 'APPROVED' || payslip.status === 'FINALIZED';
  const isAdjusting = payslip.status === 'ADJUSTING';
  const isLive = payslip.status === 'LIVE';

  const handlePrint = () => {
    window.print();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Chi tiết phiếu lương"
      className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-[1px] animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:w-[620px] min-[1680px]:w-[680px] max-w-full bg-white h-full shadow-[0px_25px_50px_-12px_rgba(0,0,0,0.25)] border-l border-[#E2E8F0] flex flex-col overflow-hidden animate-in slide-in-from-right duration-300"
      >
        <div className="pt-4 pb-3 min-[1680px]:pt-6 min-[1680px]:pb-4 pr-4 sm:pr-6 pl-0 flex flex-wrap items-center justify-between gap-2.5 sm:gap-3 shrink-0 bg-white border-b border-[#F1F5F9]">
          <div className="flex items-center min-h-[24px] min-[1680px]:min-h-[28px] border-l-[4px] border-[#064343] pl-4 min-[1680px]:pl-5 min-w-0">
            <h2 className="text-[17px] min-[1680px]:text-[22px] font-bold text-[#011010] leading-tight tracking-[-0.025em] py-0.5">
              Chi tiết phiếu lương
            </h2>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-4 shrink-0">
            <div className="flex items-center gap-2">
              <span className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#64748B] hidden sm:inline">Trạng thái:</span>
              <Badge variant={isLocked ? 'active' : isAdjusting ? 'warning' : 'inactive'}>
                {isLocked ? 'Đã chốt' : isAdjusting ? 'Đang điều chỉnh' : isLive ? 'Tạm tính' : 'Đã tính'}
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
            activeTab="general"
            onChange={() => {}}
            className="gap-1.5 min-[1680px]:gap-2"
          />
        </div>

        <div className="flex-1 overflow-y-auto px-4 sm:px-5 min-[1680px]:px-6 pt-1 pb-6 min-[1680px]:pb-8 space-y-5 min-[1680px]:space-y-8">
          <div className="bg-white rounded-xl">
            <div className="border-b border-[#F1F5F9] pb-2 mb-3.5 min-[1680px]:mb-4">
              <h4 className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#011010] tracking-[-0.0074em] uppercase">
                THÔNG TIN NHÂN VIÊN
              </h4>
            </div>

            <div className="px-1 sm:px-3 min-[1680px]:px-5 grid grid-cols-1 sm:grid-cols-3 gap-x-5 min-[1680px]:gap-x-8 gap-y-4 min-[1680px]:gap-y-6">
              <InfoItem
                label="Mã NV"
                value={payslip.employeeCode}
                isHighlight
              />

              <InfoItem
                label="Họ và tên"
                value={payslip.employeeName}
              />

              <InfoItem
                label="Vai trò"
                value={isTrainer ? 'Huấn luyện viên' : 'Lễ tân'}
              />
            </div>
          </div>

          <div className="bg-white rounded-xl">
            <div className="border-b border-[#F1F5F9] pb-2 mb-3.5 min-[1680px]:mb-4">
              <h4 className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#011010] tracking-[-0.0074em] uppercase">
                THÔNG TIN KỲ LƯƠNG
              </h4>
            </div>

            <div className="px-1 sm:px-3 min-[1680px]:px-5 grid grid-cols-1 sm:grid-cols-3 gap-x-5 min-[1680px]:gap-x-8 gap-y-4 min-[1680px]:gap-y-6">
              <InfoItem
                label="Kỳ lương"
                value={`Tháng ${month}/${year}`}
              />

              <InfoItem
                label="Công thực tế"
                value={
                  payslip.workedShifts && payslip.workedShifts > 0
                    ? `${payslip.workedShifts} ca`
                    : '—'
                }
              />

              <InfoItem
                label="Đi trễ / Về sớm"
                value={totalLateEarly > 0 ? `${totalLateEarly} lần` : '—'}
              />
            </div>
          </div>

          <div className="bg-white rounded-xl">
            <div className="border-b border-[#F1F5F9] pb-2 mb-3.5 min-[1680px]:mb-4">
              <h4 className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#011010] tracking-[-0.0074em] uppercase">
                CHI TIẾT THU NHẬP &amp; THỰC LĨNH
              </h4>
            </div>

            <div className="px-1 sm:px-3 min-[1680px]:px-5 grid grid-cols-1 sm:grid-cols-3 gap-x-5 min-[1680px]:gap-x-8 gap-y-4 min-[1680px]:gap-y-6">
              <InfoItem
                label="Lương cứng"
                value={payslip.baseSalary && payslip.baseSalary > 0 ? formatVND(payslip.baseSalary) : '—'}
              />

              <InfoItem
                label="Thù lao dạy PT"
                value={ptAmount > 0 ? formatVND(ptAmount) : '—'}
              />

              <InfoItem
                label="Hoa hồng"
                value={commAmount > 0 ? formatVND(commAmount) : '—'}
              />

              <InfoItem
                label="Khen thưởng"
                value={kpiBonus > 0 ? formatVND(kpiBonus) : '—'}
              />

              <InfoItem
                label="Khấu trừ vi phạm"
                value={
                  payslip.penaltyAmount && payslip.penaltyAmount > 0
                    ? `-${formatVND(payslip.penaltyAmount)}`
                    : '—'
                }
                valueClassName={payslip.penaltyAmount && payslip.penaltyAmount > 0 ? 'text-[#EE0033]' : undefined}
              />

              <InfoItem
                label="Tổng thực nhận"
                value={
                  payslip.totalSalary && payslip.totalSalary > 0
                    ? formatVND(payslip.totalSalary)
                    : '—'
                }
                isHighlight
              />
            </div>
          </div>
        </div>

        <div className="min-h-[64px] min-[1680px]:min-h-[72px] py-2.5 min-[1680px]:py-3 px-4 sm:px-6 bg-[#F8FAFC] border-t border-[#E2E8F0] flex flex-wrap items-center justify-end gap-2.5 sm:gap-3 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="h-[36px] min-[1680px]:h-[40px] px-4 min-[1680px]:px-5 min-w-[76px] min-[1680px]:min-w-[80px] bg-white border border-[#E2E8F0] rounded-[8px] text-[12.5px] min-[1680px]:text-[13px] font-normal leading-[20px] text-[#202939] hover:bg-slate-50 transition-colors cursor-pointer flex items-center justify-center"
          >
            <span>Đóng</span>
          </button>

          <button
            type="button"
            onClick={handlePrint}
            className="h-[36px] min-[1680px]:h-[40px] px-4 min-[1680px]:px-5 min-w-[110px] min-[1680px]:min-w-[120px] bg-[#064343] hover:bg-[#053737] rounded-[10px] text-[12.5px] min-[1680px]:text-[13px] font-medium leading-[20px] text-white shadow-[0px_1px_2px_rgba(0,0,0,0.05)] transition-colors cursor-pointer flex items-center justify-center gap-1.5"
          >
            <ContractDocumentIcon className="w-4 h-4 text-white shrink-0" />
            <span>In phiếu lương</span>
          </button>
        </div>
      </div>
    </div>
  );
}

export default PayslipDetailModal;
