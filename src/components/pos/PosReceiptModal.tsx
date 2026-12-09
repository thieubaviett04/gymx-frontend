'use client';

import React, { useEffect, useState } from 'react';
import { X, Printer, Receipt, Ticket } from 'lucide-react';
import { Badge } from '@/components/ui';
import { formatPaymentMethodLabel, generateQrDataUrl } from '@/lib/payments';
import { formatDate, formatDateTime, formatVND } from '@/lib/utils/formatters';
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

function ReceiptMetaItem({
  label,
  value,
  highlight = false,
}: {
  label: string;
  value?: React.ReactNode;
  highlight?: boolean;
}) {
  return (
    <div className="flex flex-col gap-1 min-w-0">
      <span className="text-[12px] font-medium text-[#64748B] leading-none">{label}</span>
      <span
        className={`text-[13.5px] leading-snug break-words ${
          highlight ? 'font-semibold text-[#064343]' : 'font-medium text-[#011010]'
        }`}
      >
        {value || '—'}
      </span>
    </div>
  );
}

export function PosReceiptModal({
  open,
  onClose,
  onNewOrder,
  data,
  cashGiven,
  changeAmount,
  cashierName,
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
  const unitPrice =
    firstTicket?.unitPrice ??
    (totalQuantity > 0 ? Math.round(data.subtotal / totalQuantity) : data.subtotal);
  const ticketDate = firstTicket?.ticketDate;
  const sellerName = firstTicket?.soldByName || cashierName || 'Nhân viên quầy';
  const invoiceStatus = (data.invoiceStatus || 'PAID').toUpperCase();

  const statusMeta =
    invoiceStatus === 'PENDING'
      ? { label: 'Chờ thanh toán', variant: 'upcoming' as const }
      : invoiceStatus === 'CANCELLED'
        ? { label: 'Đã hủy', variant: 'discontinued' as const }
        : { label: 'Đã thanh toán', variant: 'active' as const };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 backdrop-blur-[1px] p-4 print:p-0 print:bg-white"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-[14px] shadow-[0px_20px_50px_rgba(15,23,42,0.18)] border border-[#E2E8F0] w-full max-w-[680px] max-h-[90vh] flex flex-col overflow-hidden print:shadow-none print:border-none print:max-h-none"
      >
        {/* Header */}
        <div className="pt-4 pb-3 min-[1680px]:pt-5 min-[1680px]:pb-4 pr-5 min-[1680px]:pr-6 pl-0 flex items-center justify-between gap-4 shrink-0 bg-white border-b border-[#F1F5F9]">
          <div className="flex items-center border-l-[4px] border-[#064343] pl-4 min-[1680px]:pl-5 min-w-0">
            <div className="min-w-0">
              <h3 className="text-[16.5px] min-[1680px]:text-[20px] font-bold text-[#011010] leading-tight tracking-[-0.02em]">
                Hóa đơn bán lẻ vé ngày
              </h3>
              <p className="text-[12px] min-[1680px]:text-[12.5px] text-[#64748B] mt-1">
                #{data.invoiceNumber} · Xuất lúc {formatDateTime(data.issuedAt)}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <Badge variant={statusMeta.variant}>
              {statusMeta.label}
            </Badge>
            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-full bg-[#F5F5F5] hover:bg-[#E5E5E5] text-[#525252] flex items-center justify-center transition-colors cursor-pointer print:hidden"
              aria-label="Đóng"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto px-5 min-[1680px]:px-6 py-4 min-[1680px]:py-5 space-y-5 min-[1680px]:space-y-6 print:p-4">
          {/* Meta Info */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-x-6 gap-y-4 bg-[#F8FAFC] border border-[#E2E8F0] rounded-[12px] p-4">
            <ReceiptMetaItem
              label="Khách hàng"
              value={data.customerName || 'Khách vãng lai'}
            />
            <ReceiptMetaItem label="Số điện thoại" value={data.customerPhone || '—'} />
            <ReceiptMetaItem
              label="Đối tượng"
              value={
                firstTicket?.memberCode
                  ? `Hội viên (${firstTicket.memberCode})`
                  : 'Khách vãng lai'
              }
            />
            <ReceiptMetaItem
              label="Phương thức thanh toán"
              value={formatPaymentMethodLabel(data.paymentMethod)}
            />
            <ReceiptMetaItem
              label="Ngày hiệu lực"
              value={ticketDate ? formatDate(ticketDate) : '—'}
              highlight
            />
            <ReceiptMetaItem label="Nhân viên lập" value={sellerName} />
          </div>

          {/* Line Item & Totals */}
          <div className="space-y-3">
            <h4 className="text-[12px] font-semibold uppercase tracking-wider text-[#64748B] flex items-center gap-1.5">
              <Receipt className="w-3.5 h-3.5 text-[#064343]" />
              Chi tiết thanh toán
            </h4>

            <div className="border border-[#E2E8F0] rounded-[12px] overflow-hidden">
              <div className="w-full overflow-x-auto">
                <table className="w-full min-w-[500px] text-[13px]">
                  <thead className="bg-[#F8FAFC] text-[#475569] font-medium border-b border-[#E2E8F0]">
                    <tr>
                      <th className="py-2.5 px-4 text-left">Loại vé</th>
                      <th className="py-2.5 px-3 text-left">Quy cách</th>
                      <th className="py-2.5 px-3 text-center">SL</th>
                      <th className="py-2.5 px-3 text-right">Đơn giá</th>
                      <th className="py-2.5 px-4 text-right">Thành tiền</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F1F5F9] bg-white">
                    <tr>
                      <td className="py-3 px-4 font-medium text-[#011010]">
                        {ticketTypeName}
                      </td>
                      <td className="py-3 px-3 text-[#475569]">
                        {firstTicket?.isGrouped ? 'Gộp 1 phiếu' : 'Xuất vé lẻ'}
                      </td>
                      <td className="py-3 px-3 text-center text-[#011010] tabular-nums">
                        {totalQuantity}
                      </td>
                      <td className="py-3 px-3 text-right text-[#475569] tabular-nums">
                        {unitPrice > 0 ? formatVND(unitPrice) : 'Miễn phí'}
                      </td>
                      <td className="py-3 px-4 text-right font-medium text-[#011010] tabular-nums">
                        {data.subtotal > 0 ? formatVND(data.subtotal) : 'Miễn phí'}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <div className="bg-[#F8FAFC] border-t border-[#E2E8F0] px-4 py-3 space-y-1.5 text-[13px]">
                {data.vatAmount > 0 && (
                  <>
                    <div className="flex justify-between text-[#475569]">
                      <span>Tạm tính (trước VAT)</span>
                      <span className="tabular-nums font-medium text-[#011010]">
                        {formatVND(data.subtotal)}
                      </span>
                    </div>
                    <div className="flex justify-between text-[#475569]">
                      <span>Thuế VAT ({firstTicket?.vatPercent ?? 0}%)</span>
                      <span className="tabular-nums font-medium text-[#011010]">
                        {formatVND(data.vatAmount)}
                      </span>
                    </div>
                  </>
                )}

                {data.paymentMethod === 'CASH' && cashGiven !== undefined && cashGiven > 0 && (
                  <>
                    <div className="flex justify-between text-[#475569]">
                      <span>Tiền khách đưa</span>
                      <span className="tabular-nums font-medium text-[#011010]">
                        {formatVND(cashGiven)}
                      </span>
                    </div>
                    <div className="flex justify-between text-[#475569]">
                      <span>Tiền thừa trả khách</span>
                      <span className="tabular-nums font-medium text-[#064343]">
                        {formatVND(changeAmount || 0)}
                      </span>
                    </div>
                  </>
                )}

                <div className="pt-1.5 flex justify-between items-baseline border-t border-[#E2E8F0]/80 first:border-t-0 first:pt-0">
                  <span className="font-semibold text-[#011010]">Tổng thanh toán</span>
                  <span className="text-[17px] font-bold text-[#064343] tabular-nums">
                    {data.totalAmount > 0 ? formatVND(data.totalAmount) : 'Miễn phí'}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Ticket QR Badges */}
          {dayTickets.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h4 className="text-[12px] font-semibold uppercase tracking-wider text-[#64748B] flex items-center gap-1.5">
                  <Ticket className="w-3.5 h-3.5 text-[#064343]" />
                  Phiếu vé check-in ({dayTickets.length} phiếu)
                </h4>
                {ticketDate && (
                  <span className="text-[12px] font-medium text-[#064343]">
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
                      className="p-3.5 bg-white rounded-[12px] border border-[#E2E8F0] flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex items-center gap-1.5">
                          <span className="text-[11px] font-semibold text-[#64748B]">
                            Phiếu #{idx + 1}
                          </span>
                          <span className="px-1.5 py-0.5 rounded-[5px] bg-[#064343]/10 text-[#064343] text-[11px] font-medium">
                            {t.isGrouped ? `Nhóm ${t.quantity} vé` : 'Vé lẻ'}
                          </span>
                        </div>
                        <p className="text-[13px] min-[1680px]:text-[14px] font-bold text-[#011010] tracking-tight truncate">
                          {t.ticketCode}
                        </p>
                        <p className="text-[12px] min-[1680px]:text-[12.5px] text-[#202939] truncate">
                          {t.customerName || t.guestName || data.customerName || 'Khách vãng lai'}
                        </p>
                        <p className="text-[11.5px] min-[1680px]:text-[12px] text-[#64748B] truncate">
                          {t.ticketTypeName}
                        </p>
                      </div>
                      {qrSrc && (
                        <img
                          src={qrSrc}
                          alt={`QR ${t.ticketCode}`}
                          className="w-[68px] h-[68px] min-[1680px]:w-[72px] min-[1680px]:h-[72px] shrink-0 rounded-[8px] border border-[#E2E8F0] bg-white p-1"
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
        <div className="min-h-[64px] min-[1680px]:min-h-[72px] py-2.5 min-[1680px]:py-3 px-4 sm:px-6 bg-[#F8FAFC] border-t border-[#E2E8F0] flex flex-nowrap items-center justify-end gap-2.5 min-[1680px]:gap-3 shrink-0 print:hidden">
          <button
            type="button"
            onClick={() => {
              onClose();
              onNewOrder?.();
            }}
            className="h-[36px] min-[1680px]:h-[40px] px-4 min-[1680px]:px-5 rounded-[10px] border border-[#E2E8F0] bg-white text-[#202939] hover:bg-slate-50 text-[12.5px] min-[1680px]:text-[13px] font-medium transition-colors cursor-pointer shrink-0"
          >
            {onNewOrder ? 'Đóng & Tiếp tục' : 'Đóng'}
          </button>

          <button
            type="button"
            onClick={handlePrint}
            className="h-[36px] min-[1680px]:h-[40px] px-4 min-[1680px]:px-5 rounded-[10px] bg-[#064343] hover:bg-[#053737] text-white text-[12.5px] min-[1680px]:text-[13px] font-normal flex items-center gap-1.5 min-[1680px]:gap-2 transition-colors cursor-pointer shadow-2xs shrink-0"
          >
            <Printer className="w-4 h-4" />
            <span>In hóa đơn / vé</span>
          </button>
        </div>
      </div>
    </div>
  );
}

export default PosReceiptModal;
