'use client';

import React, { Suspense, useEffect, useRef, useState } from 'react';
import { useRouter } from '@/i18n/routing';
import { useSearchParams } from 'next/navigation';
import { authService } from '@/lib/api/auth/authService';
import { useGuestGuard } from '@/lib/hooks';
import { AuthRedirectLoader } from '@/components/auth/AuthRedirectLoader';
import { saveResetSession } from '@/lib/utils';
import { Alert, Button } from '@/components/ui';
import { CheckCircle2 } from 'lucide-react';

function VerifyEmailContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const email = searchParams.get('email') || '';

  // Chặn truy cập ngược nếu người dùng đã đăng nhập
  const {
    isCheckingAuth,
    loaderMode,
    redirectFullName,
    redirectRoleLabel,
  } = useGuestGuard();

  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [loading, setLoading] = useState(false);
  const [resendLoading, setResendLoading] = useState(false);
  const [otpError, setOtpError] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [countdown, setCountdown] = useState(60);
  const canResend = countdown <= 0;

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
    if (countdown <= 0) return;
    const timer = setTimeout(() => setCountdown((prev) => prev - 1), 1000);
    return () => clearTimeout(timer);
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
      setOtpError('Mã OTP không được để trống.');
      return;
    }

    // Trường hợp nhập chưa đủ 6 ký tự
    if (fullOtp.length < 6) {
      setOtpError('Mã OTP phải có 6 chữ số.');
      return;
    }

    setLoading(true);
    setOtpError(null);
    setErrorMsg(null);

    try {
      // Luồng Quên mật khẩu: Xác thực OTP để lấy resetToken
      const res = await authService.verifyOtp({
        email: email.trim(),
        otp: fullOtp,
      });

      const resData = res as { token?: string; Token?: string };
      const resetToken = resData?.token || resData?.Token || '';
      if (!resetToken) {
        setOtpError('Không tìm thấy token hợp lệ từ hệ thống.');
        return;
      }

      // Lưu tạm resetToken vào sessionStorage để chống mất trạng thái F5 / reload
      saveResetSession(resetToken, email.trim());
      setSuccessMsg('Xác thực OTP thành công! Đang chuyển tiếp...');

      setTimeout(() => {
        router.push(`/reset-password?token=${encodeURIComponent(resetToken)}`);
      }, 1000);
    } catch (err: unknown) {
      const apiErr = err as {
        response?: {
          data?: {
            errors?: Record<string, unknown>;
            error?: { description?: string; message?: string };
            message?: string;
            detail?: string;
          };
        };
      };
      if (!apiErr.response) {
        setErrorMsg('Không thể kết nối đến máy chủ backend (Network Error). Vui lòng kiểm tra lại kết nối.');
        return;
      }
      const data = apiErr.response?.data;

      // Bóc tách lỗi validation từ FluentValidation Backend (ValidationProblemDetails 400)
      if (data?.errors && typeof data.errors === 'object') {
        const errorList: string[] = [];
        for (const msgs of Object.values(data.errors)) {
          if (Array.isArray(msgs)) {
            errorList.push(...msgs.map(String));
          } else if (msgs) {
            errorList.push(String(msgs));
          }
        }
        if (errorList.length > 0) {
          setOtpError(errorList[0]);
          return;
        }
      }

      const errMsg =
        data?.error?.description ||
        data?.error?.message ||
        data?.message ||
        data?.detail ||
        'Mã OTP không chính xác hoặc đã hết hạn. Vui lòng thử lại.';
      setOtpError(errMsg);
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
      await authService.forgotPassword({ email: email.trim() });
      setCountdown(60);
      setSuccessMsg(`Mã OTP mới đã được gửi tới email ${email.trim()}`);
    } catch (err: unknown) {
      const apiErr = err as {
        response?: { data?: { error?: { description?: string }; message?: string } };
      };
      const data = apiErr.response?.data;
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
    <div className="w-full max-w-[356px] sm:max-w-[392px] min-[1680px]:max-w-[468px] mx-auto">
      <div className="bg-white rounded-[18px] sm:rounded-[20px] min-[1680px]:rounded-[24px] shadow-[0_8px_32px_rgba(0,0,0,0.22)] p-5 sm:px-7 sm:py-6 min-[1680px]:px-9 min-[1680px]:py-8 transition-all">
        <div className="flex flex-col items-center text-center mb-4 min-[1680px]:mb-6">
          <h1 className="font-heading font-bold text-[17px] sm:text-[19px] min-[1680px]:text-[23px] leading-tight text-[#0A0A0A] text-center tracking-tight">
            XÁC THỰC MÃ OTP
          </h1>

          <p className="font-sans text-[11.5px] sm:text-[12.5px] min-[1680px]:text-[13.5px] leading-relaxed text-muted-foreground text-center mt-1 min-[1680px]:mt-1.5 max-w-[360px]">
            Mã OTP đã gửi tới{' '}
            <strong className="font-semibold text-[#064343] break-words">{email || 'email của bạn'}</strong>
          </p>
        </div>

        <form onSubmit={handleSubmit} noValidate className="w-full max-w-[276px] sm:max-w-[316px] min-[1680px]:max-w-[368px] mx-auto">
          <div className="mb-3.5 sm:mb-4 min-[1680px]:mb-5 w-full">
            <div className="flex items-center justify-between gap-1.5 sm:gap-2 min-[1680px]:gap-2.5 w-full" onPaste={handlePaste}>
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
                  onMouseDown={() => {
                    setOtpError(null);
                    setErrorMsg(null);
                  }}
                  onFocus={(e) => {
                    setOtpError(null);
                    setErrorMsg(null);
                    e.target.select();
                  }}
                  onChange={(e) => {
                    setOtpError(null);
                    handleChange(index, e.target.value);
                  }}
                  onKeyDown={(e) => handleKeyDown(index, e)}
                  className={`w-[38px] h-[44px] sm:w-[44px] sm:h-[50px] min-[1680px]:w-[52px] min-[1680px]:h-[58px] shrink-0 text-center font-sans text-[18px] sm:text-[22px] min-[1680px]:text-[26px] font-semibold rounded-[8px] text-[#202939] border focus:outline-none transition-colors duration-150 ${
                    otpError
                      ? 'border-[#EE464C] bg-[#FFF5F5] focus:border-[#EE464C]'
                      : 'border-slate-200 bg-slate-50 hover:border-slate-300 focus:bg-white focus:border-[#064343]'
                  }`}
                />
              ))}
            </div>
            {otpError && (
              <p className="text-[11.5px] min-[1680px]:text-[12px] font-normal text-[#EE464C] leading-snug mt-2 text-center">
                {otpError}
              </p>
            )}
          </div>

          <div className="flex items-center justify-between font-sans text-[11.5px] sm:text-[12.5px] min-[1680px]:text-[13.5px] text-muted-foreground mb-3.5 sm:mb-4 min-[1680px]:mb-5 px-0.5 w-full">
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
            className={`w-full h-[39px] sm:h-[41px] min-[1680px]:h-[45px] text-[13px] sm:text-[13.5px] min-[1680px]:text-[14px] !font-normal rounded-lg !text-white active:scale-[0.99] transition-none cursor-pointer shadow-sm ${
              isOtpComplete ? 'opacity-100 shadow-md' : 'opacity-60'
            }`}
          >
            <span className="text-white font-normal">
              Xác thực mã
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
