import { useCallback, useState } from 'react';
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

export type ToastNotificationCategory =
  | 'SCHEDULE'
  | 'PAYMENT'
  | 'PAYROLL'
  | 'DOCUMENT'
  | 'CONSULTATION'
  | 'SYSTEM';

export interface GymXSettingsState {
  showRealtimeToast: boolean;
  soundEnabled: boolean;
  enabledToastTypes: ToastNotificationCategory[];
  posDefaultApplyVat: boolean;
  posDefaultVatPercent: number;

  setShowRealtimeToast: (enabled: boolean) => void;
  setSoundEnabled: (enabled: boolean) => void;
  toggleToastType: (type: ToastNotificationCategory) => void;
  setPosVatDefaults: (applyVat: boolean, vatPercent: number) => void;
  resetDefaults: () => void;
}

const DEFAULT_ENABLED_TYPES: ToastNotificationCategory[] = [
  'SCHEDULE',
  'PAYMENT',
  'PAYROLL',
  'DOCUMENT',
  'CONSULTATION',
  'SYSTEM',
];

export const useSettingsStore = create<GymXSettingsState>()(
  persist(
    (set) => ({
      showRealtimeToast: true,
      soundEnabled: true,
      enabledToastTypes: DEFAULT_ENABLED_TYPES,
      posDefaultApplyVat: false,
      posDefaultVatPercent: 8,

      setShowRealtimeToast: (showRealtimeToast) => set({ showRealtimeToast }),
      setSoundEnabled: (soundEnabled) => set({ soundEnabled }),
      toggleToastType: (type) =>
        set((state) => {
          const exists = state.enabledToastTypes.includes(type);
          return {
            enabledToastTypes: exists
              ? state.enabledToastTypes.filter((t) => t !== type)
              : [...state.enabledToastTypes, type],
          };
        }),
      setPosVatDefaults: (posDefaultApplyVat, posDefaultVatPercent) =>
        set({ posDefaultApplyVat, posDefaultVatPercent }),
      resetDefaults: () =>
        set({
          showRealtimeToast: true,
          soundEnabled: true,
          enabledToastTypes: DEFAULT_ENABLED_TYPES,
          posDefaultApplyVat: false,
          posDefaultVatPercent: 8,
        }),
    }),
    {
      name: 'gymx-user-preferences',
      storage: createJSONStorage(() => localStorage),
    },
  ),
);

export function usePosVatState() {
  const defaultApplyVat = useSettingsStore((s) => s.posDefaultApplyVat);
  const defaultVatPercent = useSettingsStore((s) => s.posDefaultVatPercent);

  const [override, setOverride] = useState<{
    baseApply: boolean;
    basePercent: number;
    applyVat?: boolean;
    vatPercent?: number;
  } | null>(null);

  const isSameDefaults =
    override !== null &&
    override.baseApply === defaultApplyVat &&
    override.basePercent === defaultVatPercent;

  const applyVat =
    isSameDefaults && override.applyVat !== undefined ? override.applyVat : defaultApplyVat;

  const vatPercent =
    isSameDefaults && override.vatPercent !== undefined ? override.vatPercent : defaultVatPercent;

  const setApplyVat = useCallback(
    (value: boolean) => {
      setOverride((prev) => ({
        baseApply: defaultApplyVat,
        basePercent: defaultVatPercent,
        vatPercent:
          prev && prev.baseApply === defaultApplyVat && prev.basePercent === defaultVatPercent
            ? prev.vatPercent
            : undefined,
        applyVat: value,
      }));
    },
    [defaultApplyVat, defaultVatPercent],
  );

  const setVatPercent = useCallback(
    (value: number) => {
      setOverride((prev) => ({
        baseApply: defaultApplyVat,
        basePercent: defaultVatPercent,
        applyVat:
          prev && prev.baseApply === defaultApplyVat && prev.basePercent === defaultVatPercent
            ? prev.applyVat
            : undefined,
        vatPercent: value,
      }));
    },
    [defaultApplyVat, defaultVatPercent],
  );

  const resetVat = useCallback(() => {
    setOverride(null);
  }, []);

  return { applyVat, vatPercent, setApplyVat, setVatPercent, resetVat };
}

export function playNotificationChime(): void {
  if (typeof window === 'undefined') return;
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
    osc.frequency.exponentialRampToValueAtTime(1174.66, ctx.currentTime + 0.11);
    gain.gain.setValueAtTime(0.06, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.24);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.25);
    osc.onended = () => {
      void ctx.close().catch(() => {});
    };
  } catch {
    // Ignore autoplay restriction errors when user hasn't interacted yet
  }
}
