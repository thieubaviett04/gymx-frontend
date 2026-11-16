'use client';

import React from 'react';
import Image from 'next/image';
import { Check, X, Users, Loader2 } from 'lucide-react';
import type { ScheduleRegistration } from '@/types/schedule';
import { getScheduleStatusColor, SCHEDULE_STATUS_LABELS } from '@/types/schedule';

interface ShiftCellProps {
  registrations: ScheduleRegistration[];
  shiftName: string;
  maxEmployees: number;
  date: string;
  onApprove: (id: string) => void;
  onReject: (id: string) => void;
  processingId?: string | null;
}

function getInitials(name: string): string {
  if (!name) return 'NV';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function formatPosition(pos: string): string {
  switch (pos) {
    case 'TRAINER':
      return 'HLV';
    case 'RECEPTIONIST':
      return 'Lễ tân';
    case 'STAFF':
      return 'Nhân viên';
    case 'ADMIN':
      return 'Quản trị';
    default:
      return pos;
  }
}

export function ShiftCell({
  registrations,
  shiftName,
  maxEmployees,
  date,
  onApprove,
  onReject,
  processingId,
}: ShiftCellProps) {
  const approvedCount = registrations.filter((r) => r.status === 'APPROVED').length;
  const isFull = approvedCount >= maxEmployees;

  return (
    <div className="flex flex-col h-full min-h-[140px] bg-white rounded-[10px] border border-slate-200/80 p-2.5 transition-colors hover:border-slate-300">
      <div className="flex items-center justify-between gap-1.5 pb-2 mb-2 border-b border-slate-100">
        <div className="flex items-center gap-1 text-[11px] font-semibold text-slate-500">
          <Users className="w-3.5 h-3.5" />
          <span>
            {approvedCount}/{maxEmployees}
          </span>
        </div>

        {isFull ? (
          <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold bg-[#DCFCE7] text-[#15803D] border border-emerald-200">
            Đủ chỉ tiêu
          </span>
        ) : (
          <span className="text-[10px] text-slate-400 font-medium">
            Còn {Math.max(0, maxEmployees - approvedCount)} chỗ
          </span>
        )}
      </div>

      <div className="flex-1 flex flex-col gap-1.5 overflow-y-auto max-h-[220px] pr-0.5">
        {registrations.length === 0 ? (
          <div className="flex-1 flex items-center justify-center p-2 text-center">
            <span className="text-[11px] text-slate-400 italic">
              Chưa có đăng ký
            </span>
          </div>
        ) : (
          registrations.map((reg) => {
            const isItemLoading = processingId === reg.scheduleId;
            return (
              <div
                key={reg.scheduleId}
                className="group flex flex-col gap-1 p-1.5 rounded-[8px] bg-slate-50 border border-slate-200/60 hover:bg-slate-100/70 transition-colors"
              >
                <div className="flex items-center justify-between gap-1">
                  <div className="flex items-center gap-1.5 min-w-0 flex-1">
                    {reg.avatarUrl ? (
                      <Image
                        src={reg.avatarUrl}
                        alt={reg.employeeName}
                        width={22}
                        height={22}
                        className="w-[22px] h-[22px] rounded-full object-cover shrink-0"
                      />
                    ) : (
                      <div className="w-[22px] h-[22px] rounded-full bg-[#064343] text-white text-[9px] font-bold flex items-center justify-center shrink-0">
                        {getInitials(reg.employeeName)}
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="text-[11px] font-bold text-[#0A0A0A] truncate leading-tight">
                        {reg.employeeName}
                      </p>
                      <span className="text-[9px] text-[#64748B] font-medium leading-tight">
                        {formatPosition(reg.position)}
                      </span>
                    </div>
                  </div>

                  <span
                    className={`inline-flex items-center px-1.5 py-0.5 rounded text-[9px] font-bold shrink-0 ${getScheduleStatusColor(
                      reg.status
                    )}`}
                  >
                    {SCHEDULE_STATUS_LABELS[reg.status]}
                  </span>
                </div>

                <div className="flex items-center justify-end gap-1 pt-1 border-t border-slate-200/40">
                  {reg.status === 'REGISTERED' && (
                    <>
                      <button
                        type="button"
                        disabled={isItemLoading}
                        onClick={() => onApprove(reg.scheduleId)}
                        className="h-6 px-1.5 rounded bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-[10px] font-semibold flex items-center gap-1 transition-colors cursor-pointer"
                        title="Duyệt ca"
                      >
                        {isItemLoading ? (
                          <Loader2 className="w-3 h-3 animate-spin" />
                        ) : (
                          <Check className="w-3 h-3 stroke-[2.5]" />
                        )}
                        <span>Duyệt</span>
                      </button>

                      <button
                        type="button"
                        disabled={isItemLoading}
                        onClick={() => onReject(reg.scheduleId)}
                        className="h-6 px-1.5 rounded bg-red-100 hover:bg-red-200 text-red-700 disabled:opacity-50 text-[10px] font-semibold flex items-center gap-1 transition-colors cursor-pointer"
                        title="Từ chối"
                      >
                        <X className="w-3 h-3 stroke-[2.5]" />
                        <span>Từ chối</span>
                      </button>
                    </>
                  )}

                  {reg.status === 'APPROVED' && (
                    <button
                      type="button"
                      disabled={isItemLoading}
                      onClick={() => onReject(reg.scheduleId)}
                      className="h-5 px-1.5 rounded bg-slate-200/80 hover:bg-red-100 hover:text-red-700 text-slate-600 text-[9px] font-medium flex items-center gap-1 transition-colors cursor-pointer ml-auto"
                      title="Hủy / Đổi ý"
                    >
                      <X className="w-2.5 h-2.5" />
                      <span>Hủy duyệt</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
