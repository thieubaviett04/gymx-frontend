'use client';

import React, { useState, useEffect, useRef, useCallback, useMemo, Suspense } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  RefreshCw,
  ScanFace,
  X,
} from 'lucide-react';
import { Link } from '@/i18n/routing';
import {
  Alert,
  DataTable,
  FigmaCalendarIcon,
  type ColumnDef,
} from '@/components/ui';
import { AttendanceDetailSlidePanel } from '@/components/admin/attendance/AttendanceDetailSlidePanel';
import {
  FaceIdIcon,
  formatClockTime,
} from '@/components/admin/attendance/attendanceUtils';
import { TicketEmptyState } from '@/components/admin/member-packages/shared/TicketEmptyState';
import { ConnectionErrorState } from '@/components/shared';
import employeeService from '@/lib/api/modules/employeeService';
import { useAuthStore } from '@/lib/store/authStore';
import { useUiStore } from '@/lib/store/uiStore';
import { getErrorMessage } from '@/lib/utils/error-helper';
import { captureNormalizedFaceBlobSync } from '@/lib/utils/face-capture';
import { cn } from '@/lib/utils';
import type {
  AttendanceCheckResult,
  EmployeeCheckinItem,
} from '@/types/employee';

function getTodayVnDateStr(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Ho_Chi_Minh',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

interface FaceEnrollmentStationViewProps {
  mode?: 'admin' | 'kiosk';
}

function FaceEnrollmentStationContent({ mode = 'admin' }: FaceEnrollmentStationViewProps) {
  const isKioskMode = mode === 'kiosk';
  const user = useAuthStore((s) => s.user);
  const isDeskAccount = user?.hasEmployeeProfile === false;
  const queryClient = useQueryClient();
  const isSidebarOpen = useUiStore((s) => s.isSidebarOpen);
  const [sessionCheckins, setSessionCheckins] = useState<EmployeeCheckinItem[]>([]);

  const [liveNow, setLiveNow] = useState<Date>(() => new Date());

  // Camera & automatic continuous scan state
  const [cameraLoading, setCameraLoading] = useState<boolean>(true);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [isScanning, setIsScanning] = useState<boolean>(false);
  const [scanProgress, setScanProgress] = useState<number>(0);
  const [isCooldown, setIsCooldown] = useState<boolean>(false);

  // Submission & feedback
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [submitProgress, setSubmitProgress] = useState<number>(0);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitSuccess, setSubmitSuccess] = useState<string | null>(null);
  const [lastCheckResult, setLastCheckResult] = useState<AttendanceCheckResult | null>(null);

  // Detail slide panel
  const [detailRecord, setDetailRecord] = useState<EmployeeCheckinItem | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const autoScanTimerRef = useRef<NodeJS.Timeout | null>(null);
  const scanIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const cooldownTimerRef = useRef<NodeJS.Timeout | null>(null);
  const submitProgressTimerRef = useRef<NodeJS.Timeout | null>(null);

  const todayStr = getTodayVnDateStr();

  // Live clock
  useEffect(() => {
    const timer = setInterval(() => setLiveNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (submitError || submitSuccess) {
      const timer = setTimeout(() => {
        setSubmitError(null);
        setSubmitSuccess(null);
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [submitError, submitSuccess]);

  useEffect(() => {
    if (!lastCheckResult) return;
    const timer = setTimeout(() => setLastCheckResult(null), 5000);
    return () => clearTimeout(timer);
  }, [lastCheckResult]);

  const {
    data: todayCheckinsRes,
    isLoading: isLoadingTodayCheckins,
    isError: isTodayCheckinsError,
    error: todayCheckinsError,
    refetch: refetchTodayCheckins,
  } = useQuery({
    queryKey: ['admin-employee-checkins-today', todayStr],
    queryFn: () =>
      employeeService.getAllCheckins({
        fromDate: todayStr,
        toDate: todayStr,
        pageIndex: 1,
        pageSize: 30,
      }),
    enabled: !isKioskMode,
  });

  const recentCheckins = useMemo<EmployeeCheckinItem[]>(
    () =>
      isKioskMode
        ? sessionCheckins
        : (todayCheckinsRes?.data?.items ?? []).filter((item) =>
            Boolean(item.checkInAt || item.checkOutAt),
          ),
    [isKioskMode, sessionCheckins, todayCheckinsRes],
  );

  const playSuccessChime = useCallback(() => {
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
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
      osc.onended = () => {
        void ctx.close().catch(() => {});
      };
    } catch {
      // Ignore audio errors
    }
  }, []);

  const captureFrameBlob = useCallback((): Blob | null => {
    if (!videoRef.current) return null;
    return captureNormalizedFaceBlobSync(videoRef.current);
  }, []);

  const clearScanTimers = useCallback(() => {
    if (autoScanTimerRef.current) {
      clearTimeout(autoScanTimerRef.current);
      autoScanTimerRef.current = null;
    }
    if (scanIntervalRef.current) {
      clearInterval(scanIntervalRef.current);
      scanIntervalRef.current = null;
    }
  }, []);

  const invalidateAttendanceQueries = useCallback(() => {
    void refetchTodayCheckins();
    void queryClient.invalidateQueries({ queryKey: ['admin-employee-checkins-all'] });
    void queryClient.invalidateQueries({ queryKey: ['admin-employee-checkins'] });
    void queryClient.invalidateQueries({ queryKey: ['notifications'] });
    void queryClient.invalidateQueries({ queryKey: ['notifications-unread-count'] });
  }, [queryClient, refetchTodayCheckins]);

  const startSubmitProgress = useCallback(() => {
    setIsSubmitting(true);
    setSubmitProgress(20);
    setSubmitError(null);
    setSubmitSuccess(null);

    if (submitProgressTimerRef.current) {
      clearInterval(submitProgressTimerRef.current);
    }

    submitProgressTimerRef.current = setInterval(() => {
      setSubmitProgress((prev) => {
        if (prev >= 92) return prev;
        return Math.min(92, prev + Math.floor(Math.random() * 8) + 3);
      });
    }, 120);
  }, []);

  const stopSubmitProgress = useCallback((finalValue: number) => {
    if (submitProgressTimerRef.current) {
      clearInterval(submitProgressTimerRef.current);
      submitProgressTimerRef.current = null;
    }
    setSubmitProgress(finalValue);
    setIsSubmitting(false);
  }, []);

  const startCooldown = useCallback((ms: number) => {
    if (cooldownTimerRef.current) {
      clearTimeout(cooldownTimerRef.current);
    }
    setIsCooldown(true);
    cooldownTimerRef.current = setTimeout(() => {
      setIsCooldown(false);
      cooldownTimerRef.current = null;
    }, ms);
  }, []);

  const executeFaceCheck = useCallback(
    async (blob: Blob) => {
      setLastCheckResult(null);
      startSubmitProgress();

      try {
        const res = await employeeService.faceCheckAttendance(blob);
        stopSubmitProgress(100);

        if (res?.data) {
          setLastCheckResult(res.data);
          setSubmitSuccess(res.data.message);
          playSuccessChime();
          if (isKioskMode && res.data.record) {
            const scannedRecord = res.data.record;
            setSessionCheckins((prev) => [
              scannedRecord,
              ...prev.filter((item) => item.id !== scannedRecord.id),
            ]);
          } else {
            invalidateAttendanceQueries();
          }
        } else {
          startCooldown(3500);
        }
      } catch (err: unknown) {
        stopSubmitProgress(0);
        setSubmitError(getErrorMessage(err) || 'Chưa nhận diện được khuôn mặt. Đang thử lại...');
        startCooldown(3500);
      }
    },
    [invalidateAttendanceQueries, isKioskMode, playSuccessChime, startCooldown, startSubmitProgress, stopSubmitProgress],
  );

  const startCameraStream = useCallback(async () => {
    await Promise.resolve();

    if (streamRef.current && streamRef.current.getTracks().some((t) => t.readyState === 'live')) {
      if (videoRef.current && videoRef.current.srcObject !== streamRef.current) {
        videoRef.current.srcObject = streamRef.current;
        videoRef.current.play().catch(() => {});
      }
      setCameraLoading(false);
      setCameraError(null);
      return;
    }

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
        videoRef.current.onloadedmetadata = () => {
          videoRef.current?.play().catch(() => {});
          setCameraLoading(false);
        };
        videoRef.current.play().catch(() => {});
      }
    } catch (err: unknown) {
      const isNotAllowed = err instanceof Error && err.name === 'NotAllowedError';
      setCameraError(
        isNotAllowed
          ? 'Quyền truy cập camera bị từ chối. Vui lòng cấp quyền camera trong trình duyệt.'
          : 'Không thể khởi động camera. Vui lòng kiểm tra lại thiết bị.',
      );
      setCameraLoading(false);
    }
  }, []);

  // Initialize camera stream on mount
  useEffect(() => {
    const startTimer = setTimeout(() => {
      void startCameraStream();
    }, 0);

    return () => {
      clearTimeout(startTimer);
      clearScanTimers();
      if (cooldownTimerRef.current) {
        clearTimeout(cooldownTimerRef.current);
        cooldownTimerRef.current = null;
      }
      if (submitProgressTimerRef.current) {
        clearInterval(submitProgressTimerRef.current);
        submitProgressTimerRef.current = null;
      }
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
      }
    };
  }, [clearScanTimers, startCameraStream]);

  // Continuous automatic face scanning loop (default behavior)
  useEffect(() => {
    if (cameraLoading || cameraError || isSubmitting || lastCheckResult || isCooldown) {
      return;
    }

    const duration = 2200;
    const initTimer = setTimeout(() => {
      setIsScanning(true);
      setScanProgress(0);
      const startTime = Date.now();

      scanIntervalRef.current = setInterval(() => {
        const elapsed = Date.now() - startTime;
        setScanProgress(Math.min(100, Math.round((elapsed / duration) * 100)));
      }, 45);

      autoScanTimerRef.current = setTimeout(() => {
        clearScanTimers();
        setIsScanning(false);
        setScanProgress(100);

        const blob = captureFrameBlob();
        if (blob) {
          void executeFaceCheck(blob);
        } else {
          startCooldown(2000);
        }
      }, duration);
    }, 350);

    return () => {
      clearTimeout(initTimer);
      clearScanTimers();
    };
  }, [
    cameraLoading,
    cameraError,
    isSubmitting,
    lastCheckResult,
    isCooldown,
    clearScanTimers,
    captureFrameBlob,
    executeFaceCheck,
    startCooldown,
  ]);

  const liveTimeStr = liveNow.toLocaleTimeString('vi-VN', {
    timeZone: 'Asia/Ho_Chi_Minh',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });
  const liveDateStr = liveNow.toLocaleDateString('vi-VN', {
    timeZone: 'Asia/Ho_Chi_Minh',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });

  const recentColumns: ColumnDef<EmployeeCheckinItem>[] = useMemo(
    () => [
      {
        key: 'employeeName',
        header: 'Tên',
        width: 'w-[48%]',
        pr: 'pr-2',
        render: (item) => (
          <span className="text-[13px] min-[1680px]:text-[13.5px] font-normal text-[#202939] truncate block">
            {item.employeeName || '—'}
          </span>
        ),
      },
      {
        key: 'actionType',
        header: 'Kiểu',
        width: 'w-[32%]',
        className: 'whitespace-nowrap',
        pr: 'pr-2',
        render: (item) => {
          const isCheckOut = Boolean(item.checkOutAt);
          return (
            <div className="inline-flex items-center gap-1.5 whitespace-nowrap text-[13px] font-normal text-[#202939]">
              <span
                className={cn(
                  'w-1.5 h-1.5 rounded-full shrink-0',
                  isCheckOut ? 'bg-[#0284C7]' : 'bg-[#06D7A0]',
                )}
              />
              <span>{isCheckOut ? 'Check-out' : 'Check-in'}</span>
            </div>
          );
        },
      },
      {
        key: 'actionTime',
        header: 'Giờ',
        width: 'w-[20%]',
        className: 'whitespace-nowrap',
        render: (item) => {
          const isCheckOut = Boolean(item.checkOutAt);
          const displayTime = formatClockTime(isCheckOut ? item.checkOutAt : item.checkInAt);
          return (
            <span className="text-[13px] font-normal text-[#202939] tabular-nums whitespace-nowrap">
              {displayTime}
            </span>
          );
        },
      },
    ],
    [],
  );

  return (
    <div className="w-full flex-1 flex flex-col">
      {(submitError || submitSuccess) && (
        <div
          className={cn(
            'fixed top-3.5 md:top-4 -translate-x-1/2 z-[120] w-auto max-w-[92vw] md:max-w-[780px] pointer-events-auto animate-in fade-in slide-in-from-top-3 duration-200 px-4',
            isSidebarOpen
              ? 'left-1/2 lg:left-[calc(50%+118px)] min-[1680px]:left-[calc(50%+130px)]'
              : 'left-1/2',
          )}
        >
          <Alert
            size="sm"
            variant={
              submitSuccess
                ? 'success'
                : submitError?.includes('hoàn tất')
                  ? 'warning'
                  : 'danger'
            }
            onClose={() => {
              setSubmitError(null);
              setSubmitSuccess(null);
            }}
            className="w-auto min-w-[280px] max-w-[92vw] md:max-w-[780px] shadow-[0px_8px_24px_rgba(0,0,0,0.15)] border border-[#E5E5E5] bg-white pr-3"
          >
            <p className="text-[13px] font-normal !font-normal text-[#202939] leading-snug">
              {submitError || submitSuccess}
            </p>
          </Alert>
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch flex-1">
        {/* Khối trái: Camera chấm công tự động (chiếm 8/12 cột) */}
        <div className="xl:col-span-8 bg-white rounded-[8px] border border-[#E2E8F0] px-4 sm:px-5 min-[1680px]:px-6 pt-4 sm:pt-5 min-[1680px]:pt-6 pb-4 sm:pb-5 min-[1680px]:pb-6 shadow-xs relative overflow-hidden flex flex-col">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5">
            <div className="min-w-0">
              <div className="relative flex items-center min-h-[24px] min-[1680px]:min-h-[28px]">
                <span className="absolute -left-4 sm:-left-5 min-[1680px]:-left-6 top-1/2 -translate-y-1/2 w-[4px] h-5 min-[1680px]:h-6 bg-[#064343] rounded-none pointer-events-none" />
                <h2 className="text-[17px] min-[1680px]:text-[20px] font-bold text-[#011010] leading-none tracking-[-0.025em]">
                  Camera chấm công
                </h2>
              </div>
              <p className="text-[12.5px] min-[1680px]:text-[13px] text-[#64748B] mt-1 min-[1680px]:mt-1.5 font-normal">
                Đưa khuôn mặt vào khung hình để tự động chấm công
              </p>
            </div>

            {/* Ngày giờ hiện tại dùng icon lịch hệ thống */}
            <div className="inline-flex items-center gap-1.5 text-[13.5px] shrink-0 self-start sm:self-auto">
              <FigmaCalendarIcon className="w-[18px] h-[18px] text-[#064343] shrink-0" />
              <div className="inline-flex items-center gap-1 font-sans leading-none">
                <span className="font-medium text-[#202939] tabular-nums">{liveDateStr}</span>
                <span className="text-[#94A3B8]">·</span>
                <span className="font-semibold text-[#064343] tabular-nums">{liveTimeStr}</span>
              </div>
            </div>
          </div>

          <div className="flex-1 flex items-center justify-center py-2">
            <div className="relative w-full max-w-[440px] sm:max-w-[480px] h-[310px] sm:h-[350px] rounded-[8px] overflow-hidden bg-slate-950 border border-[#E2E8F0] flex items-center justify-center">
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className="w-full h-full object-cover -scale-x-100"
              onLoadedMetadata={() => {
                videoRef.current?.play().catch(() => {});
                setCameraLoading(false);
              }}
            />

            {cameraLoading && (
              <div className="absolute inset-0 flex flex-col items-center justify-center text-white z-20 bg-slate-950/85 backdrop-blur-xs">
                <RefreshCw className="w-8 h-8 animate-spin text-[#06D7A0] mb-2.5" />
                <p className="text-[14px] text-slate-300">Đang khởi động camera...</p>
              </div>
            )}

            {cameraError && (
              <div className="absolute inset-0 p-6 flex flex-col items-center justify-center text-center max-w-[400px] mx-auto z-20 bg-slate-950/95">
                <AlertCircle className="w-9 h-9 text-red-400 mb-2.5" />
                <p className="text-[14px] text-white font-medium mb-4">{cameraError}</p>
                <button
                  type="button"
                  onClick={() => void startCameraStream()}
                  className="px-4 py-2 bg-[#064343] hover:bg-[#053737] text-white rounded-[8px] text-[13px] font-medium transition-colors cursor-pointer"
                >
                  Thử kết nối lại
                </button>
              </div>
            )}

            {!cameraLoading && !cameraError && !lastCheckResult && (
              <div className="absolute inset-0 pointer-events-none flex flex-col items-center justify-center z-10 px-4">
                {/* Pill trạng thái đặt bên trên khung oval để không bao giờ bị cắt chữ */}
                <div className="mb-2.5 px-3 py-1 rounded-full bg-black/75 backdrop-blur-xs text-[#06D7A0] text-[11.5px] font-semibold tracking-wide border border-[#06D7A0]/40 inline-flex items-center gap-2 whitespace-nowrap">
                  <span
                    className={cn(
                      'w-2 h-2 rounded-full',
                      isCooldown ? 'bg-[#FDAD73]' : 'bg-[#06D7A0] animate-pulse',
                    )}
                  />
                  <span>
                    {isSubmitting
                      ? `Đang nhận diện (${submitProgress}%)`
                      : isCooldown
                        ? 'Đang chờ lượt quét tiếp theo...'
                        : isScanning
                          ? `Đang quét tự động ${scanProgress}%`
                          : 'Tự động quét sẵn sàng'}
                  </span>
                </div>

                <div className="relative w-[165px] h-[205px] sm:w-[180px] sm:h-[225px] rounded-[50%] border-2 border-[#06D7A0] shadow-[0_0_0_9999px_rgba(0,0,0,0.44)] transition-all flex items-center justify-center overflow-hidden">
                  <div className="absolute inset-0 border-2 border-dashed border-[#06D7A0]/50 rounded-[50%] animate-spin duration-3000" />
                  {isScanning && (
                    <div
                      className="absolute bottom-0 left-0 right-0 bg-[#06D7A0]/20 transition-all duration-75"
                      style={{ height: `${scanProgress}%` }}
                    />
                  )}
                </div>

                <span className="mt-2.5 px-3.5 py-1 rounded-full bg-black/75 text-white text-[11.5px] font-medium backdrop-blur-xs whitespace-nowrap">
                  Giữ khuôn mặt ổn định trong khung hình
                </span>
              </div>
            )}

            {isSubmitting && (
              <div className="absolute inset-0 bg-black/75 backdrop-blur-xs flex flex-col items-center justify-center text-white z-30 px-6">
                <ScanFace className="w-10 h-10 text-[#06D7A0] animate-pulse mb-3" />
                <span className="text-[15px] font-semibold text-white">
                  Đang đối chiếu khuôn mặt &amp; ghi nhận ca...
                </span>
                <div className="w-64 sm:w-72 h-2 bg-white/20 rounded-full overflow-hidden mt-3">
                  <div
                    className="h-full bg-[#06D7A0] rounded-full transition-all duration-150 ease-out"
                    style={{ width: `${submitProgress}%` }}
                  />
                </div>
              </div>
            )}

            {lastCheckResult && !isSubmitting && (
              <div className="absolute inset-0 bg-black/75 backdrop-blur-sm z-30 flex items-center justify-center p-4">
                <div className="w-full max-w-[430px] bg-white rounded-[12px] p-6 shadow-2xl border border-[#E2E8F0] animate-in zoom-in-95 duration-200">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-11 h-11 rounded-full bg-[#06D7A0]/15 flex items-center justify-center shrink-0">
                        <CheckCircle2 className="w-6 h-6 text-[#064343]" />
                      </div>
                      <div>
                        <span
                          className={cn(
                            'inline-block text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full mb-1',
                            lastCheckResult.actionType === 'CHECK_IN'
                              ? 'bg-[#06D7A0]/20 text-[#064343]'
                              : 'bg-[#4BC9F0]/20 text-[#0369A1]',
                          )}
                        >
                          {lastCheckResult.actionType === 'CHECK_IN'
                            ? 'Check-in vào ca thành công'
                            : 'Check-out ra ca thành công'}
                        </span>
                        <h3 className="text-[17px] font-bold text-[#011010] leading-snug">
                          {lastCheckResult.record.employeeName}
                        </h3>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setLastCheckResult(null)}
                      className="w-7 h-7 rounded-full bg-[#F0F5F5] hover:bg-[#E3EDED] flex items-center justify-center text-[#525252] cursor-pointer"
                      aria-label="Đóng thẻ kết quả"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="mt-4 pt-4 border-t border-[#F1F5F9] grid grid-cols-1 sm:grid-cols-2 gap-3 text-[13px]">
                    <div>
                      <span className="text-[#64748B] block text-[12px]">Mã nhân viên</span>
                      <span className="font-semibold text-[#064343]">
                        {lastCheckResult.record.employeeCode}
                      </span>
                    </div>
                    <div>
                      <span className="text-[#64748B] block text-[12px]">Ca làm việc</span>
                      <span className="font-medium text-[#011010]">
                        {lastCheckResult.record.shiftName}
                      </span>
                    </div>
                    <div>
                      <span className="text-[#64748B] block text-[12px]">Giờ vào</span>
                      <span className="font-medium text-[#011010] tabular-nums">
                        {formatClockTime(lastCheckResult.record.checkInAt)}
                      </span>
                    </div>
                    <div>
                      <span className="text-[#64748B] block text-[12px]">Giờ ra</span>
                      <span className="font-medium text-[#011010] tabular-nums">
                        {lastCheckResult.record.checkOutAt
                          ? formatClockTime(lastCheckResult.record.checkOutAt)
                          : 'Đang trong ca'}
                      </span>
                    </div>
                    {lastCheckResult.confidence !== null &&
                      lastCheckResult.confidence !== undefined && (
                        <div>
                          <span className="text-[#64748B] block text-[12px]">Độ khớp FaceID</span>
                          <span className="font-semibold text-[#064343] inline-flex items-center gap-1">
                            <FaceIdIcon className="w-3.5 h-3.5" />
                            {lastCheckResult.confidence}%
                          </span>
                        </div>
                      )}
                    <div>
                      <span className="text-[#64748B] block text-[12px]">Đi muộn / Về sớm</span>
                      <span className="font-medium text-[#011010]">
                        {lastCheckResult.record.lateMinutes}p /{' '}
                        {lastCheckResult.record.earlyLeaveMinutes}p
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setLastCheckResult(null)}
                    className="mt-5 w-full h-[40px] bg-[#064343] hover:bg-[#053737] text-white rounded-[8px] text-[13.5px] font-medium transition-colors cursor-pointer"
                  >
                    Tiếp tục quét lượt tiếp theo
                  </button>
                </div>
              </div>
            )}
            </div>
          </div>
        </div>

        {/* Khối phải: Chấm công gần nhất dạng bảng 3 cột chuẩn DataTable (chiếm 4/12 cột) */}
        <div className="xl:col-span-4 bg-white rounded-[8px] border border-[#E2E8F0] px-4 sm:px-5 min-[1680px]:px-6 pt-4 sm:pt-5 min-[1680px]:pt-6 pb-4 sm:pb-5 min-[1680px]:pb-6 shadow-xs relative overflow-hidden flex flex-col gap-4">
          <div className="flex items-center justify-between gap-3">
            <div className="relative flex items-center min-h-[24px] min-[1680px]:min-h-[28px]">
              <span className="absolute -left-4 sm:-left-5 min-[1680px]:-left-6 top-1/2 -translate-y-1/2 w-[4px] h-5 min-[1680px]:h-6 bg-[#064343] rounded-none pointer-events-none" />
              <h2 className="text-[17px] min-[1680px]:text-[20px] font-bold text-[#011010] leading-none tracking-[-0.025em]">
                {isKioskMode ? 'Lượt chấm công hôm nay' : 'Chấm công gần nhất'}
              </h2>
            </div>
            {(!isKioskMode || !isDeskAccount) && (
              <Link
                href={isKioskMode ? '/receptionist/my-attendance' : '/admin/attendance'}
                className="inline-flex items-center gap-1 text-[12.5px] font-medium text-[#064343] hover:underline shrink-0"
              >
                <span>{isKioskMode ? 'Lịch sử công' : 'Xem tất cả'}</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </Link>
            )}
          </div>

          {/* Bảng danh sách chấm công gần nhất theo GymX Design System */}
          <div className="flex-1 flex flex-col min-h-0">
            {!isKioskMode && isTodayCheckinsError ? (
              <div className="flex-1 flex items-center justify-center">
                <ConnectionErrorState
                  error={todayCheckinsError}
                  size="sm"
                  resourceLabel="lịch sử chấm công hôm nay"
                  onRetry={() => refetchTodayCheckins()}
                />
              </div>
            ) : (
              <DataTable
                columns={recentColumns}
                data={recentCheckins}
                isLoading={!isKioskMode && isLoadingTodayCheckins}
                keyExtractor={(item) => item.id}
                className="[scrollbar-width:thin] [scrollbar-color:#CBD5E1_transparent] [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar]:h-1.5 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-slate-300/80"
                tableClassName="w-full min-w-[500px] sm:min-w-full"
                maxHeightClassName="max-h-[420px]"
                rowHeightClass="h-[37px] min-[1680px]:h-[43px]"
                skeletonRowCount={5}
                onRowClick={isKioskMode ? undefined : (item) => setDetailRecord(item)}
                emptyState={
                  <TicketEmptyState
                    illustration="calendar"
                    size="sm"
                    title="Chưa có lượt chấm công hôm nay"
                    subtitle="Các lượt chấm công thành công sẽ hiển thị tại đây."
                  />
                }
              />
            )}
          </div>
        </div>
      </div>

      {!isKioskMode && (
        <AttendanceDetailSlidePanel
          attendanceId={detailRecord?.id ?? null}
          initialItem={detailRecord}
          isOpen={Boolean(detailRecord)}
          onClose={() => setDetailRecord(null)}
        />
      )}
    </div>
  );
}

export function FaceEnrollmentStationView({ mode = 'admin' }: FaceEnrollmentStationViewProps) {
  return (
    <Suspense
      fallback={
        <div className="w-full h-[500px] bg-white rounded-[8px] border border-[#E2E8F0] animate-pulse" />
      }
    >
      <FaceEnrollmentStationContent mode={mode} />
    </Suspense>
  );
}
