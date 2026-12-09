'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { X, AlertCircle, Loader2 } from 'lucide-react';
import { Alert } from '@/components/ui';
import { FolderOpenIcon } from '@/components/ui/icons';
import { adminMemberService } from '@/lib/api';
import { getErrorMessage } from '@/lib/utils/error-helper';
import { captureNormalizedFaceBlob } from '@/lib/utils/face-capture';

interface MemberFaceTarget {
  id: string;
  memberCode: string;
  fullName: string;
  avatarUrl?: string | null;
}

interface MemberFaceEnrollmentModalProps {
  isOpen: boolean;
  onClose: () => void;
  member: MemberFaceTarget | null;
  isUpdate?: boolean;
  onSuccess?: () => void;
}

type ModalStep = 'CAPTURE' | 'PREVIEW';

export function MemberFaceEnrollmentModal({
  isOpen,
  onClose,
  member,
  isUpdate = false,
  onSuccess,
}: MemberFaceEnrollmentModalProps) {
  const [step, setStep] = useState<ModalStep>('CAPTURE');
  const [capturedBlob, setCapturedBlob] = useState<Blob | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [capturedFileName, setCapturedFileName] = useState<string>('face-capture.jpg');

  const [cameraLoading, setCameraLoading] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [scanProgress, setScanProgress] = useState(0);
  const [submitProgress, setSubmitProgress] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [alert, setAlert] = useState<{ variant: 'success' | 'danger'; message: string } | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const submitProgressTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (!alert) return;
    const timer = setTimeout(() => {
      setAlert(null);
    }, 5000);
    return () => clearTimeout(timer);
  }, [alert]);

  const playSuccessChime = useCallback(() => {
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(1320, ctx.currentTime + 0.12);
      gain.gain.setValueAtTime(0.12, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.3);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.3);
    } catch {}
  }, []);

  const stopCameraStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  const startCameraStream = useCallback(async () => {
    stopCameraStream();
    setCameraLoading(true);
    setCameraError(null);

    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error('Thiết bị hoặc trình duyệt không hỗ trợ truy cập camera.');
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 1280 },
          height: { ideal: 720 },
          facingMode: 'user',
        },
        audio: false,
      });

      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => {});
      }
    } catch (err) {
      const msg = getErrorMessage(err) || 'Không thể mở camera. Vui lòng kiểm tra quyền truy cập.';
      setCameraError(msg);
      setAlert({ variant: 'danger', message: msg });
    } finally {
      setCameraLoading(false);
    }
  }, [stopCameraStream]);

  useEffect(() => {
    if (!isOpen) {
      stopCameraStream();
      if (submitProgressTimerRef.current) {
        clearInterval(submitProgressTimerRef.current);
        submitProgressTimerRef.current = null;
      }
      const resetTimer = setTimeout(() => {
        setStep('CAPTURE');
        setCapturedBlob(null);
        setPreviewUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return null;
        });
        setScanProgress(0);
        setSubmitProgress(0);
        setAlert(null);
        setCameraError(null);
      }, 0);
      return () => clearTimeout(resetTimer);
    }

    let startTimer: ReturnType<typeof setTimeout> | null = null;
    if (step === 'CAPTURE') {
      startTimer = setTimeout(() => {
        void startCameraStream();
      }, 0);
    } else {
      stopCameraStream();
    }

    return () => {
      if (startTimer) clearTimeout(startTimer);
      stopCameraStream();
      if (submitProgressTimerRef.current) {
        clearInterval(submitProgressTimerRef.current);
        submitProgressTimerRef.current = null;
      }
    };
  }, [isOpen, step, startCameraStream, stopCameraStream]);

  const handleCapturePhoto = useCallback(() => {
    const video = videoRef.current;
    if (!video || video.readyState < 2) {
      const msg = 'Camera chưa sẵn sàng. Vui lòng đợi giây lát.';
      setCameraError(msg);
      setAlert({ variant: 'danger', message: msg });
      return;
    }

    captureNormalizedFaceBlob(
      video,
      (blob) => {
        const url = URL.createObjectURL(blob);
        setPreviewUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return url;
        });
        setCapturedBlob(blob);
        setCapturedFileName(`member-${member?.memberCode || 'face'}-${Date.now()}.jpg`);
        playSuccessChime();
        setAlert({
          variant: 'success',
          message: `Quét khuôn mặt hoàn tất cho ${member?.fullName || 'hội viên'}!`,
        });
        setStep('PREVIEW');
      },
      { mirror: true },
    );
  }, [member?.memberCode, member?.fullName, playSuccessChime]);

  useEffect(() => {
    if (!isOpen || step !== 'CAPTURE' || cameraLoading || !!cameraError) {
      const resetTimer = setTimeout(() => setScanProgress(0), 0);
      return () => clearTimeout(resetTimer);
    }

    const interval = setInterval(() => {
      setScanProgress((prev) => {
        if (prev >= 100) {
          clearInterval(interval);
          handleCapturePhoto();
          return 100;
        }
        return prev + 1;
      });
    }, 40);

    return () => clearInterval(interval);
  }, [isOpen, step, cameraLoading, cameraError, handleCapturePhoto]);

  const handleRescan = () => {
    setCapturedBlob(null);
    setPreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
    setAlert(null);
    setScanProgress(0);
    setSubmitProgress(0);
    if (step === 'CAPTURE') {
      startCameraStream();
    } else {
      setStep('CAPTURE');
    }
  };

  const handleSubmit = async () => {
    if (!member || !capturedBlob) return;
    setIsSubmitting(true);
    setSubmitProgress(15);
    setAlert(null);

    if (submitProgressTimerRef.current) {
      clearInterval(submitProgressTimerRef.current);
    }

    submitProgressTimerRef.current = setInterval(() => {
      setSubmitProgress((prev) => {
        if (prev >= 92) return prev;
        const inc = Math.floor(Math.random() * 8) + 3;
        return Math.min(92, prev + inc);
      });
    }, 120);

    try {
      await adminMemberService.registerFace(member.id, capturedBlob, capturedFileName);
      if (submitProgressTimerRef.current) {
        clearInterval(submitProgressTimerRef.current);
        submitProgressTimerRef.current = null;
      }
      setSubmitProgress(100);
      playSuccessChime();
      onSuccess?.();
      onClose();
    } catch (err) {
      if (submitProgressTimerRef.current) {
        clearInterval(submitProgressTimerRef.current);
        submitProgressTimerRef.current = null;
      }
      setSubmitProgress(0);
      setAlert({
        variant: 'danger',
        message:
          getErrorMessage(err) || 'Không thể đăng ký khuôn mặt. Vui lòng thử lại với ảnh rõ nét hơn.',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen || !member) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={isUpdate ? 'Cập nhật FaceID' : 'Quét khuôn mặt'}
      className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-[1px] animate-in fade-in duration-200"
      onClick={onClose}
    >
      {alert && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="fixed top-4 left-1/2 lg:left-[calc(50%+130px)] -translate-x-1/2 z-[100] w-auto max-w-[92vw] md:max-w-[680px] pointer-events-auto animate-in fade-in slide-in-from-top-3 duration-200 px-4"
        >
          <Alert
            size="sm"
            variant={alert.variant}
            onClose={() => setAlert(null)}
            className="w-auto min-w-[320px] max-w-[92vw] md:max-w-[680px] shadow-[0px_8px_24px_rgba(0,0,0,0.15)] border border-[#E5E5E5] bg-white pr-3"
          >
            <p className="text-[13px] font-normal !font-normal text-[#202939] leading-snug break-words">
              {alert.message}
            </p>
          </Alert>
        </div>
      )}

      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:w-[600px] min-[1680px]:w-[680px] max-w-full bg-white h-full shadow-[0px_25px_50px_-12px_rgba(0,0,0,0.25)] border-l border-[#E2E8F0] flex flex-col overflow-hidden animate-in slide-in-from-right duration-300"
      >
        <div className="pt-4 pb-3 min-[1680px]:pt-6 min-[1680px]:pb-4 pr-5 min-[1680px]:pr-6 pl-0 flex items-center justify-between shrink-0 bg-white border-b border-[#F1F5F9]">
          <div className="flex items-center h-[24px] min-[1680px]:h-[28px] border-l-[4px] border-[#064343] pl-4 min-[1680px]:pl-5">
            <h2 className="text-[17px] min-[1680px]:text-[22px] font-bold text-[#011010] leading-none tracking-[-0.025em]">
              {isUpdate ? 'Cập nhật FaceID' : 'Quét khuôn mặt'}
            </h2>
          </div>

          <div className="flex items-center gap-3 sm:gap-4">
            <div className="text-[12px] min-[1680px]:text-[13px] text-[#64748B] truncate">
              <span>Đang chọn: </span>
              <span className="font-semibold text-[#064343]">{member.fullName}</span>
            </div>

            <div className="hidden sm:block w-[1px] h-4 bg-[#E2E8F0]" />

            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng"
              className="w-8 h-8 rounded-full bg-[#F5F5F5] hover:bg-[#E5E5E5] text-[#525252] flex items-center justify-center transition-colors cursor-pointer ml-1"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-4 sm:px-5 min-[1680px]:px-6 py-5 min-[1680px]:py-6 flex flex-col items-center justify-center gap-4">
          {step === 'CAPTURE' && (
            <div className="relative w-full max-w-[460px] min-[1680px]:max-w-[540px] aspect-square rounded-[12px] overflow-hidden bg-slate-950 border border-[#E2E8F0] flex items-center justify-center">
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="w-full h-full object-cover -scale-x-100"
              />
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center z-10">
                <div className="relative w-[210px] h-[265px] sm:w-[230px] sm:h-[290px] rounded-[50%] border-2 border-[#10B981] shadow-[0_0_0_9999px_rgba(0,0,0,0.45)] transition-all flex items-center justify-center overflow-hidden">
                  <div className="absolute inset-0 border-2 border-dashed border-[#10B981]/60 rounded-[50%] animate-spin duration-3000" />
                  <div
                    className="absolute bottom-0 left-0 right-0 bg-[#10B981]/25 transition-all duration-75"
                    style={{ height: `${scanProgress}%` }}
                  />
                  <div className="absolute top-3 px-2.5 py-0.5 rounded-full bg-black/70 backdrop-blur-xs text-[#10B981] text-[10px] font-semibold tracking-wide border border-[#10B981]/40 flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#10B981] animate-pulse" />
                    <span>FaceID Scan {scanProgress}%</span>
                  </div>
                </div>
                <span className="mt-3 px-3 py-1 rounded-full bg-black/70 text-white text-[11px] font-medium backdrop-blur-xs flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                  <span>{`Đang quét mẫu khuôn mặt (${scanProgress}%)... Vui lòng giữ thẳng mặt`}</span>
                </span>
              </div>
              {cameraLoading && (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/75 text-white gap-2 z-20">
                  <Loader2 className="w-7 h-7 animate-spin" />
                  <span className="text-[13px]">Đang khởi động camera...</span>
                </div>
              )}
              {cameraError && (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/85 text-white p-6 text-center gap-3 z-20">
                  <AlertCircle className="w-8 h-8 text-rose-400" />
                  <p className="text-[13px] text-slate-200">{cameraError}</p>
                  <button
                    type="button"
                    onClick={startCameraStream}
                    className="px-4 py-2 rounded-[8px] bg-white/10 hover:bg-white/20 text-white text-[13px] font-medium transition-colors cursor-pointer"
                  >
                    Thử lại
                  </button>
                </div>
              )}
            </div>
          )}

          {step === 'PREVIEW' && previewUrl && (
            <div className="relative w-full max-w-[460px] min-[1680px]:max-w-[540px] aspect-square rounded-[12px] overflow-hidden bg-slate-950 border border-[#E2E8F0] flex items-center justify-center">
              <img src={previewUrl} alt="Face preview" className="w-full h-full object-contain" />

              {isSubmitting && (
                <div className="absolute inset-0 bg-black/80 backdrop-blur-xs flex flex-col items-center justify-center text-white z-30 px-6">
                  <span className="text-[16px] font-semibold text-white tracking-wide">
                    Đang phân tích...
                  </span>
                  <div className="w-56 sm:w-64 h-2 bg-white/20 rounded-full overflow-hidden mt-3 shadow-inner">
                    <div
                      className="h-full bg-[#10B981] rounded-full transition-all duration-150 ease-out"
                      style={{ width: `${submitProgress}%` }}
                    />
                  </div>
                  <span className="text-[12px] text-slate-300 mt-2 font-medium">
                    {submitProgress}% • Vui lòng đợi giây lát
                  </span>
                </div>
              )}

              {!isSubmitting && (
                <div className="absolute top-3 left-3 px-3 py-1 rounded-[6px] bg-black/70 backdrop-blur-xs text-white text-[12px] font-medium flex items-center gap-1.5 border border-white/10">
                  <span className="w-2 h-2 rounded-full bg-[#06D7A0]" />
                  <span>Quét khuôn mặt hoàn tất</span>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="min-h-[64px] min-[1680px]:min-h-[76px] py-2.5 min-[1680px]:py-3 px-4 sm:px-6 bg-[#F8FAFC] border-t border-[#E2E8F0] flex flex-nowrap items-center justify-end gap-2.5 shrink-0">
          <button
            type="button"
            disabled={isSubmitting}
            onClick={handleRescan}
            className="h-[36px] min-[1680px]:h-[40px] px-4 min-[1680px]:px-5 bg-white border border-[#CDD5DF] text-[#525252] text-[12.5px] min-[1680px]:text-[13.5px] font-medium rounded-[10px] hover:bg-slate-50 transition-colors cursor-pointer shrink-0 disabled:opacity-50"
          >
            Quét lại
          </button>
          <button
            type="button"
            disabled={step !== 'PREVIEW' || !capturedBlob || isSubmitting}
            onClick={handleSubmit}
            className="h-[36px] min-[1680px]:h-[40px] px-4 min-[1680px]:px-5 bg-[#064343] hover:bg-[#053737] text-white text-[12.5px] min-[1680px]:text-[13.5px] font-semibold rounded-[10px] inline-flex items-center justify-center gap-2 transition-colors cursor-pointer shrink-0 disabled:cursor-not-allowed"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Đang lưu...</span>
              </>
            ) : (
              <>
                <FolderOpenIcon className="w-[18px] h-[18px]" color="#FFFFFF" />
                <span>Lưu khuôn mặt</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
