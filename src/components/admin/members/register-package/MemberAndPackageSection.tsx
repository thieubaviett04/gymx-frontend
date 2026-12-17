'use client';

import React from 'react';
import { Check, ChevronDown, Loader2, Search, X } from 'lucide-react';
import { Link } from '@/i18n/routing';
import { useRoleBasePath } from '@/lib/hooks';
import {
  DatePicker,
  NumberStepper,
  Popover,
  PopoverContent,
  PopoverTrigger,
  Switch,
} from '@/components/ui';
import { formatSalaryNumber, formatDate, cn } from '@/lib/utils';
import {
  MEMBER_STATUS_LABELS,
  formatMemberGender,
  type MemberDetail,
  type MemberPackageDetail,
  type MemberSummary,
} from '@/types/member';
import { isPtPackage, type PackageSummary } from '@/types/package';
import { getDurationDays, type RegisterFieldErrors } from './useRegisterMemberPackage';

export function FormReadOnlyField({
  label,
  labelRight,
  value,
  placeholder = 'Chưa chọn',
  required = false,
  suffix,
  highlight = false,
  className,
}: {
  label: string;
  labelRight?: React.ReactNode;
  value?: string | null;
  placeholder?: string;
  required?: boolean;
  suffix?: string;
  highlight?: boolean;
  className?: string;
}) {
  const hasValue = Boolean(value && value.trim() !== '');
  return (
    <div className={cn('flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0', className)}>
      <div className="flex items-center justify-between gap-2 min-w-0">
        <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939] flex items-center gap-1 shrink-0">
          <span>{label}</span>
          {required && <span className="text-[#EE0033]">*</span>}
        </label>
        {labelRight}
      </div>
      <div className="h-[38px] min-[1680px]:h-[42px] px-3 min-[1680px]:px-3.5 bg-slate-50 border border-slate-200 rounded-[8px] flex items-center justify-between transition-colors">
        <span
          className={cn(
            'text-[13px] min-[1680px]:text-[14px] truncate',
            !hasValue
              ? 'text-slate-400 font-normal'
              : highlight
                ? 'text-[#064343] font-semibold'
                : 'text-[#202939] font-normal'
          )}
          title={hasValue ? value || undefined : undefined}
        >
          {hasValue ? value : placeholder}
        </span>
        {suffix && (
          <div className="flex items-center gap-2 pl-2 select-none shrink-0">
            <div className="w-[1px] h-4 bg-[#CDD5DF]" />
            <span className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#064343]">{suffix}</span>
          </div>
        )}
      </div>
    </div>
  );
}

interface MemberAndPackageSectionProps {
  activeMemberId: string;
  member: MemberDetail | undefined;
  memberCandidates: MemberSummary[];
  isLoadingMembers: boolean;
  memberComboboxOpen: boolean;
  setMemberComboboxOpen: (open: boolean) => void;
  memberSearch: string;
  setMemberSearch: (val: string) => void;
  onSelectMember: (m: MemberSummary) => void;
  onClearMember: (e: React.MouseEvent) => void;
  onViewMemberProfile: () => void;

  selectedPackage: PackageSummary | null;
  filteredPackages: PackageSummary[];
  isLoadingPackages: boolean;
  packageComboboxOpen: boolean;
  setPackageComboboxOpen: (open: boolean) => void;
  packageSearch: string;
  setPackageSearch: (val: string) => void;
  onSelectPackage: (pkg: PackageSummary) => void;
  onClearPackage: (e: React.MouseEvent) => void;
  duplicateActivePackage: MemberPackageDetail | null;

  isPt: boolean;
  durationDays: number;
  startDate: string;
  todayDate: Date;
  todayStr: string;
  isActivateNow: boolean;
  calculatedEndDate: string;
  bonusMonths: number | '';
  setBonusMonths: (val: number | '') => void;
  bonusSessions: number | '';
  setBonusSessions: (val: number | '') => void;
  onToggleActivateNow: (checked: boolean) => void;
  onStartDateChange: (val: string) => void;
  onStartDateFocus: () => void;
  fieldErrors: RegisterFieldErrors;
}

