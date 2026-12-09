'use client';

import React, { useState } from 'react';
import { X, Loader2 } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui';
import type { CreateMemberRequest } from '@/types/member';
import { MEMBER_GENDER_OPTIONS } from '@/types/member';

interface CreateMemberModalProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (payload: CreateMemberRequest) => Promise<void>;
  isLoading?: boolean;
}

const INITIAL: CreateMemberRequest = {
  fullName: '',
  email: '',
  phoneNumber: '',
  gender: '',
  dateOfBirth: '',
  address: '',
  emergencyContactName: '',
  emergencyContactPhone: '',
  healthNote: '',
};

type Errors = Partial<Record<keyof CreateMemberRequest, string>>;

function validate(data: CreateMemberRequest): Errors {
  const errs: Errors = {};
  if (!data.fullName.trim()) errs.fullName = 'Vui lòng nhập họ tên';
  if (data.email?.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email.trim())) errs.email = 'Email không hợp lệ';
  if (!data.phoneNumber.trim()) errs.phoneNumber = 'Vui lòng nhập số điện thoại';
  else if (!/^0\d{9}$/.test(data.phoneNumber)) errs.phoneNumber = 'SĐT phải 10 chữ số bắt đầu bằng 0';
  return errs;
}

export function CreateMemberModal({ open, onClose, onSubmit, isLoading }: CreateMemberModalProps) {
  const [form, setForm] = useState<CreateMemberRequest>(INITIAL);
  const [errors, setErrors] = useState<Errors>({});

  if (!open) return null;

  const field = (key: keyof CreateMemberRequest) => ({
    value: (form[key] as string) ?? '',
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      setForm((prev) => ({ ...prev, [key]: e.target.value }));
      if (errors[key]) setErrors((prev) => ({ ...prev, [key]: undefined }));
    },
  });

  const handleSubmit = async () => {
    const errs = validate(form);
    if (Object.keys(errs).length > 0) { setErrors(errs); return; }
    await onSubmit(form);
  };

  const handleClose = () => { setForm(INITIAL); setErrors({}); onClose(); };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
      <div className="bg-white rounded-[12px] shadow-xl w-full max-w-[600px] min-[1680px]:max-w-[640px] max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between px-5 min-[1680px]:px-6 py-4 min-[1680px]:py-5 border-b border-[#E2E8F0]">
          <h3 className="text-[15.5px] min-[1680px]:text-[17px] font-bold text-[#011010]">Thêm hội viên mới</h3>
          <button type="button" onClick={handleClose} className="w-8 h-8 rounded-[6px] hover:bg-slate-100 inline-flex items-center justify-center transition-colors">
            <X className="w-4 h-4 text-[#64748B]" />
          </button>
        </div>

        <div className="px-5 min-[1680px]:px-6 py-4 min-[1680px]:py-5 flex flex-col gap-4 min-[1680px]:gap-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 min-[1680px]:gap-4">
            {[
              { key: 'fullName' as const, label: 'Họ và tên', required: true, type: 'text', placeholder: 'Nguyễn Văn A' },
              { key: 'email' as const, label: 'Email', required: false, type: 'email', placeholder: 'nguyenvana@gmail.com' },
              { key: 'phoneNumber' as const, label: 'Số điện thoại', required: true, type: 'tel', placeholder: '0987654321' },
              { key: 'dateOfBirth' as const, label: 'Ngày sinh', required: false, type: 'date', placeholder: '' },
              { key: 'address' as const, label: 'Địa chỉ', required: false, type: 'text', placeholder: '123 Đường Láng, Hà Nội' },
            ].map(({ key, label, required, type, placeholder }) => (
              <div key={key} className="flex flex-col gap-1 min-[1680px]:gap-1.5">
                <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939]">
                  {label} {required && <span className="text-[#EE0033]">*</span>}
                </label>
                <div className={`h-[38px] min-[1680px]:h-[40px] px-3 border rounded-[8px] flex items-center ${errors[key] ? 'border-red-400 bg-red-50/20' : 'border-[#E2E8F0] focus-within:border-[#064343] focus-within:ring-1 focus-within:ring-[#064343]'}`}>
                  <input type={type} placeholder={placeholder} className="w-full bg-transparent outline-none text-[12.5px] min-[1680px]:text-[13px] text-[#202939]" {...field(key)} />
                </div>
                {errors[key] && <p className="text-[11px] text-red-500">{errors[key]}</p>}
              </div>
            ))}

            <div className="flex flex-col gap-1 min-[1680px]:gap-1.5">
              <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939]">Giới tính</label>
              <Select value={form.gender || ''} onValueChange={(v) => setForm((p) => ({ ...p, gender: v }))}>
                <SelectTrigger className="h-[38px] min-[1680px]:h-[40px] rounded-[8px] border-[#E2E8F0] text-[12.5px] min-[1680px]:text-[13px]">
                  <SelectValue placeholder="Chọn giới tính" />
                </SelectTrigger>
                <SelectContent>
                  {MEMBER_GENDER_OPTIONS.map((o) => (
                    <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 min-[1680px]:gap-4">
            {[
              { key: 'emergencyContactName' as const, label: 'Người liên hệ khẩn cấp', placeholder: 'Nguyễn Văn B' },
              { key: 'emergencyContactPhone' as const, label: 'SĐT liên hệ khẩn cấp', placeholder: '0912345678' },
            ].map(({ key, label, placeholder }) => (
              <div key={key} className="flex flex-col gap-1 min-[1680px]:gap-1.5">
                <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939]">{label}</label>
                <div className="h-[38px] min-[1680px]:h-[40px] px-3 border border-[#E2E8F0] rounded-[8px] flex items-center focus-within:border-[#064343] focus-within:ring-1 focus-within:ring-[#064343]">
                  <input type="text" placeholder={placeholder} className="w-full bg-transparent outline-none text-[12.5px] min-[1680px]:text-[13px] text-[#202939]" {...field(key)} />
                </div>
              </div>
            ))}
          </div>

          <div className="flex flex-col gap-1 min-[1680px]:gap-1.5">
            <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939]">Ghi chú sức khỏe</label>
            <div className="border border-[#E2E8F0] rounded-[8px] focus-within:border-[#064343] focus-within:ring-1 focus-within:ring-[#064343] p-2.5 min-[1680px]:p-3">
              <textarea
                rows={3}
                placeholder="Tiền sử chấn thương, bệnh lý cần lưu ý..."
                className="w-full bg-transparent outline-none text-[12.5px] min-[1680px]:text-[13px] text-[#202939] resize-none"
                value={form.healthNote ?? ''}
                onChange={(e) => setForm((p) => ({ ...p, healthNote: e.target.value }))}
              />
            </div>
          </div>
        </div>

        <div className="flex flex-nowrap items-center justify-end gap-2.5 min-[1680px]:gap-3 px-5 min-[1680px]:px-6 py-3 min-[1680px]:py-4 border-t border-[#E2E8F0]">
          <button type="button" onClick={handleClose} disabled={isLoading} className="h-[36px] min-[1680px]:h-[40px] px-4 min-[1680px]:px-5 border border-[#CDD5DF] text-[#525252] text-[12.5px] min-[1680px]:text-[13px] rounded-[8px] hover:bg-slate-50 transition-colors shrink-0 disabled:opacity-50">
            Hủy
          </button>
          <button type="button" onClick={handleSubmit} disabled={isLoading} className="h-[36px] min-[1680px]:h-[40px] min-w-[110px] min-[1680px]:min-w-[120px] px-4 min-[1680px]:px-5 bg-[#064343] hover:bg-[#053737] text-white text-[12.5px] min-[1680px]:text-[13px] rounded-[8px] inline-flex items-center justify-center gap-2 transition-all shrink-0 disabled:opacity-60">
            {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
            {isLoading ? 'Đang tạo...' : 'Tạo hội viên'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default CreateMemberModal;
