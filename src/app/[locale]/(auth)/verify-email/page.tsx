'use client';

import React, { Suspense, useEffect, useRef, useState } from 'react';
import { useRouter } from '@/i18n/routing';
import { useSearchParams } from 'next/navigation';
import { authService } from '@/lib/api/auth/authService';
import { useAuthStore } from '@/lib/store/authStore';
import { useGuestGuard } from '@/lib/hooks';
import { AuthRedirectLoader } from '@/components/auth/AuthRedirectLoader';
import { resolveDashboardPath } from '@/lib/auth/roleRedirect';
import { saveResetSession } from '@/lib/utils';
import { Alert, Button } from '@/components/ui';
import { CheckCircle2, Dumbbell } from 'lucide-react';

function VerifyEmailContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const email = searchParams.get('email') || '';
  const flow = searchParams.get('flow') || '';

  // Chặn truy cập ngược nếu người dùng đã đăng nhập
  const {
    isCheckingAuth,
    loaderMode,
    redirectFullName,
    redirectRoleLabel,
  } = useGuestGuard();

  const loginToStore = useAuthStore((state) => state.login);

  const isResetPasswordFlow = flow === 'reset-password';

  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [loading, setLoading] = useState(false);
  const [resendLoading, setResendLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [countdown, setCountdown] = useState(60);
  const [canResend, setCanResend] = useState(false);

  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  // Focus first input on mount
  useEffect(() => {
    if (inputRefs.current[0]) {
      inputRefs.current[0].focus();
    }
  }, []);

  // Auto-dismiss alerts after 6 seconds
  useEffect(() => {
    if (errorMsg || successMsg) {
      const timer = setTimeout(() => {
        setErrorMsg(null);
        setSuccessMsg(null);
      }, 6000);
      return () => clearTimeout(timer);
    }
  }, [errorMsg, successMsg]);

  // Countdown timer for resend
  useEffect(() => {
    if (countdown > 0) {
      const timer = setTimeout(() => setCountdown((prev) => prev - 1), 1000);
      return () => clearTimeout(timer);
    } else {
      setCanResend(true);
    }
  }, [countdown]);

  const handleChange = (index: number, value: string) => {
    // Only accept digits
    const cleaned = value.replace(/\D/g, '');
    if (!cleaned && value !== '') return;

    const newOtp = [...otp];
    newOtp[index] = cleaned.slice(-1);
    setOtp(newOtp);

    // Auto-advance to next input or blur on complete
    if (cleaned && index < 5) {
      inputRefs.current[index + 1]?.focus();
    } else if (cleaned && index === 5) {
      inputRefs.current[5]?.blur();
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace') {
      if (!otp[index] && index > 0) {
        inputRefs.current[index - 1]?.focus();
      }
    } else if (e.key === 'ArrowLeft' && index > 0) {
      inputRefs.current[index - 1]?.focus();
    } else if (e.key === 'ArrowRight' && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    e.preventDefault();
    const pastedData = e.clipboardData.getData('text').trim().replace(/\D/g, '');
    if (pastedData.length >= 6) {
      const digits = pastedData.slice(0, 6).split('');
      setOtp(digits);
      inputRefs.current[5]?.blur();
    } else if (pastedData.length > 0) {
      const digits = [...otp];
      for (let i = 0; i < Math.min(pastedData.length, 6); i++) {
        digits[i] = pastedData[i];
      }
      setOtp(digits);
      inputRefs.current[Math.min(pastedData.length, 5)]?.focus();
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const fullOtp = otp.join('');

    if (!email.trim()) {
      setErrorMsg('Email không được để trống.');
      return;
    }

    // Trường hợp để trống OTP
    if (!fullOtp) {
      setErrorMsg('Mã OTP không được để trống.');
      return;
    }

    // Trường hợp nhập chưa đủ 6 ký tự
    if (fullOtp.length < 6) {
      setErrorMsg('Mã OTP phải có 6 chữ số.');
      return;
    }

    setLoading(true);
    setErrorMsg(null);

    try {
      if (isResetPasswordFlow) {
        // Luồng Quên mật khẩu: Xác thực OTP để lấy resetToken
        const res = await authService.verifyOtp({
          email: email.trim(),
          otp: fullOtp,
        });

        const resetToken = (res as any)?.token || (res as any)?.Token || '';
        if (!resetToken) {
          setErrorMsg('Không tìm thấy token hợp lệ từ hệ thống.');
          return;
        }

        // Lưu tạm resetToken vào sessionStorage để chống mất trạng thái F5 / reload
        saveResetSession(resetToken, email.trim());
        setSuccessMsg('Xác thực OTP thành công! Đang chuyển tiếp...');

        setTimeout(() => {
          router.push(`/reset-password?token=${encodeURIComponent(resetToken)}`);
        }, 1000);
      } else {
        // Luồng Đăng ký tài khoản: Xác thực Email và tự động đăng nhập
        const res = await authService.verifyEmail({
          email: email.trim(),
          otp: fullOtp,
        });

        if (res.success && res.data) {
          loginToStore(res.data);
          setSuccessMsg('Xác thực email thành công! Đang chuyển hướng...');

          setTimeout(() => {
            const targetPath = resolveDashboardPath(
              res.data.roles,
              res.data.hasEmployeeProfile,
            );
            router.push(targetPath);
          }, 1200);
        } else {
          setErrorMsg('Mã OTP không hợp lệ hoặc đã hết hạn.');
        }
      }
    } catch (err: any) {
      if (!err.response) {
        setErrorMsg('Không thể kết nối đến máy chủ backend (Network Error). Vui lòng kiểm tra lại kết nối.');
        return;
      }
      const data = err.response?.data;

      // Bóc tách lỗi validation từ FluentValidation Backend (ValidationProblemDetails 400)
      if (data?.errors && typeof data.errors === 'object') {
        const errorList: string[] = [];
        for (const [_, msgs] of Object.entries(data.errors)) {
          if (Array.isArray(msgs)) {
            errorList.push(...msgs);
          } else if (msgs) {
            errorList.push(String(msgs));
          }
        }
        if (errorList.length > 0) {
          setErrorMsg(errorList[0]);
          return;
        }
      }

      const errMsg =
        data?.error?.description ||
        data?.error?.message ||
        data?.message ||
        data?.detail ||
        'Mã OTP không chính xác hoặc đã hết hạn. Vui lòng thử lại.';
      setErrorMsg(errMsg);
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (!canResend || resendLoading) return;

    if (!email.trim()) {
      setErrorMsg('Vui lòng cung cấp email trước khi gửi lại mã OTP.');
      return;
    }

    setResendLoading(true);
    setErrorMsg(null);

    try {
      if (isResetPasswordFlow) {
        await authService.forgotPassword({ email: email.trim() });
      }
      setCountdown(60);
      setCanResend(false);
      setSuccessMsg(`Mã OTP mới đã được gửi tới email ${email.trim()}`);
    } catch (err: any) {
      const data = err.response?.data;
      setErrorMsg(data?.error?.description || data?.message || 'Không thể gửi lại mã OTP lúc này.');
    } finally {
      setResendLoading(false);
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

  const isOtpComplete = otp.join('').length === 6;

  return (
    <div className="w-full max-w-[420px] sm:max-w-[460px] min-[1680px]:max-w-[520px] mx-auto">
      <div className="bg-white rounded-[20px] sm:rounded-[24px] min-[1680px]:rounded-[28px] shadow-[0_8px_32px_rgba(0,0,0,0.22)] p-5 sm:px-8 sm:py-7 min-[1680px]:px-11 min-[1680px]:py-10 transition-all">
        <div className="flex flex-col items-center text-center mb-4 sm:mb-5 min-[1680px]:mb-7">
          <div className="w-12 h-12 sm:w-14 sm:h-14 min-[1680px]:w-16 min-[1680px]:h-16 rounded-full bg-[#064343] flex items-center justify-center mb-2.5 sm:mb-3 min-[1680px]:mb-3.5 mx-auto">
            <Dumbbell className="w-6 h-6 sm:w-7 sm:h-7 min-[1680px]:w-8 min-[1680px]:h-8 text-white" />
          </div>

          <h1 className="font-heading font-bold text-[19px] sm:text-[22px] min-[1680px]:text-[26px] leading-tight text-[#0A0A0A] text-center tracking-tight">
            {isResetPasswordFlow ? 'XÁC THỰC MÃ OTP' : 'XÁC THỰC EMAIL'}
          </h1>

          <p className="font-sans text-[12px] sm:text-[13px] min-[1680px]:text-[14px] leading-relaxed text-muted-foreground text-center mt-1.5 min-[1680px]:mt-2 max-w-[420px]">
            Mã xác thực đã được gửi tới email:{' '}
            <strong className="font-semibold text-[#064343] break-all">{email || 'của bạn'}</strong>
          </p>
        </div>

        <form onSubmit={handleSubmit} noValidate className="w-full max-w-[292px] sm:max-w-[356px] min-[1680px]:max-w-[396px] mx-auto">
          <div className="flex items-center justify-between gap-1.5 sm:gap-2.5 min-[1680px]:gap-3 mb-4 sm:mb-5 w-full" onPaste={handlePaste}>
            {otp.map((digit, index) => (
              <input
                key={index}
                ref={(el) => {
                  inputRefs.current[index] = el;
                }}
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                maxLength={1}
                value={digit}
                onFocus={(e) => {
                  setErrorMsg(null);
                  e.target.select();
                }}
                onChange={(e) => handleChange(index, e.target.value)}
                onKeyDown={(e) => handleKeyDown(index, e)}
                className="w-[40px] h-[48px] sm:w-[48px] sm:h-[56px] min-[1680px]:w-[56px] min-[1680px]:h-[64px] shrink-0 text-center font-sans text-[20px] sm:text-[26px] min-[1680px]:text-[30px] font-semibold rounded-lg bg-white text-[#29303C] border-2 border-[#94A3B8] hover:border-[#64748B] focus:outline-none focus:border-[#064343] focus:ring-1 focus:ring-[#064343] transition-all duration-150"
              />
            ))}
          </div>

          <div className="flex items-center justify-between font-sans text-[12px] sm:text-[13px] min-[1680px]:text-[14px] text-muted-foreground mb-4 sm:mb-5 px-0.5 w-full">
            <span>Bạn chưa nhận được mã?</span>
            {canResend ? (
              <button
                type="button"
                onClick={handleResend}
                disabled={resendLoading}
                className="font-semibold text-[#064343] hover:underline cursor-pointer transition-colors"
              >
                Gửi lại
              </button>
            ) : (
              <span className="text-muted-foreground">
                Gửi lại sau <strong className="font-semibold text-[#064343]">{countdown}s</strong>
              </span>
            )}
          </div>

          <Button
            type="submit"
            variant="auth"
            size="lg"
            isLoading={loading}
            disabled={loading}
            className={`w-full h-[42px] sm:h-[44px] min-[1680px]:h-[48px] text-[13.5px] sm:text-[14px] min-[1680px]:text-[14.5px] !font-normal rounded-lg !text-white active:scale-[0.99] transition-none cursor-pointer shadow-sm ${
              isOtpComplete ? 'opacity-100 shadow-md' : 'opacity-60'
            }`}
          >
            <span className="text-white font-normal">
              {isResetPasswordFlow ? 'Xác thực mã' : 'Xác thực email'}
            </span>
          </Button>
        </form>
      </div>

      {(errorMsg || successMsg) && (
        <div className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-50 max-w-[420px] w-[calc(100%-2rem)] sm:w-[calc(100%-3rem)] animate-in fade-in slide-in-from-bottom-5 duration-300">
          {errorMsg && (
            <Alert
              variant="danger"
              onClose={() => setErrorMsg(null)}
              className="shadow-[0_10px_30px_rgba(0,0,0,0.12)] border border-[#E5E5E5] bg-white"
            >
              <p className="text-[13px] sm:text-sm">{errorMsg}</p>
            </Alert>
          )}
          {successMsg && (
            <Alert
              variant="success"
              onClose={() => setSuccessMsg(null)}
              className="shadow-[0_10px_30px_rgba(0,0,0,0.12)] border border-[#E5E5E5] bg-white"
            >
              <div className="flex items-center gap-2 text-[13px] sm:text-sm">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                <span>{successMsg}</span>
              </div>
            </Alert>
          )}
        </div>
      )}
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense
      fallback={
        <div className="p-8 text-center text-muted-foreground">
          <div className="w-8 h-8 border-4 border-[#064343] border-t-transparent rounded-full animate-spin mx-auto" />
        </div>
      }
    >
      <VerifyEmailContent />
    </Suspense>
  );
}
