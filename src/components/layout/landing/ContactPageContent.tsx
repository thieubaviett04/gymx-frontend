'use client';

import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Link } from '@/i18n/routing';
import { AlertCircle, ArrowLeft } from 'lucide-react';
import {
  PopArrowRightIcon,
  PopArrowUpRightIcon,
  PopPaperPlaneIcon,
} from '@/components/ui/icons';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui';
import { consultationService, packageService, trainerService } from '@/lib/api';
import type { ConsultationRequestItem } from '@/types/consultation';
import type { PackageSummary } from '@/types/package';
import type { TrainerPublicListItem } from '@/types/trainer';

interface WizardOption {
  code: string;
  value: string;
  label: string;
}

const GOAL_OPTIONS: WizardOption[] = [
  { code: '01', value: 'nguoi-moi', label: 'Người mới bắt đầu' },
  { code: '02', value: 'giam-mo', label: 'Giảm mỡ, siết dáng' },
  { code: '03', value: 'tang-co', label: 'Tăng cơ, tăng sức mạnh' },
  { code: '04', value: 'trai-nghiem', label: 'Tập thử vé lẻ / tham quan' },
];

const EXPERIENCE_OPTIONS: WizardOption[] = [
  { code: '01', value: 'Chưa từng tập', label: 'Chưa từng tập' },
  { code: '02', value: 'Dưới 1 năm', label: 'Dưới 1 năm' },
  { code: '03', value: '1–3 năm', label: '1–3 năm' },
  { code: '04', value: 'Trên 3 năm', label: 'Trên 3 năm' },
];

const TOTAL_STEPS = 3;

function formatPackageOptionLabel(pkg: PackageSummary): string {
  const formattedPrice = `${new Intl.NumberFormat('vi-VN').format(pkg.price)} ₫`;
  const durationLabel = pkg.durationMonths > 0 ? `${pkg.durationMonths} tháng` : `${pkg.durationDays} ngày`;
  return `${pkg.name} - ${formattedPrice} (${durationLabel})`;
}

function normalizePhone(raw: string): string {
  return raw.replace(/[\s.-]/g, '');
}

function isValidVietnamesePhone(raw: string): boolean {
  const cleaned = normalizePhone(raw);
  return /^(0|\+84)[0-9]{9,10}$/.test(cleaned);
}

