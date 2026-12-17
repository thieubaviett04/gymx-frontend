'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useSearchParams } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter, usePathname } from '@/i18n/routing';
import { useUiStore } from '@/lib/store/uiStore';
import { adminMemberService, employeeService } from '@/lib/api';
import { getErrorMessage } from '@/lib/utils/error-helper';
import {
  Alert,
  DatePicker,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui';
import { FolderOpenIcon } from '@/components/ui/icons';
import { CUSTOMER_SOURCE_OPTIONS, MEMBER_GENDER_OPTIONS, type CreateMemberRequest } from '@/types/member';
import { ProvinceCombobox, WardCombobox } from './VietnamAddressInputs';

const INITIAL_FORM: CreateMemberRequest = {
  fullName: '',
  email: '',
  phoneNumber: '',
  gender: '',
  dateOfBirth: '',
  nationalId: '',
  province: '',
  ward: '',
  customerSource: '',
  assignedEmployeeId: '',
  referredByMemberId: '',
  address: '',
  emergencyContactName: '',
  emergencyContactPhone: '',
  emergencyContactRelation: '',
  healthNote: '',
};

type MemberFormErrors = Partial<Record<keyof CreateMemberRequest, string>>;

function validateMemberForm(data: CreateMemberRequest): MemberFormErrors {
  const errs: MemberFormErrors = {};
  if (!data.fullName.trim()) {
    errs.fullName = 'Họ và tên hội viên không được để trống.';
  }
  if (!data.phoneNumber.trim()) {
    errs.phoneNumber = 'Vui lòng nhập số điện thoại.';
  } else if (!/^0\d{9}$/.test(data.phoneNumber.trim())) {
    errs.phoneNumber = 'Số điện thoại phải gồm 10 chữ số bắt đầu bằng 0.';
  }
  if (
    data.email?.trim() &&
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email.trim())
  ) {
    errs.email = 'Email không hợp lệ.';
  }
  if (
    data.emergencyContactPhone?.trim() &&
    !/^0\d{9}$/.test(data.emergencyContactPhone.trim())
  ) {
    errs.emergencyContactPhone = 'Số điện thoại liên hệ khẩn cấp không hợp lệ.';
  }
  return errs;
}

