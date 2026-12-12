'use client';

import React, { useState, useEffect } from 'react';
import { useRouter, Link } from '@/i18n/routing';
import { authService } from '@/lib/api/auth/authService';
import { useGuestGuard } from '@/lib/hooks';
import { AuthRedirectLoader } from '@/components/auth/AuthRedirectLoader';
import { Alert, Button, Input } from '@/components/ui';
import { Dumbbell } from 'lucide-react';
import {
  type RegisterFormData,
  type FormErrors,
  validateAuthField,
  validateRegisterForm,
  parseAuthBackendError,
} from '@/lib/utils';

const INITIAL_FORM_DATA: RegisterFormData = {
  fullName: '',
  email: '',
  phoneNumber: '',
  password: '',
};

export default function RegisterPage() {
  const router = useRouter();
  const {
    isCheckingAuth,
    loaderMode,
    redirectFullName,
    redirectRoleLabel,
  } = useGuestGuard();

  const [formData, setFormData] = useState<RegisterFormData>(INITIAL_FORM_DATA);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<FormErrors>({});

  useEffect(() => {
    if (errors.general) {
      const timer = setTimeout(() => {
        setErrors((prev) => ({ ...prev, general: undefined }));
      }, 6000);
      return () => clearTimeout(timer);
    }
  }, [errors.general]);

  const handleFocus = () => {
    setErrors({});
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));

    if (errors[name as keyof FormErrors]) {
      const fieldErr = validateAuthField(name, value);
      setErrors((prev) => ({ ...prev, [name]: fieldErr }));
    }
  };

  const handleBlur = (e: React.FocusEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    const fieldErr = validateAuthField(name, value);
    if (fieldErr) {
      setErrors((prev) => ({ ...prev, [name]: fieldErr }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const formErrors = validateRegisterForm(formData);
    if (Object.keys(formErrors).length > 0) {
      setErrors(formErrors);
      return;
    }

    setLoading(true);

    try {
      const cleanPhone = formData.phoneNumber.trim().replace(/[\s.-]/g, '');
      const res = await authService.register({
        fullName: formData.fullName.trim(),
        email: formData.email.trim(),
        phoneNumber: cleanPhone,
        password: formData.password,
      });

      if (res.success) {
        const registeredEmail = formData.email.trim();
        setFormData(INITIAL_FORM_DATA);
        setErrors({});

        router.push(`/verify-email?email=${encodeURIComponent(registeredEmail)}`);
      } else {
        setErrors({ general: 'Đăng ký không thành công. Vui lòng kiểm tra lại thông tin.' });
      }
    } catch (err: unknown) {
      setErrors(parseAuthBackendError(err));
    } finally {
      setLoading(false);
    }
  };

  if (isCheckingAuth) {
    return (
      <AuthRedirectLoader
        mode={loaderMode}
        fullName={redirectFullName}
        roleLabel={redirectRoleLabel}
      />
    );
  }

  const isFormFilled = Boolean(
    formData.fullName.trim() &&
    formData.email.trim() &&
    formData.phoneNumber.trim() &&
    formData.password
  );

  const inputBaseClass =
    'h-[40px] sm:h-[42px] min-[1680px]:h-[46px] bg-[#F4F5F6] rounded-lg text-[13px] sm:text-[13.5px] min-[1680px]:text-[14px] placeholder:text-[#A3A3A3] placeholder:font-normal transition-all duration-150 outline-none';
  const inputDefaultFocusClass =
    'border border-transparent hover:border-transparent focus:border-[#064343] focus:ring-1 focus:ring-[#064343] focus:bg-white';

  return (
    <div className="w-full max-w-[420px] sm:max-w-[460px] min-[1680px]:max-w-[520px] mx-auto">
      <div className="bg-white rounded-[20px] sm:rounded-[24px] min-[1680px]:rounded-[28px] shadow-[0_8px_32px_rgba(0,0,0,0.22)] p-5 sm:px-8 sm:py-6 min-[1680px]:px-11 min-[1680px]:py-9 transition-all">
        <div className="flex flex-col items-center text-center mb-3.5 sm:mb-4 min-[1680px]:mb-6">
          <div className="w-12 h-12 sm:w-13 sm:h-13 min-[1680px]:w-16 min-[1680px]:h-16 rounded-full bg-[#064343] flex items-center justify-center mb-2 sm:mb-2.5 min-[1680px]:mb-3.5 mx-auto">
            <Dumbbell className="w-6 h-6 sm:w-6.5 sm:h-6.5 min-[1680px]:w-8 min-[1680px]:h-8 text-white" />
          </div>

          <h1 className="font-heading font-bold text-[19px] sm:text-[22px] min-[1680px]:text-[26px] leading-tight text-[#0A0A0A] text-center tracking-tight">
            ĐĂNG KÝ TÀI KHOẢN
          </h1>
          <p className="font-sans text-[12px] sm:text-[13px] min-[1680px]:text-[14px] leading-relaxed text-muted-foreground text-center mt-1 min-[1680px]:mt-2 max-w-[420px]">
            Chào mừng bạn đến với GymX, đăng ký ngay để bắt đầu
          </p>
        </div>

        <form onSubmit={handleSubmit} noValidate autoComplete="off" className="space-y-2.5 sm:space-y-3 min-[1680px]:space-y-3.5">
          <Input
            name="fullName"
            label="Họ tên"
            required
            type="text"
            placeholder="Nhập họ tên của bạn"
            value={formData.fullName}
            onFocus={handleFocus}
            onChange={handleChange}
            onBlur={handleBlur}
            error={errors.fullName}
            labelClassName="text-[12.5px] sm:text-[13px] min-[1680px]:text-[14px]"
            className={`${inputBaseClass} ${!errors.fullName ? inputDefaultFocusClass : ''}`}
          />

          <Input
            name="email"
            label="Email"
            required
            type="email"
            placeholder="nguyenvana@gmail.com"
            value={formData.email}
            onFocus={handleFocus}
            onChange={handleChange}
            onBlur={handleBlur}
            error={errors.email}
            labelClassName="text-[12.5px] sm:text-[13px] min-[1680px]:text-[14px]"
            className={`${inputBaseClass} ${!errors.email ? inputDefaultFocusClass : ''}`}
          />

          <Input
            name="phoneNumber"
            label="Số điện thoại"
            required
            type="tel"
            placeholder="0987654321"
            value={formData.phoneNumber}
            onFocus={handleFocus}
            onChange={handleChange}
            onBlur={handleBlur}
            error={errors.phoneNumber}
            labelClassName="text-[12.5px] sm:text-[13px] min-[1680px]:text-[14px]"
            className={`${inputBaseClass} ${!errors.phoneNumber ? inputDefaultFocusClass : ''}`}
          />

          <Input
            name="password"
            label="Mật khẩu"
            required
            type="password"
            autoComplete="new-password"
            placeholder="Tối thiểu 8 ký tự"
            showPasswordToggle
            value={formData.password}
            onFocus={handleFocus}
            onChange={handleChange}
            onBlur={handleBlur}
            error={errors.password}
            labelClassName="text-[12.5px] sm:text-[13px] min-[1680px]:text-[14px]"
            className={`${inputBaseClass} ${!errors.password ? inputDefaultFocusClass : ''}`}
          />

          <div className="pt-1.5 min-[1680px]:pt-2">
            <Button
              type="submit"
              variant="auth"
              size="lg"
              isLoading={loading}
              disabled={loading}
              className={`w-full h-[42px] sm:h-[44px] min-[1680px]:h-[48px] text-[13.5px] sm:text-[14px] min-[1680px]:text-[14.5px] !font-normal rounded-lg !text-white active:scale-[0.99] transition-none cursor-pointer shadow-sm ${
                isFormFilled ? 'opacity-100 shadow-md' : 'opacity-60'
              }`}
            >
              <span className="text-white font-normal">Đăng ký</span>
            </Button>
          </div>
        </form>

        <div className="mt-3.5 sm:mt-4 min-[1680px]:mt-5 text-center font-sans text-[12px] sm:text-[13px] min-[1680px]:text-[14px] text-muted-foreground">
          Bạn đã có tài khoản?{' '}
          <Link
            href="/login"
            className="font-semibold text-[#064343] hover:underline transition-colors ml-1"
          >
            Đăng nhập
          </Link>
        </div>
      </div>

      {errors.general && (
        <div className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-50 max-w-[420px] w-[calc(100%-2rem)] sm:w-[calc(100%-3rem)] animate-in fade-in slide-in-from-bottom-5 duration-300">
          <Alert
            variant="danger"
            onClose={() => setErrors((prev) => ({ ...prev, general: undefined }))}
            className="shadow-[0_10px_30px_rgba(0,0,0,0.12)] border border-border bg-white"
          >
            <p className="text-[13px] sm:text-sm">{errors.general}</p>
          </Alert>
        </div>
      )}
    </div>
  );
}
