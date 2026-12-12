'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useRouter, Link } from '@/i18n/routing';
import { authService } from '@/lib/api/auth/authService';
import { useAuthStore } from '@/lib/store/authStore';
import { useGuestGuard } from '@/lib/hooks';
import { AuthRedirectLoader } from '@/components/auth/AuthRedirectLoader';
import { Alert, Button, Checkbox, Input } from '@/components/ui';
import { Dumbbell, ArrowRight } from 'lucide-react';
import {
  type LoginFormData,
  type FormErrors,
  validateAuthField,
  validateLoginForm,
  parseAuthBackendError,
} from '@/lib/utils';
import { resolveDashboardPath } from '@/lib/auth/roleRedirect';

const INITIAL_FORM_DATA: LoginFormData = {
  email: '',
  password: '',
};

export default function LoginPage() {
  const router = useRouter();
  const { login: loginToStore } = useAuthStore();
  const formRef = useRef<HTMLFormElement>(null);

  const {
    isCheckingAuth,
    loaderMode,
    redirectFullName,
    redirectRoleLabel,
  } = useGuestGuard();

  const [formData, setFormData] = useState<LoginFormData>(INITIAL_FORM_DATA);
  const [rememberMe, setRememberMe] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<FormErrors>({});

  useEffect(() => {
    setFormData(INITIAL_FORM_DATA);
    setRememberMe(false);
    setErrors({});
    formRef.current?.reset();

    const handlePageShow = () => {
      setFormData(INITIAL_FORM_DATA);
      setRememberMe(false);
      setErrors({});
      formRef.current?.reset();
    };

    window.addEventListener('pageshow', handlePageShow);
    return () => window.removeEventListener('pageshow', handlePageShow);
  }, []);

  useEffect(() => {
    if (errors.general) {
      const timer = setTimeout(() => {
        setErrors((prev) => ({ ...prev, general: undefined, unverifiedEmail: undefined }));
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

    const formErrors = validateLoginForm(formData);
    if (Object.keys(formErrors).length > 0) {
      setErrors(formErrors);
      return;
    }

    setLoading(true);

    try {
      const res = await authService.login({
        email: formData.email.trim(),
        password: formData.password,
      });

      if (res.success && res.data) {
        loginToStore(res.data);
        const redirectPath = resolveDashboardPath(
          res.data.roles,
          res.data.hasEmployeeProfile,
        );
        router.push(redirectPath);
      } else {
        setErrors({ general: 'Đăng nhập thất bại. Vui lòng kiểm tra lại thông tin.' });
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

  const isFormFilled = formData.email.trim().length > 0 && formData.password.length > 0;

  return (
    <div className="w-full max-w-[420px] sm:max-w-[460px] min-[1680px]:max-w-[520px] mx-auto">
      <div className="bg-white rounded-[20px] sm:rounded-[24px] min-[1680px]:rounded-[28px] shadow-[0_8px_32px_rgba(0,0,0,0.22)] p-5 sm:px-8 sm:py-7 min-[1680px]:px-11 min-[1680px]:py-10 transition-all">
        <div className="flex flex-col items-center text-center mb-4 sm:mb-5 min-[1680px]:mb-7">
          <div className="w-12 h-12 sm:w-14 sm:h-14 min-[1680px]:w-16 min-[1680px]:h-16 rounded-full bg-[#064343] flex items-center justify-center mb-2.5 sm:mb-3 min-[1680px]:mb-3.5 mx-auto">
            <Dumbbell className="w-6 h-6 sm:w-7 sm:h-7 min-[1680px]:w-8 min-[1680px]:h-8 text-white" />
          </div>

          <h1 className="font-heading font-bold text-[19px] sm:text-[22px] min-[1680px]:text-[26px] leading-tight text-[#0A0A0A] text-center tracking-tight">
            ĐĂNG NHẬP TÀI KHOẢN
          </h1>

          <p className="font-sans text-[12px] sm:text-[13px] min-[1680px]:text-[14px] leading-relaxed text-muted-foreground text-center mt-1.5 min-[1680px]:mt-2 max-w-[420px]">
            Chào mừng bạn tới với hệ thống, đăng nhập để bắt đầu
          </p>
        </div>

        <form ref={formRef} onSubmit={handleSubmit} noValidate autoComplete="off" className="space-y-3 min-[1680px]:space-y-4">
          <Input
            name="email"
            label="Email"
            required
            type="email"
            autoComplete="off"
            placeholder="nguyenvana@gmail.com"
            value={formData.email}
            onFocus={handleFocus}
            onChange={handleChange}
            onBlur={handleBlur}
            error={errors.email}
            labelClassName="text-[12.5px] sm:text-[13px] min-[1680px]:text-[14px]"
            className={`h-[40px] sm:h-[42px] min-[1680px]:h-[46px] bg-[#F4F5F6] rounded-lg text-[13px] sm:text-[13.5px] min-[1680px]:text-[14px] placeholder:text-[#A3A3A3] placeholder:font-normal transition-all duration-150 outline-none ${
              !errors.email
                ? 'border border-transparent hover:border-transparent focus:border-[#064343] focus:ring-1 focus:ring-[#064343] focus:bg-white'
                : ''
            }`}
          />

          <Input
            name="password"
            label="Mật khẩu"
            required
            type="password"
            autoComplete="new-password"
            placeholder="Nhập mật khẩu của bạn"
            showPasswordToggle
            value={formData.password}
            onFocus={handleFocus}
            onChange={handleChange}
            onBlur={handleBlur}
            error={errors.password}
            labelClassName="text-[12.5px] sm:text-[13px] min-[1680px]:text-[14px]"
            className={`h-[40px] sm:h-[42px] min-[1680px]:h-[46px] bg-[#F4F5F6] rounded-lg text-[13px] sm:text-[13.5px] min-[1680px]:text-[14px] placeholder:text-[#A3A3A3] placeholder:font-normal transition-all duration-150 outline-none ${
              !errors.password
                ? 'border border-transparent hover:border-transparent focus:border-[#064343] focus:ring-1 focus:ring-[#064343] focus:bg-white'
                : ''
            }`}
          />

          <div className="flex items-center justify-between pt-0.5">
            <Checkbox
              id="rememberMe"
              checked={rememberMe}
              onCheckedChange={(checked) => setRememberMe(checked)}
              label="Nhớ tài khoản"
              className="text-[12px] sm:text-[13px] min-[1680px]:text-[14px] text-[#525252]"
            />

            <Link
              href="/forgot-password"
              className="text-[12px] sm:text-[13px] min-[1680px]:text-[14px] font-medium text-[#064343] hover:text-[#085555] hover:underline transition-colors"
            >
              Quên mật khẩu?
            </Link>
          </div>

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
              <span className="text-white font-normal">Đăng nhập</span>
            </Button>
          </div>
        </form>

        <div className="mt-4 min-[1680px]:mt-5 text-center font-sans text-[12px] sm:text-[13px] min-[1680px]:text-[14px] text-muted-foreground">
          Chưa có tài khoản?{' '}
          <Link
            href="/register"
            className="font-semibold text-[#064343] hover:underline transition-colors ml-1"
          >
            Đăng ký ngay
          </Link>
        </div>
      </div>

      {errors.general && (
        <div className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-50 max-w-[420px] w-[calc(100%-2rem)] sm:w-[calc(100%-3rem)] animate-in fade-in slide-in-from-bottom-5 duration-300">
          <Alert
            variant="danger"
            onClose={() => setErrors((prev) => ({ ...prev, general: undefined, unverifiedEmail: undefined }))}
            className="shadow-[0_10px_30px_rgba(0,0,0,0.12)] border border-border bg-white"
          >
            <div>
              <p className="text-[13px] sm:text-sm">{errors.general}</p>
              {errors.unverifiedEmail && (
                <Link
                  href={`/verify-email?email=${encodeURIComponent(formData.email.trim())}`}
                  className="mt-2 inline-flex items-center gap-1 font-medium text-[#064343] hover:underline text-xs"
                >
                  Xác thực email ngay <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              )}
            </div>
          </Alert>
        </div>
      )}
    </div>
  );
}
