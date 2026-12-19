'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useRouter, Link } from '@/i18n/routing';
import { authService } from '@/lib/api/auth/authService';
import { useAuthStore } from '@/lib/store/authStore';
import { useGuestGuard } from '@/lib/hooks';
import { AuthRedirectLoader } from '@/components/auth/AuthRedirectLoader';
import { Alert, Button, Checkbox, Input } from '@/components/ui';
import {
  type LoginFormData,
  type FormErrors,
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

  const handleClearErrors = () => {
    setErrors({});
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (Object.keys(errors).length > 0) {
      setErrors({});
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
        setErrors({
          credentialsError: true,
          password: 'Email hoặc mật khẩu không chính xác.',
        });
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
    <div className="w-full max-w-[356px] sm:max-w-[392px] min-[1680px]:max-w-[468px] mx-auto">
      <div className="bg-white rounded-[18px] sm:rounded-[20px] min-[1680px]:rounded-[24px] shadow-[0_8px_32px_rgba(0,0,0,0.22)] p-5 sm:px-7 sm:py-6 min-[1680px]:px-9 min-[1680px]:py-8 transition-all">
        <div className="flex flex-col items-center text-center mb-4 sm:mb-4 min-[1680px]:mb-6">
          <h1 className="font-heading font-bold text-[17px] sm:text-[19px] min-[1680px]:text-[23px] leading-tight text-[#0A0A0A] text-center tracking-tight">
            ĐĂNG NHẬP TÀI KHOẢN
          </h1>

          <p className="font-sans text-[11.5px] sm:text-[12.5px] min-[1680px]:text-[13.5px] leading-relaxed text-muted-foreground text-center mt-1 min-[1680px]:mt-1.5 max-w-[360px]">
            Chào mừng bạn tới với hệ thống, đăng nhập để bắt đầu
          </p>
        </div>

        <form ref={formRef} onSubmit={handleSubmit} noValidate autoComplete="off" className="space-y-2.5 sm:space-y-3 min-[1680px]:space-y-3.5">
          <Input
            name="email"
            label="Email"
            required
            type="email"
            autoComplete="off"
            placeholder="nguyenvana@gmail.com"
            value={formData.email}
            onFocus={handleClearErrors}
            onMouseDown={handleClearErrors}
            onChange={handleChange}
            error={errors.email}
            hasError={Boolean(errors.email || errors.credentialsError)}
            labelClassName="text-[12px] sm:text-[12.5px] min-[1680px]:text-[13.5px]"
            className="h-[38px] sm:h-[40px] min-[1680px]:h-[44px] text-[12.5px] sm:text-[13px] min-[1680px]:text-[14px]"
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
            onFocus={handleClearErrors}
            onMouseDown={handleClearErrors}
            onChange={handleChange}
            error={errors.password}
            hasError={Boolean(errors.password || errors.credentialsError)}
            labelClassName="text-[12px] sm:text-[12.5px] min-[1680px]:text-[13.5px]"
            className="h-[38px] sm:h-[40px] min-[1680px]:h-[44px] text-[12.5px] sm:text-[13px] min-[1680px]:text-[14px]"
          />

          <div className="flex items-center justify-between pt-0.5">
            <Checkbox
              id="rememberMe"
              checked={rememberMe}
              onCheckedChange={(checked) => setRememberMe(checked)}
              label="Nhớ tài khoản"
              className="text-[11.5px] sm:text-[12.5px] min-[1680px]:text-[13.5px] text-[#525252]"
            />

            <Link
              href="/forgot-password"
              className="text-[11.5px] sm:text-[12.5px] min-[1680px]:text-[13.5px] font-medium text-[#064343] hover:text-[#085555] hover:underline transition-colors"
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
              className={`w-full h-[39px] sm:h-[41px] min-[1680px]:h-[45px] text-[13px] sm:text-[13.5px] min-[1680px]:text-[14px] !font-normal rounded-lg !text-white active:scale-[0.99] transition-none cursor-pointer shadow-sm ${
                isFormFilled ? 'opacity-100 shadow-md' : 'opacity-60'
              }`}
            >
              <span className="text-white font-normal">Đăng nhập</span>
            </Button>
          </div>
        </form>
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
            </div>
          </Alert>
        </div>
      )}
    </div>
  );
}
