'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Link } from '@/i18n/routing';
import { AlertCircle, ArrowLeft } from 'lucide-react';
import {
  PopArrowRightIcon,
  PopArrowUpRightIcon,
  PopPaperPlaneIcon,
} from '@/components/ui/icons';
import {
  DatePicker,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui';
import { consultationService, packageService, trainerService } from '@/lib/api';
import {
  APPOINTMENT_TIME_OPTIONS,
  formatAppointmentDateTime,
  type ConsultationRequestItem,
} from '@/types/consultation';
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

function toLocalYmd(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getDefaultAppointmentDateAndTime(): { date: string; time: string } {
  const now = new Date();
  const currentMinutes = now.getHours() * 60 + now.getMinutes();
  const nextSlot = APPOINTMENT_TIME_OPTIONS.find((slot) => {
    const [h, m] = slot.split(':').map(Number);
    return h * 60 + m >= currentMinutes + 30;
  });

  if (nextSlot) {
    return { date: toLocalYmd(now), time: nextSlot };
  }

  const tomorrow = new Date(now);
  tomorrow.setDate(tomorrow.getDate() + 1);
  return { date: toLocalYmd(tomorrow), time: '09:00' };
}

function formatPackageOptionLabel(pkg: PackageSummary): string {
  const durationLabel = pkg.durationMonths > 0 ? `${pkg.durationMonths} tháng` : `${pkg.durationDays} ngày`;
  if ((pkg.totalSessions ?? 0) > 0 && pkg.price <= 0) {
    return `${pkg.name} - ${pkg.totalSessions} buổi · Theo đơn giá huấn luyện viên (${durationLabel})`;
  }
  const formattedPrice = `${new Intl.NumberFormat('vi-VN').format(pkg.price)} ₫`;
  return `${pkg.name} - ${formattedPrice} (${durationLabel})`;
}

function formatTrainerOptionLabel(trainer: TrainerPublicListItem): string {
  const base = trainer.specializationName
    ? `${trainer.fullName} - ${trainer.specializationName}`
    : trainer.fullName;
  if (trainer.pricePerSession > 0) {
    return `${base} (${new Intl.NumberFormat('vi-VN').format(trainer.pricePerSession)} ₫/buổi)`;
  }
  return base;
}

function normalizePhone(raw: string): string {
  return raw.replace(/[\s.-]/g, '');
}

function isValidVietnamesePhone(raw: string): boolean {
  const cleaned = normalizePhone(raw);
  return /^(\+84|0)[35789][0-9]{8}$/.test(cleaned);
}

function isValidOptionalEmail(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return true;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed);
}

export default function ContactPageContent() {
  const searchParams = useSearchParams();
  const initialPackageId = searchParams.get('packageId') || '';
  const initialTrainerId = searchParams.get('trainerId') || '';
  const initialGoalSlug = searchParams.get('goal') || '';
  const matchedGoalOption = GOAL_OPTIONS.find((item) => item.value === initialGoalSlug);

  const defaultSlot = useMemo(() => getDefaultAppointmentDateAndTime(), []);
  const todayDate = useMemo(() => {
    const now = new Date();
    now.setHours(0, 0, 0, 0);
    return now;
  }, []);
  const todayYmd = useMemo(() => toLocalYmd(todayDate), [todayDate]);

  const [step, setStep] = useState<number>(matchedGoalOption ? 2 : 1);
  const [selectedGoal, setSelectedGoal] = useState<string>(matchedGoalOption?.label || '');
  const [selectedExperience, setSelectedExperience] = useState<string>('');

  const [packages, setPackages] = useState<PackageSummary[]>([]);
  const [trainers, setTrainers] = useState<TrainerPublicListItem[]>([]);
  const [loadingOptions, setLoadingOptions] = useState(true);

  const [fullName, setFullName] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [email, setEmail] = useState('');
  const [customNote, setCustomNote] = useState('');
  const [appointmentDate, setAppointmentDate] = useState<string>(defaultSlot.date);
  const [appointmentTime, setAppointmentTime] = useState<string>(defaultSlot.time);
  const [interestedPackageId, setInterestedPackageId] = useState<string>('NONE');
  const [interestedTrainerId, setInterestedTrainerId] = useState<string>('NONE');

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submittedRequest, setSubmittedRequest] = useState<ConsultationRequestItem | null>(null);

  const availableTimeOptions = useMemo(() => {
    if (appointmentDate !== todayYmd) {
      return APPOINTMENT_TIME_OPTIONS;
    }
    const now = new Date();
    const minMinutes = now.getHours() * 60 + now.getMinutes() + 15;
    return APPOINTMENT_TIME_OPTIONS.filter((slot) => {
      const [h, m] = slot.split(':').map(Number);
      return h * 60 + m >= minMinutes;
    });
  }, [appointmentDate, todayYmd]);

  useEffect(() => {
    if (availableTimeOptions.length > 0 && !availableTimeOptions.includes(appointmentTime)) {
      setAppointmentTime(availableTimeOptions[0]);
    }
  }, [availableTimeOptions, appointmentTime]);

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
      errors.phoneNumber = 'Số điện thoại phải gồm 10 chữ số di động Việt Nam (03, 05, 07, 08, 09).';
    }

    if (!appointmentDate) {
      errors.appointmentDate = 'Vui lòng chọn ngày hẹn.';
    } else if (appointmentDate < todayYmd) {
      errors.appointmentDate = 'Ngày hẹn phải từ hôm nay trở đi.';
    }

    if (!appointmentTime || availableTimeOptions.length === 0) {
      errors.appointmentTime = 'Không còn khung giờ trống hôm nay, vui lòng chọn ngày khác.';
    } else if (appointmentDate) {
      const selectedDateTime = new Date(`${appointmentDate}T${appointmentTime}:00+07:00`);
      if (Number.isNaN(selectedDateTime.getTime()) || selectedDateTime.getTime() < Date.now() - 5 * 60 * 1000) {
        errors.appointmentTime = 'Giờ hẹn phải nằm trong tương lai.';
      }
    }

    if (!isValidOptionalEmail(email)) {
      errors.email = 'Địa chỉ email không đúng định dạng.';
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
    const trimmedCustomNote = customNote.trim();
    if (trimmedCustomNote) {
      parts.push(`Ghi chú: ${trimmedCustomNote}`);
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
      const appointmentAtIso = `${appointmentDate}T${appointmentTime}:00+07:00`;
      const response = await consultationService.createPublic({
        fullName: fullName.trim(),
        phoneNumber: normalizePhone(phoneNumber.trim()),
        email: email.trim() || undefined,
        interestedPackageId: interestedPackageId !== 'NONE' ? interestedPackageId : undefined,
        interestedTrainerId: interestedTrainerId !== 'NONE' ? interestedTrainerId : undefined,
        appointmentAt: appointmentAtIso,
        source: 'WEBSITE',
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
        'Không thể gửi lịch hẹn tư vấn. Vui lòng thử lại sau.';
      setSubmitError(message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetForm = () => {
    const freshSlot = getDefaultAppointmentDateAndTime();
    setSubmittedRequest(null);
    setSubmitError(null);
    setFieldErrors({});
    setFullName('');
    setPhoneNumber('');
    setEmail('');
    setCustomNote('');
    setAppointmentDate(freshSlot.date);
    setAppointmentTime(freshSlot.time);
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
          <div className="w-full max-w-[560px] mx-auto space-y-6">
            <div className="space-y-2.5">
              <div className="text-[11px] font-bold tracking-[0.16em] text-[#2DD4BF] uppercase">
                HOÀN TẤT ĐẶT LỊCH HẸN
              </div>
              <h1 className="text-[28px] sm:text-[34px] font-bold tracking-[-0.02em] leading-[1.15] text-white font-heading">
                GymX đã nhận lịch hẹn của bạn
              </h1>
              <p className="text-[13.5px] text-[#94A3B8]">
                Lễ tân sẽ xác nhận lịch hẹn và đón tiếp bạn đúng giờ tại quầy GymX.
              </p>
              <div className="h-[2px] w-full bg-[#2DD4BF]/80 pt-1" />
            </div>

            <div className="bg-[#121614] border border-[#2A302C] p-5 space-y-3 text-[13.5px]">
              <div className="flex items-center justify-between gap-4 pb-2.5 border-b border-[#262B27]">
                <span className="text-[#94A3B8]">Mã lịch hẹn</span>
                <span className="font-semibold text-[#2DD4BF] tracking-wide">
                  {submittedRequest.requestCode}
                </span>
              </div>
              <div className="flex items-center justify-between gap-4">
                <span className="text-[#94A3B8]">Ngày giờ hẹn</span>
                <span className="font-semibold text-[#2DD4BF] text-right">
                  {formatAppointmentDateTime(submittedRequest.appointmentAt)}
                </span>
              </div>
              <div className="flex items-center justify-between gap-4">
                <span className="text-[#94A3B8]">Họ và tên</span>
                <span className="text-white text-right">{submittedRequest.fullName}</span>
              </div>
              <div className="flex items-center justify-between gap-4">
                <span className="text-[#94A3B8]">Số điện thoại</span>
                <span className="text-white text-right">{submittedRequest.phoneNumber}</span>
              </div>
              {submittedRequest.email && (
                <div className="flex items-center justify-between gap-4">
                  <span className="text-[#94A3B8]">Email</span>
                  <span className="text-white text-right">{submittedRequest.email}</span>
                </div>
              )}
              {submittedRequest.interestedPackageName && (
                <div className="flex items-center justify-between gap-4">
                  <span className="text-[#94A3B8]">Gói tập quan tâm</span>
                  <span className="text-white text-right">{submittedRequest.interestedPackageName}</span>
                </div>
              )}
              {submittedRequest.interestedTrainerName && (
                <div className="flex items-center justify-between gap-4">
                  <span className="text-[#94A3B8]">Huấn luyện viên quan tâm</span>
                  <span className="text-white text-right">{submittedRequest.interestedTrainerName}</span>
                </div>
              )}
              <div className="pt-2.5 border-t border-[#262B27] text-[12px] text-[#94A3B8]">
                47 Nguyễn Đức Cảnh, Tương Mai, Hà Nội · Mở cửa 05:30 – 22:30 · Hotline 0334841260
              </div>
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
                Đặt lịch hẹn khác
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
              <form onSubmit={handleSubmit} className="space-y-4" noValidate>
                <div className="space-y-2">
                  <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#2DD4BF]">
                    ĐẶT LỊCH HẸN TẠI QUẦY
                  </p>
                  <h1 className="text-[28px] sm:text-[36px] font-bold tracking-[-0.02em] leading-[1.1] text-white font-heading">
                    Thông tin &amp; ngày giờ hẹn đến quầy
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

                  <div className="space-y-1.5">
                    <label htmlFor="contact-appointment-date" className="block text-[13px] font-medium text-[#E2E8F0]">
                      Ngày hẹn <span className="text-[#F87171]">*</span>
                    </label>
                    <DatePicker
                      id="contact-appointment-date"
                      variant="landing-dark"
                      allowClear={false}
                      minDate={todayDate}
                      value={appointmentDate}
                      placeholder="Chọn ngày hẹn"
                      hasError={Boolean(fieldErrors.appointmentDate)}
                      onChange={(nextDate) => {
                        setAppointmentDate(nextDate);
                        if (fieldErrors.appointmentDate || fieldErrors.appointmentTime) {
                          setFieldErrors((prev) => ({
                            ...prev,
                            appointmentDate: '',
                            appointmentTime: '',
                          }));
                        }
                      }}
                    />
                    {fieldErrors.appointmentDate && (
                      <p className="text-[12px] text-[#F87171]">{fieldErrors.appointmentDate}</p>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-[13px] font-medium text-[#E2E8F0]">
                      Giờ hẹn <span className="text-[#F87171]">*</span>
                    </label>
                    <Select
                      value={appointmentTime}
                      onValueChange={(value) => {
                        setAppointmentTime(value);
                        if (fieldErrors.appointmentTime) {
                          setFieldErrors((prev) => ({ ...prev, appointmentTime: '' }));
                        }
                      }}
                      disabled={availableTimeOptions.length === 0}
                    >
                      <SelectTrigger
                        className={`h-11 rounded-none bg-[#121614] hover:border-[#2DD4BF] focus:border-[#2DD4BF] focus:ring-0 data-[state=open]:border-[#2DD4BF] data-[state=open]:ring-0 text-white [&_svg]:text-[#2DD4BF] ${
                          fieldErrors.appointmentTime ? 'border-[#F87171]' : 'border-[#2A302C]'
                        }`}
                      >
                        <SelectValue placeholder="Chọn giờ hẹn" />
                      </SelectTrigger>
                      <SelectContent className="max-h-[260px] bg-[#121614] border-[#2A302C] text-white rounded-none">
                        {availableTimeOptions.map((slot) => (
                          <SelectItem
                            key={slot}
                            value={slot}
                            className="text-[#E2E8F0] hover:bg-[#1E2420] focus:bg-[#064343] focus:text-white data-[state=checked]:bg-[#064343]/60 data-[state=checked]:text-[#2DD4BF] rounded-none"
                          >
                            {slot}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {fieldErrors.appointmentTime && (
                      <p className="text-[12px] text-[#F87171]">{fieldErrors.appointmentTime}</p>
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
                        <SelectValue placeholder="Chưa chọn huấn luyện viên cụ thể" />
                      </SelectTrigger>
                      <SelectContent className="bg-[#121614] border-[#2A302C] text-white rounded-none">
                        <SelectItem
                          value="NONE"
                          className="text-[#E2E8F0] hover:bg-[#1E2420] focus:bg-[#064343] focus:text-white data-[state=checked]:bg-[#064343]/60 data-[state=checked]:text-[#2DD4BF] rounded-none"
                        >
                          Chưa chọn huấn luyện viên cụ thể
                        </SelectItem>
                        {trainers.map((trainer) => (
                          <SelectItem
                            key={trainer.id}
                            value={trainer.id}
                            className="text-[#E2E8F0] hover:bg-[#1E2420] focus:bg-[#064343] focus:text-white data-[state=checked]:bg-[#064343]/60 data-[state=checked]:text-[#2DD4BF] rounded-none"
                          >
                            {formatTrainerOptionLabel(trainer)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label htmlFor="contact-email" className="block text-[13px] font-medium text-[#E2E8F0]">
                      Email
                    </label>
                    <input
                      id="contact-email"
                      type="email"
                      placeholder="Nhập email nhận xác nhận lịch hẹn"
                      value={email}
                      onChange={(event) => {
                        setEmail(event.target.value);
                        if (fieldErrors.email) {
                          setFieldErrors((prev) => ({ ...prev, email: '' }));
                        }
                      }}
                      className={`w-full h-11 px-3.5 bg-[#121614] border text-[14px] text-white placeholder:text-[#64748B] outline-none transition-colors ${
                        fieldErrors.email
                          ? 'border-[#F87171]'
                          : 'border-[#2A302C] focus:border-[#2DD4BF]'
                      }`}
                    />
                    {fieldErrors.email && (
                      <p className="text-[12px] text-[#F87171]">{fieldErrors.email}</p>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="contact-note" className="block text-[13px] font-medium text-[#E2E8F0]">
                      Ghi chú
                    </label>
                    <input
                      id="contact-note"
                      type="text"
                      maxLength={300}
                      placeholder="Nhập ghi chú hoặc yêu cầu tư vấn thêm"
                      value={customNote}
                      onChange={(event) => setCustomNote(event.target.value)}
                      className="w-full h-11 px-3.5 bg-[#121614] border border-[#2A302C] focus:border-[#2DD4BF] text-[14px] text-white placeholder:text-[#64748B] outline-none transition-colors"
                    />
                  </div>
                </div>

                <div className="pt-2 flex items-center justify-between gap-4">
                  <button
                    type="button"
                    onClick={() => setStep(2)}
                    className="inline-flex items-center gap-1.5 text-[12px] font-medium uppercase tracking-[0.08em] text-[#94A3B8] hover:text-white transition-colors cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Quay lại</span>
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full sm:w-auto h-11 px-8 bg-[#064343] border border-[#2DD4BF]/60 disabled:opacity-60 text-white text-[12px] font-bold uppercase tracking-[0.08em] inline-flex items-center justify-center gap-2 shrink-0 cursor-pointer"
                  >
                    <PopPaperPlaneIcon size={15} />
                    <span>{submitting ? 'ĐANG ĐẶT LỊCH...' : 'ĐẶT LỊCH HẸN'}</span>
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
