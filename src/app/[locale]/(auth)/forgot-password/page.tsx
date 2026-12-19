'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useRouter, Link } from '@/i18n/routing';
import { authService } from '@/lib/api/auth/authService';
import { useGuestGuard } from '@/lib/hooks';
import { AuthRedirectLoader } from '@/components/auth/AuthRedirectLoader';
import { Alert, Button, Input } from '@/components/ui';
import {
  type FormErrors,
  validateEmail,
  parseAuthBackendError,
} from '@/lib/utils';

export default function ForgotPasswordPage() {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);

  const {
    isCheckingAuth,
    loaderMode,
    redirectFullName,
    redirectRoleLabel,
  } = useGuestGuard();

  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<FormErrors>({});

  useEffect(() => {
    formRef.current?.reset();

    const handlePageShow = () => {
      setEmail('');
      setErrors({});
      formRef.current?.reset();
    };

    window.addEventListener('pageshow', handlePageShow);
    return () => window.removeEventListener('pageshow', handlePageShow);
  }, []);

  useEffect(() => {
    if (errors.general) {
      const timer = setTimeout(() => {
        setErrors((prev) => ({ ...prev, general: undefined }));
      }, 6000);
      return () => clearTimeout(timer);
    }
  }, [errors.general]);

  const handleClearErrors = () => {
    setErrors({});
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setEmail(e.target.value);
    if (Object.keys(errors).length > 0) {
      setErrors({});
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const emailErr = validateEmail(email);
    if (emailErr) {
      setErrors({ email: emailErr });
      return;
    }

    setLoading(true);

    try {
      const cleanEmail = email.trim();
      await authService.forgotPassword({ email: cleanEmail });

      router.push(`/verify-email?email=${encodeURIComponent(cleanEmail)}&flow=reset-password`);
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

  const isFormFilled = email.trim().length > 0;

  return (
    <div className="w-full max-w-[356px] sm:max-w-[392px] min-[1680px]:max-w-[468px] mx-auto">
      <div className="bg-white rounded-[18px] sm:rounded-[20px] min-[1680px]:rounded-[24px] shadow-[0_8px_32px_rgba(0,0,0,0.22)] p-5 sm:px-7 sm:py-6 min-[1680px]:px-9 min-[1680px]:py-8 transition-all">
        <div className="flex flex-col items-center text-center mb-4 min-[1680px]:mb-6">
          <h1 className="font-heading font-bold text-[17px] sm:text-[19px] min-[1680px]:text-[23px] leading-tight text-[#0A0A0A] text-center tracking-tight">
            QUÊN MẬT KHẨU
          </h1>

          <p className="font-sans text-[11.5px] sm:text-[12.5px] min-[1680px]:text-[13.5px] leading-relaxed text-muted-foreground text-center mt-1 min-[1680px]:mt-1.5 max-w-[360px]">
            Nhập email tài khoản để nhận mã khôi phục mật khẩu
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
            value={email}
            onFocus={handleClearErrors}
            onMouseDown={handleClearErrors}
            onChange={handleChange}
            error={errors.email}
            labelClassName="text-[12px] sm:text-[12.5px] min-[1680px]:text-[13.5px]"
            className="h-[38px] sm:h-[40px] min-[1680px]:h-[44px] text-[12.5px] sm:text-[13px] min-[1680px]:text-[14px]"
          />

          <div className="flex items-center gap-1.5 pt-0.5 text-[11.5px] sm:text-[12.5px] min-[1680px]:text-[13.5px] font-normal text-muted-foreground">
            <span>Bạn đã nhớ tài khoản?</span>
            <Link
              href="/login"
              className="font-semibold text-[#064343] hover:underline transition-colors"
            >
              Đăng nhập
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
              <span className="text-white font-normal">Lấy lại mật khẩu</span>
            </Button>
          </div>
        </form>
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
