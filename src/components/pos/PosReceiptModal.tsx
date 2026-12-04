'use client';

import React, { useEffect, useState } from 'react';
import { X, Printer, CheckCircle2, Receipt, Ticket } from 'lucide-react';
import { formatPaymentMethodLabel, generateQrDataUrl } from '@/lib/payments';
import { formatDate, formatDateTime, formatVNDShort } from '@/lib/utils/formatters';
import type { DayTicket, PosCheckoutResponse } from '@/types/pos';

interface PosReceiptModalProps {
  open: boolean;
  onClose: () => void;
  onNewOrder?: () => void;
  data: PosCheckoutResponse | null;
  cashGiven?: number;
  changeAmount?: number;
  cashierName?: string;
}

export function PosReceiptModal({
  open,
  onClose,
  onNewOrder,
  data,
  cashGiven,
  changeAmount,
  cashierName = 'Lễ tân GymX',
}: PosReceiptModalProps) {
  const [qrMap, setQrMap] = useState<Record<string, string>>({});

  const dayTickets: DayTicket[] = data?.dayTicketsCreated || [];

  useEffect(() => {
    let active = true;
    if (!open || dayTickets.length === 0) {
      setQrMap({});
      return;
    }

    (async () => {
      const next: Record<string, string> = {};
      await Promise.all(
        dayTickets.map(async (t) => {
          const url = await generateQrDataUrl(t.ticketCode);
          if (url) next[t.id || t.ticketCode] = url;
        })
      );
      if (active) setQrMap(next);
    })();

    return () => {
      active = false;
    };
  }, [open, dayTickets]);

  if (!open || !data) return null;

  const firstTicket = dayTickets[0];
  const totalQuantity = dayTickets.reduce((acc, t) => acc + (t.quantity || 1), 0);
  const ticketTypeName = firstTicket?.ticketTypeName || 'Vé ngày';
  const unitPrice = firstTicket?.unitPrice ?? (totalQuantity > 0 ? Math.round(data.totalAmount / totalQuantity) : data.totalAmount);
  const ticketDate = firstTicket?.ticketDate;

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-xs p-4 print:p-0 print:bg-white">
      <div className="bg-white rounded-[16px] shadow-2xl border border-slate-200 w-full max-w-2xl max-h-[92vh] flex flex-col overflow-hidden print:shadow-none print:border-none print:max-h-none">
        {/* Header */}
        <div className="px-6 py-4 bg-[#064343] text-white flex items-center justify-between shrink-0 print:bg-white print:text-slate-900 print:border-b print:border-slate-300">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center print:hidden">
              <CheckCircle2 className="w-6 h-6 text-emerald-300" />
            </div>
            <div>
              <h3 className="text-base font-bold tracking-tight flex items-center gap-2">
                {data.invoiceStatus === 'PENDING' ? 'Phiếu vé chờ thanh toán' : 'Xuất vé ngày thành công'}
              </h3>
              <p className="text-xs text-white/80 font-mono print:text-slate-600">
                Hóa đơn #{data.invoiceNumber} • {formatDateTime(data.issuedAt)}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-white/75 hover:text-white hover:bg-white/10 transition-colors cursor-pointer print:hidden"
            aria-label="Đóng"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5 print:p-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs bg-slate-50 p-4 rounded-[12px] border border-slate-200">
            <div className="space-y-1">
              <p className="text-slate-500 font-medium">Khách hàng</p>
              <p className="text-sm font-bold text-slate-900">
                {data.customerName || 'Khách vãng lai'}
              </p>
              {data.customerPhone && <p className="text-slate-600">{data.customerPhone}</p>}
              {firstTicket?.memberCode && (
                <p className="text-[#064343] font-medium font-mono">Mã HV: {firstTicket.memberCode}</p>
              )}
            </div>
            <div className="space-y-1 sm:text-right">
              <p className="text-slate-500 font-medium">Thông tin giao dịch</p>
              <p className="text-sm font-semibold text-slate-800">{cashierName}</p>
              <p className="text-slate-600">
                Hình thức: <span className="font-semibold text-slate-900">{formatPaymentMethodLabel(data.paymentMethod)}</span>
              </p>
              {ticketDate && (
                <p className="text-slate-600">
                  Ngày hiệu lực: <span className="font-semibold text-[#064343]">{formatDate(ticketDate)}</span>
                </p>
              )}
            </div>
          </div>

          {/* Summary Table */}
          <div className="space-y-2">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
              <Receipt className="w-3.5 h-3.5" />
              Chi tiết vé ngày
            </h4>
            <div className="border border-slate-200 rounded-[10px] overflow-hidden">
              <table className="w-full text-xs">
                <thead className="bg-slate-100 text-slate-600 font-semibold border-b border-slate-200">
                  <tr>
                    <th className="py-2.5 px-3 text-left">Loại vé</th>
                    <th className="py-2.5 px-2 text-center">SL</th>
                    <th className="py-2.5 px-3 text-right">Đơn giá</th>
                    <th className="py-2.5 px-3 text-right">Thành tiền</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  <tr>
                    <td className="py-2.5 px-3 font-medium text-slate-800">
                      <span>{ticketTypeName}</span>
                      {firstTicket?.isGrouped && (
                        <span className="ml-1.5 px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[10px] font-semibold">
                          Gộp 1 phiếu
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 px-2 text-center text-slate-700 font-mono">{totalQuantity}</td>
                    <td className="py-2.5 px-3 text-right text-slate-600 font-mono">{formatVNDShort(unitPrice)}</td>
                    <td className="py-2.5 px-3 text-right font-bold text-slate-900 font-mono">
                      {formatVNDShort(data.totalAmount)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* Totals */}
          <div className="bg-slate-50 p-4 rounded-[12px] border border-slate-200 space-y-2 text-xs">
            <div className="flex justify-between text-slate-600">
              <span>Giá trước VAT:</span>
              <span className="font-mono font-medium">{formatVNDShort(data.subtotal)}</span>
            </div>
            {data.vatAmount > 0 && (
              <div className="flex justify-between text-slate-600">
                <span>Tiền VAT ({firstTicket?.vatPercent ?? 0}%):</span>
                <span className="font-mono font-medium">{formatVNDShort(data.vatAmount)}</span>
              </div>
            )}
            {data.paymentMethod === 'CASH' && cashGiven !== undefined && cashGiven > 0 && (
              <>
                <div className="flex justify-between text-slate-600">
                  <span>Tiền khách đưa:</span>
                  <span className="font-mono font-medium">{formatVNDShort(cashGiven)}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Tiền thối lại:</span>
                  <span className="font-mono font-bold text-emerald-700">{formatVNDShort(changeAmount || 0)}</span>
                </div>
              </>
            )}
            <div className="pt-2 border-t border-slate-200 flex justify-between items-baseline text-sm">
              <span className="font-bold text-slate-900">Tổng thanh toán:</span>
              <span className="text-lg font-black text-[#064343] font-mono">
                {formatVNDShort(data.totalAmount)}
              </span>
            </div>
          </div>

          {/* Ticket QR Badges */}
          {dayTickets.length > 0 && (
            <div className="p-4 bg-emerald-50/75 border border-emerald-200 rounded-[12px] space-y-3">
              <div className="flex items-center justify-between gap-2 text-emerald-900">
                <div className="flex items-center gap-2">
                  <Ticket className="w-4 h-4 text-emerald-700" />
                  <h4 className="text-xs font-bold uppercase tracking-wider">
                    Mã vé ngày GymX ({dayTickets.length} phiếu)
                  </h4>
                </div>
                {ticketDate && (
                  <span className="text-[11px] font-semibold text-emerald-800">
                    Hiệu lực: {formatDate(ticketDate)}
                  </span>
                )}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {dayTickets.map((t, idx) => {
                  const qrSrc = qrMap[t.id || t.ticketCode];
                  return (
                    <div
                      key={t.id || idx}
                      className="p-3 bg-white rounded-lg border border-emerald-300/80 flex items-center justify-between gap-3 shadow-xs"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex items-center gap-1.5">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                            Phiếu #{idx + 1}
                          </span>
                          <span className="px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                            {t.isGrouped ? `NHÓM ${t.quantity} VÉ` : '1 NGƯỜI'}
                          </span>
                        </div>
                        <p className="font-mono text-xs font-black text-[#064343] tracking-wider truncate">
                          {t.ticketCode}
                        </p>
                        <p className="text-[11px] text-slate-700 truncate">
                          {t.customerName || t.guestName || data.customerName || 'Khách vãng lai'}
                        </p>
                        <p className="text-[10px] text-slate-500">
                          {t.ticketTypeName}
                        </p>
                      </div>
                      {qrSrc && (
                        <img
                          src={qrSrc}
                          alt={`QR ${t.ticketCode}`}
                          className="w-16 h-16 shrink-0 rounded border border-slate-200 bg-white p-0.5"
                        />
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-3 shrink-0 print:hidden">
          <button
            type="button"
            onClick={handlePrint}
            className="h-[42px] px-4 rounded-[8px] border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 text-sm font-medium flex items-center gap-2 transition-colors cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            In vé / Biên lai
          </button>

          <button
            type="button"
            onClick={() => {
              onClose();
              onNewOrder?.();
            }}
            className="h-[42px] px-6 rounded-[8px] bg-[#064343] hover:bg-[#053636] text-white text-sm font-medium transition-colors cursor-pointer shadow-sm"
          >
            Đóng &amp; Tiếp tục
          </button>
        </div>
      </div>
    </div>
  );
}

export default PosReceiptModal;