export default function ContactPageContent() {
  const searchParams = useSearchParams();
  const initialPackageId = searchParams.get('packageId') || '';
  const initialTrainerId = searchParams.get('trainerId') || '';
  const initialGoalSlug = searchParams.get('goal') || '';
  const matchedGoalOption = GOAL_OPTIONS.find((item) => item.value === initialGoalSlug);

  const [step, setStep] = useState<number>(matchedGoalOption ? 2 : 1);
  const [selectedGoal, setSelectedGoal] = useState<string>(matchedGoalOption?.label || '');
  const [selectedExperience, setSelectedExperience] = useState<string>('');

  const [packages, setPackages] = useState<PackageSummary[]>([]);
  const [trainers, setTrainers] = useState<TrainerPublicListItem[]>([]);
  const [loadingOptions, setLoadingOptions] = useState(true);

  const [fullName, setFullName] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [interestedPackageId, setInterestedPackageId] = useState<string>('NONE');
  const [interestedTrainerId, setInterestedTrainerId] = useState<string>('NONE');

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submittedRequest, setSubmittedRequest] = useState<ConsultationRequestItem | null>(null);

  useEffect(() => {
    let active = true;
    Promise.allSettled([
      packageService.list({ pageIndex: 1, pageSize: 30, status: 'ACTIVE' }),
      trainerService.listPublic(),
    ])
      .then(([packagesRes, trainersRes]) => {
        if (!active) return;
        const pkgItems =
          packagesRes.status === 'fulfilled' ? (packagesRes.value?.data?.items ?? []) : [];
        const activePkgItems = pkgItems.filter((item) => item.status === 'ACTIVE');
        const resolvedPackages = activePkgItems.length > 0 ? activePkgItems : pkgItems;
        setPackages(resolvedPackages);

        const trainerItems =
          trainersRes.status === 'fulfilled' && Array.isArray(trainersRes.value?.data)
            ? (trainersRes.value.data as TrainerPublicListItem[])
            : [];
        setTrainers(trainerItems);

        if (initialPackageId && resolvedPackages.some((pkg) => pkg.id === initialPackageId)) {
          setInterestedPackageId(initialPackageId);
        }
        if (initialTrainerId && trainerItems.some((trainer) => trainer.id === initialTrainerId)) {
          setInterestedTrainerId(initialTrainerId);
        }
      })
      .finally(() => {
        if (active) setLoadingOptions(false);
      });

    return () => {
      active = false;
    };
  }, [initialPackageId, initialTrainerId]);

  const handleSelectGoal = (option: WizardOption) => {
    setSelectedGoal(option.label);
    setStep(2);
  };

  const handleSelectExperience = (option: WizardOption) => {
    setSelectedExperience(option.label);
    setStep(3);
  };

  const validateForm = (): boolean => {
    const errors: Record<string, string> = {};
    const trimmedName = fullName.trim();
    const cleanedPhone = normalizePhone(phoneNumber.trim());

    if (!trimmedName) {
      errors.fullName = 'Vui lòng nhập họ và tên.';
    } else if (trimmedName.length < 2) {
      errors.fullName = 'Họ và tên cần có ít nhất 2 ký tự.';
    }

    if (!cleanedPhone) {
      errors.phoneNumber = 'Vui lòng nhập số điện thoại liên hệ.';
    } else if (!isValidVietnamesePhone(cleanedPhone)) {
      errors.phoneNumber = 'Số điện thoại không đúng định dạng Việt Nam.';
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const buildCombinedNote = (): string | undefined => {
    const parts: string[] = [];
    if (selectedGoal) {
      parts.push(`Mục tiêu: ${selectedGoal}`);
    }
    if (selectedExperience) {
      parts.push(`Kinh nghiệm tập: ${selectedExperience}`);
    }
    return parts.length > 0 ? parts.join(' | ') : undefined;
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setSubmitError(null);

    if (!validateForm()) {
      return;
    }

    setSubmitting(true);
    try {
      const response = await consultationService.createPublic({
        fullName: fullName.trim(),
        phoneNumber: normalizePhone(phoneNumber.trim()),
        interestedPackageId: interestedPackageId !== 'NONE' ? interestedPackageId : undefined,
        interestedTrainerId: interestedTrainerId !== 'NONE' ? interestedTrainerId : undefined,
        preferredTimeSlot: 'FLEXIBLE',
        note: buildCombinedNote(),
      });

      if (response?.data) {
        setSubmittedRequest(response.data);
      }
    } catch (error: unknown) {
      const apiErr = error as { message?: string; response?: { data?: { message?: string } } };
      const message =
        apiErr?.response?.data?.message ||
        apiErr?.message ||
        'Không thể gửi yêu cầu tư vấn. Vui lòng thử lại sau.';
      setSubmitError(message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetForm = () => {
    setSubmittedRequest(null);
    setSubmitError(null);
    setFieldErrors({});
    setFullName('');
    setPhoneNumber('');
    setSelectedGoal('');
    setSelectedExperience('');
    setStep(1);
  };

  const progressPercent = (step / TOTAL_STEPS) * 100;
  const formattedStep = `${String(step).padStart(2, '0')} / ${String(TOTAL_STEPS).padStart(2, '0')}`;

  return (
    <section className="relative bg-[#090B0A] min-h-[calc(100vh-64px)] py-8 lg:py-12 overflow-hidden flex items-center">
      <div
        aria-hidden="true"
        className="pointer-events-none select-none absolute inset-0 flex items-center opacity-[0.03]"
      >
        <div className="w-full max-w-[1360px] mx-auto px-5 sm:px-8 lg:px-12">
          <p className="text-[76px] sm:text-[116px] lg:text-[148px] font-bold uppercase font-heading leading-[1.16] tracking-[-0.02em] text-white">
            TẬP KHỎE.
            <br />
            BÀI BẢN.
            <br />
            BỀN VỮNG.
          </p>
        </div>
      </div>

      <div className="relative z-10 w-full max-w-[760px] mx-auto px-5 sm:px-8">
        {submittedRequest ? (
          <div className="w-fit mx-auto space-y-6">
            <div className="space-y-3">
              <div className="text-[12px] font-semibold tracking-[0.12em] text-[#2DD4BF] uppercase">
                HOÀN TẤT
              </div>
              <div className="h-[2px] w-full bg-[#2DD4BF]" />
            </div>

            <div className="flex flex-wrap items-center gap-6">
              <Link
                href="/"
                className="h-11 px-7 bg-[#064343] border border-[#2DD4BF]/50 text-white text-[12px] font-bold uppercase tracking-[0.08em] inline-flex items-center gap-2"
              >
                <span>VỀ TRANG CHỦ</span>
                <PopArrowUpRightIcon size={15} />
              </Link>
              <button
                type="button"
                onClick={handleResetForm}
                className="text-[12px] font-bold uppercase tracking-[0.08em] text-[#94A3B8] hover:text-white transition-colors cursor-pointer"
              >
                Gửi yêu cầu khác
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-7">
            <div className="space-y-3">
              <div className="flex items-center justify-between text-[12px] font-semibold tracking-[0.12em] text-[#94A3B8]">
                <span>{formattedStep}</span>
                <Link
                  href="/"
                  className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.1em] text-[#CBD5E1] hover:text-[#2DD4BF] transition-colors"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Trang chủ</span>
                </Link>
              </div>
              <div className="h-[2px] w-full bg-[#262B27] overflow-hidden">
                <div
                  className="h-full bg-[#2DD4BF] transition-all duration-300"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
            </div>

            {step === 1 && (
              <div className="space-y-7">
                <div className="space-y-2.5">
                  <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#2DD4BF]">
                    30 GIÂY ĐỂ BẮT ĐẦU
                  </p>
                  <h1 className="text-[32px] sm:text-[44px] font-bold tracking-[-0.02em] leading-[1.1] text-white font-heading">
                    Mục tiêu lớn nhất của bạn?
                  </h1>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {GOAL_OPTIONS.map((option) => {
                    const isSelected = selectedGoal === option.label;
                    return (
                      <button
                        key={option.code}
                        type="button"
                        onClick={() => handleSelectGoal(option)}
                        className={`group px-5 py-5 border text-left flex items-center justify-between gap-4 transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-[#064343]/30 border-[#2DD4BF] text-[#2DD4BF]'
                            : 'bg-[#121614] border-[#2A302C] hover:border-[#2DD4BF] text-white'
                        }`}
                      >
                        <div className="flex items-baseline gap-4 min-w-0">
                          <span className="text-[11px] font-bold tracking-[0.1em] text-[#94A3B8] shrink-0">
                            {option.code}
                          </span>
                          <span className="text-[15.5px] font-medium leading-snug">
                            {option.label}
                          </span>
                        </div>
                        <PopArrowRightIcon
                          size={16}
                          className={`shrink-0 transition-transform duration-200 group-hover:translate-x-0.5 ${
                            isSelected ? 'text-[#2DD4BF]' : 'text-[#94A3B8] group-hover:text-[#2DD4BF]'
                          }`}
                        />
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="space-y-7">
                <div className="space-y-2.5">
                  <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#2DD4BF]">
                    30 GIÂY ĐỂ BẮT ĐẦU
                  </p>
                  <h1 className="text-[32px] sm:text-[44px] font-bold tracking-[-0.02em] leading-[1.1] text-white font-heading">
                    Bạn đã tập được bao lâu?
                  </h1>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {EXPERIENCE_OPTIONS.map((option) => {
                    const isSelected = selectedExperience === option.label;
                    return (
                      <button
                        key={option.code}
                        type="button"
                        onClick={() => handleSelectExperience(option)}
                        className={`group px-5 py-5 border text-left flex items-center justify-between gap-4 transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-[#064343]/30 border-[#2DD4BF] text-[#2DD4BF]'
                            : 'bg-[#121614] border-[#2A302C] hover:border-[#2DD4BF] text-white'
                        }`}
                      >
                        <div className="flex items-baseline gap-4 min-w-0">
                          <span className="text-[11px] font-bold tracking-[0.1em] text-[#94A3B8] shrink-0">
                            {option.code}
                          </span>
                          <span className="text-[15.5px] font-medium leading-snug">
                            {option.label}
                          </span>
                        </div>
                        <PopArrowRightIcon
                          size={16}
                          className={`shrink-0 transition-transform duration-200 group-hover:translate-x-0.5 ${
                            isSelected ? 'text-[#2DD4BF]' : 'text-[#94A3B8] group-hover:text-[#2DD4BF]'
                          }`}
                        />
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {step === 3 && (
              <form onSubmit={handleSubmit} className="space-y-5" noValidate>
                <div className="space-y-2">
                  <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#2DD4BF]">
                    HOÀN TẤT ĐĂNG KÝ
                  </p>
                  <h1 className="text-[28px] sm:text-[36px] font-bold tracking-[-0.02em] leading-[1.1] text-white font-heading">
                    Thông tin để lễ tân liên hệ bạn
                  </h1>
                </div>

                {submitError && (
                  <div className="bg-[#2B1215] border border-[#7F1D1D] px-4 py-3 flex items-start gap-2.5 text-[13.5px] text-[#FCA5A5]">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{submitError}</span>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label htmlFor="contact-full-name" className="block text-[13px] font-medium text-[#E2E8F0]">
                      Họ và tên <span className="text-[#F87171]">*</span>
                    </label>
                    <input
                      id="contact-full-name"
                      type="text"
                      placeholder="Nhập họ và tên của bạn"
                      value={fullName}
                      onChange={(event) => {
                        setFullName(event.target.value);
                        if (fieldErrors.fullName) {
                          setFieldErrors((prev) => ({ ...prev, fullName: '' }));
                        }
                      }}
                      className={`w-full h-11 px-3.5 bg-[#121614] border text-[14px] text-white placeholder:text-[#64748B] outline-none transition-colors ${
                        fieldErrors.fullName
                          ? 'border-[#F87171]'
                          : 'border-[#2A302C] focus:border-[#2DD4BF]'
                      }`}
                    />
                    {fieldErrors.fullName && (
                      <p className="text-[12px] text-[#F87171]">{fieldErrors.fullName}</p>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="contact-phone" className="block text-[13px] font-medium text-[#E2E8F0]">
                      Số điện thoại <span className="text-[#F87171]">*</span>
                    </label>
                    <input
                      id="contact-phone"
                      type="tel"
                      placeholder="Ví dụ: 0912345678"
                      value={phoneNumber}
                      onChange={(event) => {
                        setPhoneNumber(event.target.value);
                        if (fieldErrors.phoneNumber) {
                          setFieldErrors((prev) => ({ ...prev, phoneNumber: '' }));
                        }
                      }}
                      className={`w-full h-11 px-3.5 bg-[#121614] border text-[14px] text-white placeholder:text-[#64748B] outline-none transition-colors ${
                        fieldErrors.phoneNumber
                          ? 'border-[#F87171]'
                          : 'border-[#2A302C] focus:border-[#2DD4BF]'
                      }`}
                    />
                    {fieldErrors.phoneNumber && (
                      <p className="text-[12px] text-[#F87171]">{fieldErrors.phoneNumber}</p>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="block text-[13px] font-medium text-[#E2E8F0]">
                      Gói tập quan tâm
                    </label>
                    <Select
                      value={interestedPackageId}
                      onValueChange={setInterestedPackageId}
                      disabled={loadingOptions}
                    >
                      <SelectTrigger className="h-11 rounded-none bg-[#121614] border-[#2A302C] hover:border-[#2DD4BF] focus:border-[#2DD4BF] focus:ring-0 data-[state=open]:border-[#2DD4BF] data-[state=open]:ring-0 text-white [&_svg]:text-[#2DD4BF]">
                        <SelectValue placeholder="Chưa xác định gói tập" />
                      </SelectTrigger>
                      <SelectContent className="bg-[#121614] border-[#2A302C] text-white rounded-none">
                        <SelectItem
                          value="NONE"
                          className="text-[#E2E8F0] hover:bg-[#1E2420] focus:bg-[#064343] focus:text-white data-[state=checked]:bg-[#064343]/60 data-[state=checked]:text-[#2DD4BF] rounded-none"
                        >
                          Chưa xác định gói tập
                        </SelectItem>
                        {packages.map((pkg) => (
                          <SelectItem
                            key={pkg.id}
                            value={pkg.id}
                            className="text-[#E2E8F0] hover:bg-[#1E2420] focus:bg-[#064343] focus:text-white data-[state=checked]:bg-[#064343]/60 data-[state=checked]:text-[#2DD4BF] rounded-none"
                          >
                            {formatPackageOptionLabel(pkg)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-[13px] font-medium text-[#E2E8F0]">
                      Huấn luyện viên quan tâm
                    </label>
                    <Select
                      value={interestedTrainerId}
                      onValueChange={setInterestedTrainerId}
                      disabled={loadingOptions}
                    >
                      <SelectTrigger className="h-11 rounded-none bg-[#121614] border-[#2A302C] hover:border-[#2DD4BF] focus:border-[#2DD4BF] focus:ring-0 data-[state=open]:border-[#2DD4BF] data-[state=open]:ring-0 text-white [&_svg]:text-[#2DD4BF]">
                        <SelectValue placeholder="Chưa chọn HLV cụ thể" />
                      </SelectTrigger>
                      <SelectContent className="bg-[#121614] border-[#2A302C] text-white rounded-none">
                        <SelectItem
                          value="NONE"
                          className="text-[#E2E8F0] hover:bg-[#1E2420] focus:bg-[#064343] focus:text-white data-[state=checked]:bg-[#064343]/60 data-[state=checked]:text-[#2DD4BF] rounded-none"
                        >
                          Chưa chọn HLV cụ thể
                        </SelectItem>
                        {trainers.map((trainer) => (
                          <SelectItem
                            key={trainer.id}
                            value={trainer.id}
                            className="text-[#E2E8F0] hover:bg-[#1E2420] focus:bg-[#064343] focus:text-white data-[state=checked]:bg-[#064343]/60 data-[state=checked]:text-[#2DD4BF] rounded-none"
                          >
                            {trainer.specializationName
                              ? `${trainer.fullName} - ${trainer.specializationName}`
                              : trainer.fullName}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="pt-2 flex justify-end">
                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full sm:w-auto h-11 px-8 bg-[#064343] border border-[#2DD4BF]/60 disabled:opacity-60 text-white text-[12px] font-bold uppercase tracking-[0.08em] inline-flex items-center justify-center gap-2 shrink-0 cursor-pointer"
                  >
                    <PopPaperPlaneIcon size={15} />
                    <span>{submitting ? 'ĐANG GỬI YÊU CẦU...' : 'GỬI YÊU CẦU TƯ VẤN'}</span>
                  </button>
                </div>
              </form>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