export function MemberAndPackageSection({
  activeMemberId,
  member,
  memberCandidates,
  isLoadingMembers,
  memberComboboxOpen,
  setMemberComboboxOpen,
  memberSearch,
  setMemberSearch,
  onSelectMember,
  onClearMember,
  onViewMemberProfile,
  selectedPackage,
  filteredPackages,
  isLoadingPackages,
  packageComboboxOpen,
  setPackageComboboxOpen,
  packageSearch,
  setPackageSearch,
  onSelectPackage,
  onClearPackage,
  duplicateActivePackage,
  isPt,
  durationDays,
  startDate,
  todayDate,
  isActivateNow,
  calculatedEndDate,
  bonusMonths,
  setBonusMonths,
  bonusSessions,
  setBonusSessions,
  onToggleActivateNow,
  onStartDateChange,
  onStartDateFocus,
  fieldErrors,
}: MemberAndPackageSectionProps) {
  const { basePath } = useRoleBasePath();
  return (
    <>
      <section>
        <div className="px-1 sm:px-3 min-[1680px]:px-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-4 min-[1680px]:gap-x-8 gap-y-3 min-[1680px]:gap-y-5">
          <div className="flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0">
            <div className="flex items-center justify-between">
              <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939] flex items-center gap-1">
                Chọn hội viên <span className="text-[#EE0033]">*</span>
              </label>
              {member && (
                <button
                  type="button"
                  onClick={onViewMemberProfile}
                  className="text-[11.5px] min-[1680px]:text-[12px] font-medium text-[#064343] hover:underline cursor-pointer"
                >
                  Xem hồ sơ
                </button>
              )}
            </div>
            <Popover open={memberComboboxOpen} onOpenChange={setMemberComboboxOpen}>
              <PopoverTrigger asChild>
                <button
                  type="button"
                  role="combobox"
                  aria-expanded={memberComboboxOpen}
                  className={cn(
                    'flex h-[38px] min-[1680px]:h-[42px] w-full items-center justify-between rounded-[8px] border px-3 min-[1680px]:px-3.5 py-2 text-[13px] min-[1680px]:text-[14px] text-[#2F3D50] transition-colors outline-none cursor-pointer',
                    fieldErrors.member
                      ? 'border-[#EE464C] bg-[#FFF5F5]'
                      : memberComboboxOpen
                        ? 'border-[#064343] bg-white ring-1 ring-[#064343]'
                        : 'border-slate-200 bg-slate-50 hover:border-[#064343]'
                  )}
                >
                  <span className={cn('truncate', !member ? 'text-slate-400' : 'text-[#202939] font-medium')}>
                    {member ? member.fullName : 'Chọn hội viên'}
                  </span>
                  <div className="flex items-center gap-1 shrink-0 ml-2">
                    {member && (
                      <span
                        role="button"
                        tabIndex={-1}
                        onPointerDown={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                        }}
                        onMouseDown={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                        }}
                        onClick={onClearMember}
                        className="w-5 h-5 rounded-[6px] inline-flex items-center justify-center text-[#94A3B8] hover:bg-[#FEE2E2]/80 hover:text-[#EE0033] transition-colors cursor-pointer"
                        title="Bỏ chọn hội viên"
                      >
                        <X className="w-3.5 h-3.5 stroke-[2.2]" />
                      </span>
                    )}
                    <ChevronDown className="w-4 h-4 text-[#064343] stroke-[2.2]" />
                  </div>
                </button>
              </PopoverTrigger>

              <PopoverContent
                align="start"
                sideOffset={4}
                collisionPadding={12}
                className="w-[var(--radix-popover-trigger-width)] min-w-[300px] p-2 bg-white border border-[#E2E8F0] rounded-[10px] shadow-[0px_10px_30px_rgba(0,0,0,0.12)] z-50"
              >
                <div className="h-[34px] min-[1680px]:h-[38px] px-3 mb-2 bg-slate-50 border border-slate-200 rounded-[8px] flex items-center gap-2 focus-within:bg-white focus-within:border-[#064343] focus-within:ring-1 focus-within:ring-[#064343] transition-colors">
                  <Search className="w-4 h-4 text-[#697586] shrink-0" />
                  <input
                    type="text"
                    value={memberSearch}
                    onChange={(e) => setMemberSearch(e.target.value)}
                    placeholder="Tìm theo tên, SĐT hoặc mã hội viên..."
                    className="w-full bg-transparent text-[12.5px] min-[1680px]:text-[13.5px] text-[#202939] placeholder:text-[#697586] outline-none"
                    autoFocus
                  />
                </div>

                <div className="max-h-[240px] overflow-y-auto space-y-1">
                  {isLoadingMembers ? (
                    <div className="py-6 flex items-center justify-center gap-2 text-[12px] min-[1680px]:text-[13px] text-[#64748B]">
                      <Loader2 className="w-4 h-4 animate-spin text-[#064343]" />
                      <span>Đang tìm hội viên...</span>
                    </div>
                  ) : memberCandidates.length === 0 ? (
                    <div className="py-6 text-center text-[12px] min-[1680px]:text-[13px] text-[#64748B]">
                      Không tìm thấy hội viên phù hợp.
                    </div>
                  ) : (
                    memberCandidates.map((m) => {
                      const isCurrent = m.id === activeMemberId;
                      return (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => onSelectMember(m)}
                          className={cn(
                            'w-full px-3 py-2 rounded-[6px] text-left transition-colors cursor-pointer flex items-center justify-between gap-2',
                            isCurrent
                              ? 'bg-[#E3EDED] text-[#064343]'
                              : 'bg-white hover:bg-[#F0F5F5] text-[#202939]'
                          )}
                        >
                          <div className="min-w-0">
                            <p className="text-[12.5px] min-[1680px]:text-[13.5px] font-medium truncate">
                              {m.fullName}
                            </p>
                            <p className="text-[11.5px] min-[1680px]:text-[12px] text-[#64748B] truncate">
                              {m.memberCode} · {m.phoneNumber || 'Chưa chọn'}
                            </p>
                          </div>
                          {isCurrent && <Check className="w-4 h-4 text-[#064343] shrink-0" />}
                        </button>
                      );
                    })
                  )}
                </div>
              </PopoverContent>
            </Popover>

            {fieldErrors.member && (
              <p className="text-[11.5px] min-[1680px]:text-[12px] text-[#EE464C] font-normal leading-none mt-1.5 animate-in fade-in duration-200">
                {fieldErrors.member}
              </p>
            )}
          </div>

          <FormReadOnlyField label="Mã hội viên" value={member?.memberCode} placeholder="Chưa chọn" />
          <FormReadOnlyField label="Số điện thoại" value={member?.phoneNumber} placeholder="Chưa chọn" />
          <FormReadOnlyField label="Email" value={member?.email} placeholder="Chưa chọn" />
          <FormReadOnlyField
            label="Giới tính"
            value={member?.gender ? formatMemberGender(member.gender) : ''}
            placeholder="Chưa chọn"
          />
          <FormReadOnlyField
            label="Ngày tham gia"
            value={member?.joinedAt ? formatDate(member.joinedAt) : ''}
            placeholder="Chưa chọn"
          />
          <FormReadOnlyField label="Địa chỉ" value={member?.address} placeholder="Chưa chọn" />
          <FormReadOnlyField
            label="Trạng thái hội viên"
            value={member?.status ? (MEMBER_STATUS_LABELS[member.status] || member.status) : ''}
            placeholder="Chưa chọn"
          />
        </div>
      </section>

      <section className="space-y-3 min-[1680px]:space-y-4">
        <div className="border-b border-[#F1F5F9] pb-2 min-[1680px]:pb-2.5 flex items-center justify-between gap-2 mr-1 sm:mr-3 min-[1680px]:mr-5">
          <h3 className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#011010] tracking-[-0.0074em] uppercase">
            THÔNG TIN GÓI TẬP &amp; THỜI HẠN
          </h3>
          <div className="flex items-center gap-2.5 select-none">
            <label
              htmlFor="headerActivateNow"
              className="text-[12px] min-[1680px]:text-[12.5px] font-medium text-[#202939] cursor-pointer"
            >
              Kích hoạt ngay
            </label>
            <Switch
              id="headerActivateNow"
              checked={isActivateNow}
              onCheckedChange={(checked) => onToggleActivateNow(Boolean(checked))}
            />
          </div>
        </div>

        <div className="px-1 sm:px-3 min-[1680px]:px-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-4 min-[1680px]:gap-x-8 gap-y-3 min-[1680px]:gap-y-5">
          <div className="flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0">
            <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939] flex items-center gap-1">
              Gói tập <span className="text-[#EE0033]">*</span>
            </label>
            <Popover open={packageComboboxOpen} onOpenChange={setPackageComboboxOpen}>
              <PopoverTrigger asChild>
                <button
                  type="button"
                  role="combobox"
                  aria-expanded={packageComboboxOpen}
                  className={cn(
                    'flex h-[38px] min-[1680px]:h-[42px] w-full items-center justify-between rounded-[8px] border px-3 min-[1680px]:px-3.5 py-2 text-[13px] min-[1680px]:text-[14px] text-[#2F3D50] transition-colors outline-none cursor-pointer',
                    fieldErrors.package
                      ? 'border-[#EE464C] bg-[#FFF5F5]'
                      : packageComboboxOpen
                        ? 'border-[#064343] bg-white ring-1 ring-[#064343]'
                        : 'border-slate-200 bg-slate-50 hover:border-[#064343]'
                  )}
                >
                  <span className={cn('truncate', !selectedPackage && 'text-slate-400')}>
                    {selectedPackage
                      ? `${selectedPackage.name} (${selectedPackage.packageCode})`
                      : 'Chọn'}
                  </span>
                  <div className="flex items-center gap-1 shrink-0 ml-2">
                    {selectedPackage && (
                      <span
                        role="button"
                        tabIndex={-1}
                        onPointerDown={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                        }}
                        onMouseDown={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                        }}
                        onClick={onClearPackage}
                        className="w-5 h-5 rounded-[6px] inline-flex items-center justify-center text-[#94A3B8] hover:bg-[#FEE2E2]/80 hover:text-[#EE0033] transition-colors cursor-pointer"
                        title="Bỏ chọn gói tập"
                      >
                        <X className="w-3.5 h-3.5 stroke-[2.2]" />
                      </span>
                    )}
                    <ChevronDown className="w-4 h-4 text-[#064343] stroke-[2.2]" />
                  </div>
                </button>
              </PopoverTrigger>

              <PopoverContent
                align="start"
                sideOffset={4}
                collisionPadding={12}
                className="w-[var(--radix-popover-trigger-width)] min-w-[300px] p-2 bg-white border border-[#E2E8F0] rounded-[10px] shadow-[0px_10px_30px_rgba(0,0,0,0.12)] z-50"
              >
                <div className="h-[34px] min-[1680px]:h-[38px] px-3 mb-2 bg-slate-50 border border-slate-200 rounded-[8px] flex items-center gap-2 focus-within:bg-white focus-within:border-[#064343] focus-within:ring-1 focus-within:ring-[#064343] transition-colors">
                  <Search className="w-4 h-4 text-[#697586] shrink-0" />
                  <input
                    type="text"
                    value={packageSearch}
                    onChange={(e) => setPackageSearch(e.target.value)}
                    placeholder="Tìm theo tên hoặc mã gói..."
                    className="w-full bg-transparent text-[12.5px] min-[1680px]:text-[13.5px] text-[#202939] placeholder:text-[#697586] outline-none"
                    autoFocus
                  />
                </div>

                <div className="max-h-[240px] overflow-y-auto space-y-1">
                  {isLoadingPackages ? (
                    <div className="py-6 flex items-center justify-center gap-2 text-[12px] min-[1680px]:text-[13px] text-[#64748B]">
                      <Loader2 className="w-4 h-4 animate-spin text-[#064343]" />
                      <span>Đang tải danh sách gói...</span>
                    </div>
                  ) : filteredPackages.length === 0 ? (
                    <div className="py-6 text-center text-[12px] min-[1680px]:text-[13px] text-[#64748B]">
                      Không tìm thấy gói tập phù hợp.
                    </div>
                  ) : (
                    filteredPackages.map((pkg) => {
                      const isCurrent = selectedPackage?.id === pkg.id;
                      const pkgDays = getDurationDays(pkg);
                      return (
                        <button
                          key={pkg.id}
                          type="button"
                          onClick={() => onSelectPackage(pkg)}
                          className={cn(
                            'w-full px-3 py-2 rounded-[6px] text-left transition-colors cursor-pointer flex items-center justify-between gap-2',
                            isCurrent
                              ? 'bg-[#E3EDED] text-[#064343]'
                              : 'bg-white hover:bg-[#F0F5F5] text-[#202939]'
                          )}
                        >
                          <div className="min-w-0">
                            <p className="text-[12.5px] min-[1680px]:text-[13.5px] font-medium truncate">
                              {pkg.name}
                            </p>
                            <p className="text-[11.5px] min-[1680px]:text-[12px] text-[#64748B] truncate">
                              {pkg.packageCode} · {pkg.totalSessions && pkg.totalSessions > 0 ? `${pkg.totalSessions} buổi · ` : ''}{pkgDays} ngày
                              {pkg.categoryName ? ` · ${pkg.categoryName}` : ''}
                            </p>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <span className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#064343]">
                              {isPtPackage(pkg) && pkg.totalSessions && pkg.totalSessions > 0 && pkg.price === 0
                                ? 'Theo giá huấn luyện viên'
                                : `${formatSalaryNumber(pkg.price)}đ`}
                            </span>
                            {isCurrent && <Check className="w-4 h-4 text-[#064343]" />}
                          </div>
                        </button>
                      );
                    })
                  )}
                </div>
              </PopoverContent>
            </Popover>

            {fieldErrors.package ? (
              <p className="text-[11.5px] min-[1680px]:text-[12px] text-[#EE464C] font-normal leading-none mt-1.5 animate-in fade-in duration-200">
                {fieldErrors.package}
              </p>
            ) : duplicateActivePackage ? (
              <p className="text-[11.5px] min-[1680px]:text-[12px] text-[#064343] font-normal leading-snug mt-1.5 animate-in fade-in duration-200">
                Gói tập đang còn hiệu lực đến {formatDate(duplicateActivePackage.endDate)}. Vui lòng{' '}
                <Link
                  href={`${basePath}/renewals?memberId=${activeMemberId}&packageId=${duplicateActivePackage.id}`}
                  className="font-semibold text-[#064343] underline underline-offset-2 hover:text-[#053737]"
                >
                  Gia hạn
                </Link>
                .
              </p>
            ) : null}
          </div>

          <FormReadOnlyField
            label={
              selectedPackage && isPt && selectedPackage.totalSessions && selectedPackage.totalSessions > 0
                ? 'Số buổi / Hạn sử dụng'
                : 'Thời hạn gói'
            }
            value={
              selectedPackage
                ? isPt && selectedPackage.totalSessions && selectedPackage.totalSessions > 0
                  ? `${selectedPackage.totalSessions} buổi · ${durationDays} ngày`
                  : String(durationDays)
                : ''
            }
            placeholder="Chưa chọn"
            suffix={
              selectedPackage && isPt && selectedPackage.totalSessions && selectedPackage.totalSessions > 0
                ? undefined
                : 'Ngày'
            }
          />

          <div className="flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0">
            <label htmlFor="registerStartDate" className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939] flex items-center gap-1">
              <span>Ngày bắt đầu hiệu lực</span>
              <span className="text-[#EE0033]">*</span>
            </label>
            <DatePicker
              id="registerStartDate"
              value={startDate}
              minDate={todayDate}
              onChange={onStartDateChange}
              onFocus={onStartDateFocus}
              hasError={Boolean(fieldErrors.startDate)}
              placeholder="Chọn ngày bắt đầu"
              className="h-[38px] min-[1680px]:h-[42px] w-full text-[13px] min-[1680px]:text-[13.5px]"
            />
            {fieldErrors.startDate && (
              <p className="text-[11.5px] min-[1680px]:text-[12px] text-[#EE464C] font-normal leading-none mt-1.5 animate-in fade-in duration-200">
                {fieldErrors.startDate}
              </p>
            )}
          </div>

          <FormReadOnlyField
            label="Ngày kết thúc dự kiến"
            value={calculatedEndDate ? formatDate(calculatedEndDate) : ''}
            placeholder="Chưa chọn"
          />

          {isPt ? (
            <div className="flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0">
              <label htmlFor="registerBonusSessions" className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939] flex items-center justify-between">
                <span>Tặng thêm buổi</span>
                <span className="text-[11px] min-[1680px]:text-[11.5px] text-[#064343] font-medium">Gói PT</span>
              </label>
              <div className="h-[38px] min-[1680px]:h-[42px] px-3 min-[1680px]:px-3.5 bg-slate-50 border border-slate-200 rounded-[8px] flex items-center justify-between transition-colors focus-within:bg-white focus-within:border-[#064343] focus-within:ring-1 focus-within:ring-[#064343]">
                <input
                  id="registerBonusSessions"
                  type="number"
                  min={0}
                  value={bonusSessions}
                  onChange={(e) => {
                    const v = e.target.value;
                    setBonusSessions(v === '' ? '' : Math.max(0, parseInt(v, 10) || 0));
                  }}
                  placeholder="0"
                  className="w-full bg-transparent text-[13px] min-[1680px]:text-[14px] text-[#202939] placeholder:text-slate-400 outline-none"
                />
                <div className="flex items-center gap-2 pl-2 select-none shrink-0">
                  <NumberStepper />
                  <div className="w-[1px] h-4 bg-[#CDD5DF]" />
                  <span className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#064343]">Buổi</span>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0">
              <label htmlFor="registerBonusMonths" className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939]">
                Tặng thêm tháng
              </label>
              <div className="h-[38px] min-[1680px]:h-[42px] px-3 min-[1680px]:px-3.5 bg-slate-50 border border-slate-200 rounded-[8px] flex items-center justify-between transition-colors focus-within:bg-white focus-within:border-[#064343] focus-within:ring-1 focus-within:ring-[#064343]">
                <input
                  id="registerBonusMonths"
                  type="number"
                  min={0}
                  value={bonusMonths}
                  onChange={(e) => {
                    const v = e.target.value;
                    setBonusMonths(v === '' ? '' : Math.max(0, parseInt(v, 10) || 0));
                  }}
                  placeholder="0"
                  className="w-full bg-transparent text-[13px] min-[1680px]:text-[14px] text-[#202939] placeholder:text-slate-400 outline-none"
                />
                <div className="flex items-center gap-2 pl-2 select-none shrink-0">
                  <NumberStepper />
                  <div className="w-[1px] h-4 bg-[#CDD5DF]" />
                  <span className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#064343]">Tháng</span>
                </div>
              </div>
            </div>
          )}

          {isPt && selectedPackage?.totalSessions && selectedPackage.totalSessions > 0 ? (
            <FormReadOnlyField
              label="Tổng số buổi tập"
              value={`${selectedPackage.totalSessions + (Number(bonusSessions) || 0)} buổi${Number(bonusSessions) > 0 ? ` (${selectedPackage.totalSessions} + ${bonusSessions} tặng)` : ''}`}
              highlight
            />
          ) : (
            <FormReadOnlyField
              label="Tổng ưu đãi thêm"
              value={
                isPt
                  ? (Number(bonusSessions) > 0 ? `+${bonusSessions} buổi` : '')
                  : (Number(bonusMonths) > 0 ? `+${bonusMonths} tháng` : '')
              }
              placeholder="Không có"
            />
          )}
        </div>
      </section>
    </>
  );
}
