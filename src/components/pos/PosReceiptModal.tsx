'use client';

import React from 'react';
import {
  X,
  Printer,
  CheckCircle2,
  Dumbbell,
  Receipt,
  Ticket,
  Sparkles,
  ShoppingBag,
} from 'lucide-react';
import { formatPaymentMethodLabel } from '@/lib/payments';
import { formatVNDShort, formatDateTime } from '@/lib/utils';
import type { PosCartItem, PosCheckoutResponse } from '@/types/pos';

interface PosReceiptModalProps {
  open: boolean;
  onClose: () => void;
  onNewOrder: () => void;
  data: PosCheckoutResponse | null;
  items: PosCartItem[];
  customerType: 'GUEST' | 'MEMBER';
  customerName: string;
  customerPhone?: string;
  paymentMethod: string;
  cashGiven?: number;
  changeAmount?: number;
  cashierName?: string;
}

export function PosReceiptModal({
  open,
  onClose,
  onNewOrder,
  data,
  items,
  customerType,
  customerName,
  customerPhone,
  paymentMethod,
  cashGiven,
  changeAmount,
  cashierName = 'Lễ tân GymX',
}: PosReceiptModalProps) {
  if (!open || !data) return null;

  const handlePrint = () => {
    if (typeof window !== 'undefined') {
      window.print();
    }
  };

  const dayTickets = data.dayTicketsCreated || data.tickets || [];
  const invoiceCode = data.invoiceNumber || `HD-${Date.now().toString().slice(-6)}`;
  const orderTime = data.issuedAt
    ? formatDateTime(data.issuedAt)
    : data.createdAt
    ? formatDateTime(data.createdAt)
    : formatDateTime(new Date());

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs overflow-y-auto">
      <div className="relative w-full max-w-xl bg-white rounded-[16px] shadow-2xl border border-slate-200 overflow-hidden my-8">
        <div className="flex items-center justify-between px-6 py-4 bg-[#064343] text-white">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-emerald-500/20 border border-emerald-400/30 flex items-center justify-center">
              <Receipt className="w-4 h-4 text-emerald-300" />
            </div>
            <div>
              <h3 className="text-base font-bold font-heading text-white">Hóa đơn thanh toán POS</h3>
              <p className="text-xs text-emerald-100/80 font-mono">#{invoiceCode}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-emerald-200 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 max-h-[75vh] overflow-y-auto space-y-6 text-[#1F2937]" id="receipt-print-area">
          <div className="text-center pb-4 border-b border-dashed border-slate-300">
            <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-emerald-100 text-emerald-700 mb-2">
              <CheckCircle2 className="w-7 h-7" />
            </div>
            <h2 className="text-xl font-black tracking-tight text-[#0F172A] font-heading">
              GYM<span className="text-[#064343]">MAX</span> FITNESS &amp; YOGA
            </h2>
            <p className="text-xs text-slate-500 mt-1">Đ/c: Tầng 3, Tòa nhà Thể thao GymX, Hà Nội</p>
            <p className="text-xs text-slate-500">Hotline: 1900 6868 - Thu ngân: {cashierName}</p>
            <div className="mt-2 inline-block px-3 py-1 bg-emerald-50 text-emerald-800 text-xs font-semibold rounded-full border border-emerald-200">
              Giao dịch thành công
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs bg-slate-50 p-3.5 rounded-[12px] border border-slate-200">
            <div>
              <span className="text-slate-500 block">Khách hàng:</span>
              <span className="font-bold text-slate-800 text-sm">{customerName || 'Khách vãng lai'}</span>
              <span className="text-[11px] text-slate-500 block">
                {customerType === 'MEMBER' ? 'Hội viên GymX' : 'Khách lẻ / Vãng lai'}
              </span>
            </div>
            <div className="text-right">
              <span className="text-slate-500 block">Số điện thoại:</span>
              <span className="font-medium text-slate-800">{customerPhone || 'Chưa cung cấp'}</span>
              <span className="text-[11px] text-slate-500 block">{orderTime}</span>
            </div>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
              Chi tiết mặt hàng ({items.length})
            </h4>
            <div className="border border-slate-200 rounded-[12px] overflow-hidden">
              <table className="w-full text-xs">
                <thead className="bg-slate-100 text-slate-600 font-semibold border-b border-slate-200">
                  <tr>
                    <th className="py-2.5 px-3 text-left">Tên món</th>
                    <th className="py-2.5 px-2 text-center">SL</th>
                    <th className="py-2.5 px-3 text-right">Đơn giá</th>
                    <th className="py-2.5 px-3 text-right">T.Tiền</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {items.map((cartItem) => (
                    <tr key={cartItem.item.id} className="hover:bg-slate-50/60">
                      <td className="py-2.5 px-3 font-medium text-slate-800">
                        {cartItem.item.name}
                        {cartItem.item.category === 'DAY_PASS' && (
                          <span className="ml-1.5 px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[10px] font-semibold">
                            Vé ngày
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 px-2 text-center text-slate-600 font-mono">
                        {cartItem.quantity}
                      </td>
                      <td className="py-2.5 px-3 text-right text-slate-600 font-mono">
                        {formatVNDShort(cartItem.item.price)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-bold text-slate-800 font-mono">
                        {formatVNDShort(cartItem.subtotal)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="bg-slate-50 p-4 rounded-[12px] border border-slate-200 space-y-2 text-xs">
            <div className="flex justify-between text-slate-600">
              <span>Tổng tiền hàng:</span>
              <span className="font-mono font-medium">{formatVNDShort(data.totalAmount)}</span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>Hình thức thanh toán:</span>
              <span className="font-semibold text-slate-800">
                {formatPaymentMethodLabel(paymentMethod)}
              </span>
            </div>
            {paymentMethod === 'CASH' && cashGiven !== undefined && cashGiven > 0 && (
              <>
                <div className="flex justify-between text-slate-600">
                  <span>Tiền khách đưa:</span>
                  <span className="font-mono font-medium">{formatVNDShort(cashGiven)}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Tiền thối lại:</span>
                  <span className="font-mono font-bold text-emerald-700">
                    {formatVNDShort(changeAmount || 0)}
                  </span>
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

          {dayTickets.length > 0 && (
            <div className="p-4 bg-emerald-50/80 border border-emerald-200 rounded-[12px] space-y-3">
              <div className="flex items-center gap-2 text-emerald-900">
                <Ticket className="w-4 h-4 text-emerald-700" />
                <h4 className="text-xs font-bold uppercase tracking-wider">
                  Mã vé tập ngày GymX ({dayTickets.length} vé)
                </h4>
              </div>
              <p className="text-[11px] text-emerald-800">
                Vé ngày có giá trị sử dụng trong ngày xuất vé. Quý khách vui lòng quét mã vé tại cửa xoay check-in.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {dayTickets.map((t, idx) => (
                  <div
                    key={t.id || idx}
                    className="p-3 bg-white rounded-lg border border-emerald-300/80 flex flex-col justify-between shadow-xs"
                  >
                    <div className="flex justify-between items-center mb-1">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        Vé #{idx + 1}
                      </span>
                      <span className="px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                        HỢP LỆ
                      </span>
                    </div>
                    <div className="text-center py-1">
                      <span className="font-mono text-sm font-black text-[#064343] tracking-widest block">
                        {t.ticketCode}
                      </span>
                      <span className="text-[11px] text-slate-600 block mt-0.5">
                        {t.guestName || customerName}
                      </span>
                    </div>
                    <div className="mt-2 pt-1.5 border-t border-slate-100 flex items-center justify-between text-[10px] text-slate-400">
                      <span>Cửa xoay A &amp; B</span>
                      <span>Hết hạn: 23:59 hôm nay</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="text-center pt-2 text-xs text-slate-400">
            <p>Cảm ơn Quý khách đã đồng hành cùng GYMMAX!</p>
            <p className="text-[11px] text-slate-400">Vui lòng giữ lại hóa đơn để đối chiếu khi cần.</p>
          </div>
        </div>

        <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={handlePrint}
            className="flex items-center gap-2 px-4 py-2.5 rounded-[12px] bg-slate-200 hover:bg-slate-300 text-slate-800 text-xs font-bold transition-all shadow-xs"
          >
            <Printer className="w-4 h-4 text-slate-700" />
            <span>In hóa đơn</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-[12px] border border-slate-300 hover:bg-slate-100 text-slate-700 text-xs font-bold transition-all"
            >
              Đóng
            </button>
            <button
              type="button"
              onClick={onNewOrder}
              className="flex items-center gap-1.5 px-5 py-2.5 rounded-[12px] bg-[#064343] hover:bg-[#085a5a] text-white text-xs font-bold transition-all shadow-md shadow-emerald-950/20"
            >
              <Sparkles className="w-4 h-4 text-emerald-300" />
              <span>Tạo đơn hàng mới</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default PosReceiptModal;
