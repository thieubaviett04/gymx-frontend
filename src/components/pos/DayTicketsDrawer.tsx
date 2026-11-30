'use client';

import React, { useState, useEffect, useMemo } from 'react';
import {
  X,
  Search,
  Ticket,
  CheckCircle2,
  Clock,
  LogIn,
  Loader2,
  RefreshCw,
  Phone,
  User,
  AlertCircle,
  Filter,
} from 'lucide-react';
import { adminPosService } from '@/lib/api';
import { formatVNDShort, formatDateTime } from '@/lib/utils';
import type { DayTicket } from '@/types/pos';

interface DayTicketsDrawerProps {
  open: boolean;
  onClose: () => void;
  onTicketUpdated?: () => void;
}

type FilterStatus = 'ALL' | 'ACTIVE' | 'USED';

export function DayTicketsDrawer({
  open,
  onClose,
  onTicketUpdated,
}: DayTicketsDrawerProps) {
  const [tickets, setTickets] = useState<DayTicket[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<FilterStatus>('ALL');
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const loadTickets = async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const res = await adminPosService.getTickets({ pageSize: 100 });
      let list: DayTicket[] = [];
      if (res && res.data) {
        if (Array.isArray(res.data)) {
          list = res.data;
        } else if (Array.isArray((res.data as any).items)) {
          list = (res.data as any).items;
        }
      }
      setTickets(list);
    } catch {
      setErrorMessage('Không thể tải danh sách vé ngày. Vui lòng thử lại.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (open) {
      loadTickets();
      setSearchTerm('');
      setStatusFilter('ALL');
      setErrorMessage(null);
      setSuccessMessage(null);
    }
  }, [open]);

  const handleCheckIn = async (ticket: DayTicket) => {
    setProcessingId(ticket.id);
    setErrorMessage(null);
    setSuccessMessage(null);
    try {
      await adminPosService.markTicketUsed(ticket.id);
      setSuccessMessage(`Đã xác nhận vào tập thành công cho vé ${ticket.ticketCode}!`);
      setTickets((prev) =>
        prev.map((t) =>
          t.id === ticket.id
            ? { ...t, status: 'USED', usedAt: new Date().toISOString() }
            : t
        )
      );
      if (onTicketUpdated) {
        onTicketUpdated();
      }
      setTimeout(() => {
        setSuccessMessage(null);
      }, 4000);
    } catch {
      setErrorMessage(`Không thể xác nhận vào tập cho vé ${ticket.ticketCode}. Vui lòng thử lại.`);
    } finally {
      setProcessingId(null);
    }
  };

  const filteredTickets = useMemo(() => {
    return tickets.filter((t) => {
      const matchSearch =
        !searchTerm.trim() ||
        t.ticketCode.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (t.guestName && t.guestName.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (t.guestPhone && t.guestPhone.includes(searchTerm));

      const matchStatus =
        statusFilter === 'ALL' ||
        (statusFilter === 'ACTIVE' && t.status === 'ACTIVE') ||
        (statusFilter === 'USED' && t.status === 'USED');

      return matchSearch && matchStatus;
    });
  }, [tickets, searchTerm, statusFilter]);

  const stats = useMemo(() => {
    const total = tickets.length;
    const active = tickets.filter((t) => t.status === 'ACTIVE').length;
    const used = tickets.filter((t) => t.status === 'USED').length;
    return { total, active, used };
  }, [tickets]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-black/50 backdrop-blur-xs flex justify-end">
      <div className="relative w-full max-w-lg bg-white h-full shadow-2xl flex flex-col border-l border-slate-200">
        <div className="px-6 py-5 bg-[#064343] text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-[12px] bg-emerald-500/20 border border-emerald-400/30 flex items-center justify-center">
              <Ticket className="w-5 h-5 text-emerald-300" />
            </div>
            <div>
              <h2 className="text-base font-bold font-heading text-white">
                Danh sách Vé ngày hôm nay
              </h2>
              <p className="text-xs text-emerald-100/80">
                Quản lý và xác nhận khách vãng lai vào tập
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={loadTickets}
              disabled={isLoading}
              title="Làm mới"
              className="p-2 rounded-lg text-emerald-200 hover:text-white hover:bg-white/10 transition-colors disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-lg text-emerald-200 hover:text-white hover:bg-white/10 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="p-4 bg-slate-50 border-b border-slate-200 shrink-0 space-y-3">
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="bg-white p-2.5 rounded-[12px] border border-slate-200 shadow-xs">
              <span className="text-[11px] text-slate-500 font-medium block">Tổng số vé</span>
              <span className="text-lg font-black text-slate-800 font-mono">{stats.total}</span>
            </div>
            <div className="bg-emerald-50/80 p-2.5 rounded-[12px] border border-emerald-200 shadow-xs">
              <span className="text-[11px] text-emerald-700 font-medium block">Chờ vào tập</span>
              <span className="text-lg font-black text-emerald-700 font-mono">{stats.active}</span>
            </div>
            <div className="bg-slate-100 p-2.5 rounded-[12px] border border-slate-200 shadow-xs">
              <span className="text-[11px] text-slate-600 font-medium block">Đã vào tập</span>
              <span className="text-lg font-black text-slate-700 font-mono">{stats.used}</span>
            </div>
          </div>

          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Tìm theo mã vé, tên khách hoặc SĐT..."
              className="w-full pl-9 pr-4 py-2 bg-white border border-slate-200 rounded-[12px] text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#064343]"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setStatusFilter('ALL')}
              className={`flex-1 py-1.5 px-3 rounded-[12px] text-xs font-semibold transition-all ${
                statusFilter === 'ALL'
                  ? 'bg-[#064343] text-white shadow-xs'
                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
              }`}
            >
              Tất cả ({stats.total})
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter('ACTIVE')}
              className={`flex-1 py-1.5 px-3 rounded-[12px] text-xs font-semibold transition-all ${
                statusFilter === 'ACTIVE'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
              }`}
            >
              Chờ vào ({stats.active})
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter('USED')}
              className={`flex-1 py-1.5 px-3 rounded-[12px] text-xs font-semibold transition-all ${
                statusFilter === 'USED'
                  ? 'bg-slate-700 text-white shadow-xs'
                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
              }`}
            >
              Đã tập ({stats.used})
            </button>
          </div>
        </div>

        {errorMessage && (
          <div className="m-4 mb-0 p-3 rounded-[12px] bg-red-50 border border-red-200 flex items-center gap-2.5 text-xs text-red-700">
            <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
            <span>{errorMessage}</span>
          </div>
        )}

        {successMessage && (
          <div className="m-4 mb-0 p-3 rounded-[12px] bg-emerald-50 border border-emerald-200 flex items-center gap-2.5 text-xs text-emerald-800">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
            <span>{successMessage}</span>
          </div>
        )}

        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {isLoading && tickets.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-48 text-slate-400 gap-2">
              <Loader2 className="w-6 h-6 animate-spin text-[#064343]" />
              <span className="text-xs">Đang tải danh sách vé ngày...</span>
            </div>
          ) : filteredTickets.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-48 text-slate-400 gap-2 border-2 border-dashed border-slate-200 rounded-[16px] p-6 text-center">
              <Ticket className="w-8 h-8 text-slate-300 stroke-[1.5]" />
              <span className="text-xs font-medium text-slate-600">Không tìm thấy vé ngày nào</span>
              <p className="text-[11px] text-slate-400">
                Các vé ngày xuất từ quầy POS sẽ hiển thị tại đây để nhân viên xác nhận vào tập.
              </p>
            </div>
          ) : (
            filteredTickets.map((t) => {
              const isActive = t.status === 'ACTIVE';
              const isUsed = t.status === 'USED';
              const isPendingPayment = t.status === 'PENDING_PAYMENT';
              const isCancelled = t.status === 'CANCELLED';
              const isBusy = processingId === t.id;

              const statusBadgeClass = isActive
                ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                : isPendingPayment
                ? 'bg-sky-100 text-sky-800 border border-sky-200'
                : isCancelled
                ? 'bg-red-100 text-red-700 border border-red-200'
                : 'bg-slate-200 text-slate-700';

              const statusLabel = isActive
                ? 'Chờ vào tập'
                : isPendingPayment
                ? 'Chờ thanh toán'
                : isCancelled
                ? 'Đã hủy'
                : 'Đã vào tập';

              return (
                <div
                  key={t.id}
                  className={`p-4 rounded-[14px] border transition-all ${
                    isActive
                      ? 'bg-white border-emerald-300 hover:border-emerald-400 shadow-xs'
                      : 'bg-slate-50/80 border-slate-200 opacity-80'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3 mb-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-sm font-black text-[#064343] tracking-wide">
                          {t.ticketCode}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${statusBadgeClass}`}
                        >
                          {statusLabel}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 mt-1 text-xs text-slate-700 font-semibold">
                        <User className="w-3.5 h-3.5 text-slate-400" />
                        <span>{t.guestName || 'Khách vãng lai'}</span>
                      </div>
                    </div>

                    <div className="text-right">
                      <span className="font-mono text-xs font-bold text-slate-800">
                        {formatVNDShort(t.priceAtPurchase ?? t.price ?? 0)}
                      </span>
                      <span className="text-[10px] text-slate-400 block mt-0.5 flex items-center justify-end gap-1">
                        <Clock className="w-3 h-3" />
                        {t.createdAt ? formatDateTime(t.createdAt) : t.ticketDate || 'Hôm nay'}
                      </span>
                    </div>
                  </div>

                  {t.guestPhone && (
                    <div className="flex items-center gap-1.5 text-[11px] text-slate-500 mb-3">
                      <Phone className="w-3 h-3 text-slate-400" />
                      <span>{t.guestPhone}</span>
                    </div>
                  )}

                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                    {isActive ? (
                      <button
                        type="button"
                        onClick={() => handleCheckIn(t)}
                        disabled={isBusy}
                        className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-[10px] bg-[#064343] hover:bg-[#085a5a] text-white text-xs font-bold transition-all shadow-xs disabled:opacity-60"
                      >
                        {isBusy ? (
                          <>
                            <Loader2 className="w-4 h-4 animate-spin" />
                            <span>Đang xác nhận...</span>
                          </>
                        ) : (
                          <>
                            <LogIn className="w-4 h-4 text-emerald-300" />
                            <span>Xác nhận vào tập (Check-in)</span>
                          </>
                        )}
                      </button>
                    ) : isPendingPayment ? (
                      <div className="w-full flex items-center justify-center gap-1.5 py-1.5 bg-sky-50 rounded-[10px] text-sky-700 text-xs font-medium">
                        <Clock className="w-3.5 h-3.5 text-sky-600" />
                        <span>Đang chờ thanh toán qua cổng PayOS</span>
                      </div>
                    ) : isCancelled ? (
                      <div className="w-full flex items-center justify-center gap-1.5 py-1.5 bg-red-50 rounded-[10px] text-red-600 text-xs font-medium">
                        <AlertCircle className="w-3.5 h-3.5 text-red-500" />
                        <span>Vé ngày đã bị hủy</span>
                      </div>
                    ) : (
                      <div className="w-full flex items-center justify-center gap-1.5 py-1.5 bg-slate-100 rounded-[10px] text-slate-500 text-xs font-medium">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                        <span>
                          {isUsed
                            ? `Đã check-in lúc ${t.usedAt ? formatDateTime(t.usedAt) : 'trong ngày'}`
                            : 'Không khả dụng'}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}

export default DayTicketsDrawer;