export function CreateMemberForm() {
  const router = useRouter();
  const pathname = usePathname() || '';
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const setHeaderRightContent = useUiStore((s) => s.setHeaderRightContent);

  const baseMembersPath = pathname.includes('/receptionist')
    ? '/receptionist/members'
    : '/admin/members';

  const [formData, setFormData] = useState<CreateMemberRequest>(() => {
    const rawSource = (searchParams.get('customerSource') || '').trim().toUpperCase();
    const matchedSource = CUSTOMER_SOURCE_OPTIONS.some((opt) => opt.value === rawSource)
      ? rawSource
      : '';
    return {
      ...INITIAL_FORM,
      fullName: searchParams.get('fullName') || '',
      phoneNumber: searchParams.get('phone') || '',
      email: searchParams.get('email') || '',
      customerSource: matchedSource,
    };
  });
  const [errors, setErrors] = useState<MemberFormErrors>({});
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const { data: employeesRes } = useQuery({
    queryKey: ['employees-lookup', 'RECEPTIONIST'],
    queryFn: () => employeeService.lookup('RECEPTIONIST'),
  });
  const activeEmployees = employeesRes?.data ?? [];

  const { data: membersRes } = useQuery({
    queryKey: ['admin-members-referrer-select'],
    queryFn: () => adminMemberService.list({ pageSize: 100 }),
  });
  const referrerMembers = membersRes?.data?.items ?? [];

  const showToast = useCallback((type: 'success' | 'error', message: string) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 4000);
  }, []);

  const changeField = useCallback(
    <K extends keyof CreateMemberRequest>(field: K, value: CreateMemberRequest[K]) => {
      setFormData((prev) => ({ ...prev, [field]: value }));
      setErrors((prev) => {
        if (!prev[field]) return prev;
        const next = { ...prev };
        delete next[field];
        return next;
      });
    },
    []
  );

  const handleCancel = useCallback(() => {
    router.push(baseMembersPath);
  }, [router, baseMembersPath]);

  const createMutation = useMutation({
    mutationFn: (payload: CreateMemberRequest) => adminMemberService.create(payload),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['admin-members'] });
      const newMemberId = res?.data?.id;
      const msg = res?.message || 'Thêm mới hội viên thành công';
      showToast('success', msg);
      try {
        sessionStorage.setItem('gymx_member_flash', msg);
      } catch {}

      setTimeout(() => {
        if (newMemberId) {
          router.push(`${baseMembersPath}/${newMemberId}`);
        } else {
          router.push(baseMembersPath);
        }
      }, 600);
    },
    onError: (err: unknown) => {
      showToast('error', getErrorMessage(err) || 'Có lỗi xảy ra khi tạo hội viên');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
  });

  const handleSubmit = useCallback(
    (e?: React.FormEvent) => {
      if (e) e.preventDefault();
      setToast(null);

      const validationErrors = validateMemberForm(formData);
      setErrors(validationErrors);

      if (Object.keys(validationErrors).length > 0) {
        const firstKey = Object.keys(validationErrors)[0];
        setTimeout(() => {
          const el =
            document.getElementById(firstKey) ||
            document.querySelector(`[name="${firstKey}"]`);
          el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }, 100);
        return;
      }

      const payload: CreateMemberRequest = {
        fullName: formData.fullName.trim(),
        phoneNumber: formData.phoneNumber.trim(),
        email: formData.email?.trim() || undefined,
        gender: formData.gender || undefined,
        dateOfBirth: formData.dateOfBirth || undefined,
        nationalId: formData.nationalId?.trim() || undefined,
        province: formData.province?.trim() || undefined,
        ward: formData.ward?.trim() || undefined,
        customerSource: formData.customerSource || undefined,
        assignedEmployeeId: formData.assignedEmployeeId || undefined,
        referredByMemberId: formData.referredByMemberId || undefined,
        address: formData.address?.trim() || undefined,
        emergencyContactName: formData.emergencyContactName?.trim() || undefined,
        emergencyContactPhone: formData.emergencyContactPhone?.trim() || undefined,
        emergencyContactRelation: formData.emergencyContactRelation?.trim() || undefined,
        healthNote: formData.healthNote?.trim() || undefined,
      };

      createMutation.mutate(payload);
    },
    [formData, createMutation]
  );

  const handleSubmitRef = useRef(handleSubmit);
  handleSubmitRef.current = handleSubmit;

  useEffect(() => {
    setHeaderRightContent(
      <div className="flex items-center gap-2.5 sm:gap-3">
        <button
          type="button"
          onClick={handleCancel}
          disabled={createMutation.isPending}
          className="h-[38px] min-[1680px]:h-[44px] px-3.5 min-[1680px]:px-5 bg-white hover:bg-slate-50 border border-[#E2E8F0] text-[#2F3D50] text-[13px] min-[1680px]:text-[14px] font-normal leading-[20px] rounded-[10px] shadow-2xs transition-all cursor-pointer inline-flex items-center justify-center active:scale-[0.98] disabled:opacity-50"
        >
          <span>Hủy bỏ</span>
        </button>

        <button
          type="button"
          onClick={() => handleSubmitRef.current()}
          disabled={createMutation.isPending}
          className="h-[38px] min-[1680px]:h-[44px] px-3.5 min-[1680px]:px-5 bg-[#064343] hover:bg-[#053737] text-white text-[13px] min-[1680px]:text-[14px] font-normal leading-[20px] tracking-[0.01em] rounded-[10px] shadow-2xs transition-all cursor-pointer inline-flex items-center gap-2 active:scale-[0.98] disabled:opacity-60 disabled:cursor-not-allowed"
        >
          {createMutation.isPending ? (
            <>
              <Loader2 className="w-[18px] h-[18px] animate-spin text-white" />
              <span>Đang lưu...</span>
            </>
          ) : (
            <>
              <FolderOpenIcon className="w-[18px] h-[18px] text-white" />
              <span>Lưu lại</span>
            </>
          )}
        </button>
      </div>
    );

    return () => {
      setHeaderRightContent(null);
    };
  }, [createMutation.isPending, handleCancel, setHeaderRightContent]);

  return (
    <div className="w-full flex-1 flex flex-col min-h-full">
      {toast && (
        <div className="fixed top-3.5 md:top-4 left-1/2 lg:left-[calc(50%+130px)] -translate-x-1/2 z-[100] max-w-[90vw] md:max-w-[560px] w-auto pointer-events-auto animate-in fade-in slide-in-from-top-3 duration-200">
          <Alert
            size="sm"
            variant={toast.type === 'success' ? 'success' : 'danger'}
            onClose={() => setToast(null)}
            className="w-auto min-w-[280px] max-w-[90vw] md:max-w-[560px] shadow-[0px_8px_24px_rgba(0,0,0,0.15)] border border-[#E5E5E5] bg-white pr-3"
          >
            <p className="text-[13px] font-normal text-[#202939] leading-snug break-words">
              {toast.message}
            </p>
          </Alert>
        </div>
      )}

      <div className="relative w-full flex-1 min-h-[calc(100vh-140px)] min-[1680px]:min-h-[calc(100vh-150px)] bg-white rounded-[12px] px-4 sm:px-5 min-[1680px]:px-8 pt-4 min-[1680px]:pt-6 pb-12 min-[1680px]:pb-20 border border-[#E2E8F0] shadow-xs overflow-visible flex flex-col">
        <div className="flex flex-wrap items-center justify-between gap-3 min-[1680px]:gap-4 mb-4 min-[1680px]:mb-5">
          <div className="relative flex items-center min-h-[24px] min-[1680px]:min-h-[28px]">
            <span className="absolute -left-4 sm:-left-5 min-[1680px]:-left-8 top-1/2 -translate-y-1/2 w-[4px] h-5 min-[1680px]:h-6 bg-[#064343] rounded-none pointer-events-none" />
            <h2 className="text-[17px] min-[1680px]:text-[20px] font-bold text-[#011010] leading-none tracking-[-0.025em]">
              Thêm mới hội viên
            </h2>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col space-y-4 min-[1680px]:space-y-6">
          <div className="bg-white">
            <div className="border-b border-[#F1F5F9] pb-2 min-[1680px]:pb-2.5 mb-3.5 min-[1680px]:mb-5 mr-1 sm:mr-3 min-[1680px]:mr-5">
              <h4 className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#011010] tracking-[-0.0074em] uppercase">
                THÔNG TIN CƠ BẢN
              </h4>
            </div>

            <div className="px-1 sm:px-3 min-[1680px]:px-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-4 min-[1680px]:gap-x-8 gap-y-3 min-[1680px]:gap-y-5">
              <div className="flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0">
                <label htmlFor="fullName" className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939] flex items-center gap-1">
                  Họ và tên hội viên <span className="text-[#EE0033]">*</span>
                </label>
                <div
                  className={`h-[38px] min-[1680px]:h-[42px] px-3 min-[1680px]:px-3.5 py-2 border rounded-[8px] flex items-center transition-colors ${
                    errors.fullName
                      ? 'border-[#EE464C] bg-[#FFF5F5] focus-within:border-[#EE464C]'
                      : 'border-slate-200 bg-slate-50 focus-within:bg-white focus-within:border-[#064343] focus-within:ring-1 focus-within:ring-[#064343]'
                  }`}
                >
                  <input
                    id="fullName"
                    name="fullName"
                    type="text"
                    value={formData.fullName}
                    onChange={(e) => changeField('fullName', e.target.value)}
                    placeholder="Nhập họ và tên"
                    className="w-full bg-transparent text-[13px] min-[1680px]:text-[14px] text-[#202939] placeholder:text-[#697586] outline-none"
                  />
                </div>
                {errors.fullName && (
                  <p className="text-[11.5px] min-[1680px]:text-[12px] text-[#EE464C] font-normal leading-none mt-1.5 animate-in fade-in duration-200">
                    {errors.fullName}
                  </p>
                )}
              </div>

              <div className="flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0">
                <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939]">Giới tính</label>
                <Select
                  value={formData.gender || ''}
                  onValueChange={(val) => changeField('gender', val)}
                >
                  <SelectTrigger className="h-[38px] min-[1680px]:h-[42px] w-full rounded-[8px] border-slate-200 bg-slate-50 px-3 min-[1680px]:px-3.5 py-2 text-[13px] min-[1680px]:text-[14px] text-[#2F3D50] shadow-none focus:bg-white focus:border-[#064343] focus:ring-1 focus:ring-[#064343]">
                    <SelectValue placeholder="Chọn giới tính" />
                  </SelectTrigger>
                  <SelectContent>
                    {MEMBER_GENDER_OPTIONS.map((g) => (
                      <SelectItem key={g.value} value={g.value}>
                        {g.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0">
                <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939]">Ngày sinh</label>
                <DatePicker
                  id="dateOfBirth"
                  className="h-[38px] min-[1680px]:h-[42px] w-full bg-slate-50 border-slate-200 text-[13px] min-[1680px]:text-[14px]"
                  value={formData.dateOfBirth || ''}
                  onChange={(val) => changeField('dateOfBirth', val)}
                  placeholder="Chọn ngày sinh"
                />
              </div>

              <div className="flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0">
                <label htmlFor="nationalId" className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939]">
                  Số CCCD/CMND
                </label>
                <div className="h-[38px] min-[1680px]:h-[42px] px-3 min-[1680px]:px-3.5 py-2 border border-slate-200 bg-slate-50 rounded-[8px] flex items-center transition-colors focus-within:bg-white focus-within:border-[#064343] focus-within:ring-1 focus-within:ring-[#064343]">
                  <input
                    id="nationalId"
                    name="nationalId"
                    type="text"
                    value={formData.nationalId || ''}
                    onChange={(e) => changeField('nationalId', e.target.value)}
                    placeholder="Nhập số CCCD/CMND"
                    className="w-full bg-transparent text-[13px] min-[1680px]:text-[14px] text-[#202939] placeholder:text-[#697586] outline-none"
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white">
            <div className="border-b border-[#F1F5F9] pb-2 min-[1680px]:pb-2.5 mb-3.5 min-[1680px]:mb-5 mr-1 sm:mr-3 min-[1680px]:mr-5">
              <h4 className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#011010] tracking-[-0.0074em] uppercase">
                THÔNG TIN LIÊN LẠC
              </h4>
            </div>

            <div className="px-1 sm:px-3 min-[1680px]:px-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-4 min-[1680px]:gap-x-8 gap-y-3 min-[1680px]:gap-y-5">
              <div className="flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0">
                <label htmlFor="phoneNumber" className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939] flex items-center gap-1">
                  Số điện thoại <span className="text-[#EE0033]">*</span>
                </label>
                <div
                  className={`h-[38px] min-[1680px]:h-[42px] px-3 min-[1680px]:px-3.5 py-2 border rounded-[8px] flex items-center transition-colors ${
                    errors.phoneNumber
                      ? 'border-[#EE464C] bg-[#FFF5F5] focus-within:border-[#EE464C]'
                      : 'border-slate-200 bg-slate-50 focus-within:bg-white focus-within:border-[#064343] focus-within:ring-1 focus-within:ring-[#064343]'
                  }`}
                >
                  <input
                    id="phoneNumber"
                    name="phoneNumber"
                    type="tel"
                    value={formData.phoneNumber}
                    onChange={(e) => changeField('phoneNumber', e.target.value)}
                    placeholder="Nhập số điện thoại"
                    className="w-full bg-transparent text-[13px] min-[1680px]:text-[14px] text-[#202939] placeholder:text-[#697586] outline-none"
                  />
                </div>
                {errors.phoneNumber && (
                  <p className="text-[11.5px] min-[1680px]:text-[12px] text-[#EE464C] font-normal leading-none mt-1.5 animate-in fade-in duration-200">
                    {errors.phoneNumber}
                  </p>
                )}
              </div>

              <div className="flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0">
                <label htmlFor="email" className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939]">
                  Email
                </label>
                <div
                  className={`h-[38px] min-[1680px]:h-[42px] px-3 min-[1680px]:px-3.5 py-2 border rounded-[8px] flex items-center transition-colors ${
                    errors.email
                      ? 'border-[#EE464C] bg-[#FFF5F5] focus-within:border-[#EE464C]'
                      : 'border-slate-200 bg-slate-50 focus-within:bg-white focus-within:border-[#064343] focus-within:ring-1 focus-within:ring-[#064343]'
                  }`}
                >
                  <input
                    id="email"
                    name="email"
                    type="email"
                    value={formData.email || ''}
                    onChange={(e) => changeField('email', e.target.value)}
                    placeholder="Nhập email"
                    className="w-full bg-transparent text-[13px] min-[1680px]:text-[14px] text-[#202939] placeholder:text-[#697586] outline-none"
                  />
                </div>
                {errors.email && (
                  <p className="text-[11.5px] min-[1680px]:text-[12px] text-[#EE464C] font-normal leading-none mt-1.5 animate-in fade-in duration-200">
                    {errors.email}
                  </p>
                )}
              </div>

              <div className="flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0">
                <label htmlFor="province" className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939]">
                  Tỉnh/Thành phố
                </label>
                <ProvinceCombobox
                  id="province"
                  value={formData.province || ''}
                  onChange={(val) => {
                    changeField('province', val);
                    if (val !== formData.province) {
                      changeField('ward', '');
                    }
                  }}
                />
              </div>

              <div className="flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0">
                <label htmlFor="ward" className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939]">
                  Phường/Xã
                </label>
                <WardCombobox
                  id="ward"
                  province={formData.province || ''}
                  value={formData.ward || ''}
                  onChange={(val) => changeField('ward', val)}
                />
              </div>

              <div className="flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0">
                <label htmlFor="address" className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939]">
                  Địa chỉ
                </label>
                <div className="h-[38px] min-[1680px]:h-[42px] px-3 min-[1680px]:px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-[8px] flex items-center transition-colors focus-within:bg-white focus-within:border-[#064343] focus-within:ring-1 focus-within:ring-[#064343]">
                  <input
                    id="address"
                    name="address"
                    type="text"
                    value={formData.address || ''}
                    onChange={(e) => changeField('address', e.target.value)}
                    placeholder="Nhập địa chỉ"
                    className="w-full bg-transparent text-[13px] min-[1680px]:text-[14px] text-[#202939] placeholder:text-[#697586] outline-none"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0">
                <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939]">Nguồn khách hàng</label>
                <Select
                  value={formData.customerSource || ''}
                  onValueChange={(val) => changeField('customerSource', val)}
                >
                  <SelectTrigger className="h-[38px] min-[1680px]:h-[42px] w-full rounded-[8px] border-slate-200 bg-slate-50 px-3 min-[1680px]:px-3.5 py-2 text-[13px] min-[1680px]:text-[14px] text-[#2F3D50] shadow-none focus:bg-white focus:border-[#064343] focus:ring-1 focus:ring-[#064343]">
                    <SelectValue placeholder="Chọn nguồn..." />
                  </SelectTrigger>
                  <SelectContent>
                    {CUSTOMER_SOURCE_OPTIONS.map((src) => (
                      <SelectItem key={src.value} value={src.value}>
                        {src.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0">
                <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939]">Nhân viên phụ trách</label>
                <Select
                  value={formData.assignedEmployeeId || ''}
                  onValueChange={(val) => changeField('assignedEmployeeId', val)}
                >
                  <SelectTrigger className="h-[38px] min-[1680px]:h-[42px] w-full rounded-[8px] border-slate-200 bg-slate-50 px-3 min-[1680px]:px-3.5 py-2 text-[13px] min-[1680px]:text-[14px] text-[#2F3D50] shadow-none focus:bg-white focus:border-[#064343] focus:ring-1 focus:ring-[#064343]">
                    <SelectValue placeholder="Chọn nhân viên phụ trách" />
                  </SelectTrigger>
                  <SelectContent>
                    {activeEmployees.map((emp) => (
                      <SelectItem key={emp.id} value={emp.id}>
                        {emp.fullName} ({emp.employeeCode})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0">
                <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939]">Người giới thiệu</label>
                <Select
                  value={formData.referredByMemberId || ''}
                  onValueChange={(val) => changeField('referredByMemberId', val)}
                >
                  <SelectTrigger className="h-[38px] min-[1680px]:h-[42px] w-full rounded-[8px] border-slate-200 bg-slate-50 px-3 min-[1680px]:px-3.5 py-2 text-[13px] min-[1680px]:text-[14px] text-[#2F3D50] shadow-none focus:bg-white focus:border-[#064343] focus:ring-1 focus:ring-[#064343]">
                    <SelectValue placeholder="Chọn hội viên giới thiệu..." />
                  </SelectTrigger>
                  <SelectContent>
                    {referrerMembers.map((m) => (
                      <SelectItem key={m.id} value={m.id}>
                        {m.fullName} ({m.memberCode})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          <div className="bg-white">
            <div className="border-b border-[#F1F5F9] pb-2 min-[1680px]:pb-2.5 mb-3.5 min-[1680px]:mb-5 mr-1 sm:mr-3 min-[1680px]:mr-5">
              <h4 className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#011010] tracking-[-0.0074em] uppercase">
                THÔNG TIN KHẨN CẤP &amp; SỨC KHỎE
              </h4>
            </div>

            <div className="px-1 sm:px-3 min-[1680px]:px-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-4 min-[1680px]:gap-x-8 gap-y-3 min-[1680px]:gap-y-5">
              <div className="flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0">
                <label htmlFor="emergencyContactName" className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939]">
                  Người liên hệ khẩn cấp
                </label>
                <div className="h-[38px] min-[1680px]:h-[42px] px-3 min-[1680px]:px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-[8px] flex items-center transition-colors focus-within:bg-white focus-within:border-[#064343] focus-within:ring-1 focus-within:ring-[#064343]">
                  <input
                    id="emergencyContactName"
                    name="emergencyContactName"
                    type="text"
                    value={formData.emergencyContactName || ''}
                    onChange={(e) => changeField('emergencyContactName', e.target.value)}
                    placeholder="Nhập họ tên người liên hệ"
                    className="w-full bg-transparent text-[13px] min-[1680px]:text-[14px] text-[#202939] placeholder:text-[#697586] outline-none"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0">
                <label htmlFor="emergencyContactPhone" className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939]">
                  SĐT liên hệ khẩn cấp
                </label>
                <div
                  className={`h-[38px] min-[1680px]:h-[42px] px-3 min-[1680px]:px-3.5 py-2 border rounded-[8px] flex items-center transition-colors ${
                    errors.emergencyContactPhone
                      ? 'border-[#EE464C] bg-[#FFF5F5] focus-within:border-[#EE464C]'
                      : 'border-slate-200 bg-slate-50 focus-within:bg-white focus-within:border-[#064343] focus-within:ring-1 focus-within:ring-[#064343]'
                  }`}
                >
                  <input
                    id="emergencyContactPhone"
                    name="emergencyContactPhone"
                    type="tel"
                    value={formData.emergencyContactPhone || ''}
                    onChange={(e) => changeField('emergencyContactPhone', e.target.value)}
                    placeholder="Nhập số điện thoại liên hệ"
                    className="w-full bg-transparent text-[13px] min-[1680px]:text-[14px] text-[#202939] placeholder:text-[#697586] outline-none"
                  />
                </div>
                {errors.emergencyContactPhone && (
                  <p className="text-[11.5px] min-[1680px]:text-[12px] text-[#EE464C] font-normal leading-none mt-1.5 animate-in fade-in duration-200">
                    {errors.emergencyContactPhone}
                  </p>
                )}
              </div>

              <div className="flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0">
                <label htmlFor="emergencyContactRelation" className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939]">
                  Quan hệ với hội viên
                </label>
                <div className="h-[38px] min-[1680px]:h-[42px] px-3 min-[1680px]:px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-[8px] flex items-center transition-colors focus-within:bg-white focus-within:border-[#064343] focus-within:ring-1 focus-within:ring-[#064343]">
                  <input
                    id="emergencyContactRelation"
                    name="emergencyContactRelation"
                    type="text"
                    value={formData.emergencyContactRelation || ''}
                    onChange={(e) => changeField('emergencyContactRelation', e.target.value)}
                    placeholder="VD: Vợ/Chồng, Anh/Em..."
                    className="w-full bg-transparent text-[13px] min-[1680px]:text-[14px] text-[#202939] placeholder:text-[#697586] outline-none"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0">
                <label htmlFor="healthNote" className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939]">
                  Ghi chú sức khỏe
                </label>
                <div className="h-[38px] min-[1680px]:h-[42px] px-3 min-[1680px]:px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-[8px] flex items-center transition-colors focus-within:bg-white focus-within:border-[#064343] focus-within:ring-1 focus-within:ring-[#064343]">
                  <input
                    id="healthNote"
                    name="healthNote"
                    type="text"
                    placeholder="Tiền sử chấn thương, bệnh lý cần lưu ý..."
                    className="w-full bg-transparent outline-none text-[13px] min-[1680px]:text-[14px] text-[#202939] placeholder:text-[#697586]"
                    value={formData.healthNote || ''}
                    onChange={(e) => changeField('healthNote', e.target.value)}
                  />
                </div>
              </div>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

export default CreateMemberForm;
