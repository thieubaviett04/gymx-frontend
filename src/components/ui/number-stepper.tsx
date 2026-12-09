'use client';

import * as React from 'react';
import { cn } from '@/lib/utils';

export interface NumberStepperProps {
  /** Optional explicit ref to the target input[type="number"] element */
  targetRef?: React.RefObject<HTMLInputElement | null>;
  /** Custom increment callback (when provided, overrides native DOM stepping) */
  onIncrement?: () => void;
  /** Custom decrement callback (when provided, overrides native DOM stepping) */
  onDecrement?: () => void;
  disabled?: boolean;
  className?: string;
}

function stepNumberInput(input: HTMLInputElement, direction: 1 | -1) {
  if (input.disabled || input.readOnly) return;

  const stepAttr = input.step && input.step !== 'any' ? Number(input.step) : 1;
  const step = Number.isFinite(stepAttr) && stepAttr > 0 ? stepAttr : 1;
  const hasMin = input.min !== '' && Number.isFinite(Number(input.min));
  const hasMax = input.max !== '' && Number.isFinite(Number(input.max));
  const min = hasMin ? Number(input.min) : -Infinity;
  const max = hasMax ? Number(input.max) : Infinity;

  const raw = input.value.trim();
  let next: number;
  if (raw === '') {
    if (direction > 0) {
      next = hasMin ? Math.max(min, step > min ? min : step) : step;
      if (hasMin && min > 0) next = min;
    } else {
      next = hasMin ? min : 0;
    }
  } else {
    const current = Number(raw);
    const base = Number.isFinite(current) ? current : 0;
    next = base + direction * step;
  }

  // Avoid floating point drift (e.g., 0.1 + 0.2)
  next = Math.round(next * 1_000_000) / 1_000_000;
  if (next < min) next = min;
  if (next > max) next = max;

  const nativeSetter = Object.getOwnPropertyDescriptor(
    window.HTMLInputElement.prototype,
    'value'
  )?.set;
  nativeSetter?.call(input, String(next));
  input.dispatchEvent(new Event('input', { bubbles: true }));
  input.dispatchEvent(new Event('change', { bubbles: true }));
}

/**
 * Custom number increment/decrement stepper matching Figma node 1575:992
 * styled with GymX primary #064343 accent.
 */
export function NumberStepper({
  targetRef,
  onIncrement,
  onDecrement,
  disabled = false,
  className,
}: NumberStepperProps) {
  const containerRef = React.useRef<HTMLDivElement>(null);

  const findSiblingInput = (): HTMLInputElement | null => {
    if (targetRef?.current) return targetRef.current;
    const host = containerRef.current?.parentElement;
    if (!host) return null;
    return (
      host.querySelector<HTMLInputElement>('input[type="number"]') ??
      host.querySelector<HTMLInputElement>('input')
    );
  };

  const handleStep = (direction: 1 | -1) => {
    if (disabled) return;
    if (direction > 0 && onIncrement) {
      onIncrement();
      return;
    }
    if (direction < 0 && onDecrement) {
      onDecrement();
      return;
    }
    const input = findSiblingInput();
    if (input) {
      stepNumberInput(input, direction);
    }
  };

  return (
    <div
      ref={containerRef}
      className={cn(
        'inline-flex flex-col items-center justify-center shrink-0 select-none',
        disabled && 'opacity-40 pointer-events-none',
        className
      )}
    >
      <button
        type="button"
        tabIndex={-1}
        disabled={disabled}
        onPointerDown={(e) => e.preventDefault()}
        onClick={(e) => {
          e.stopPropagation();
          handleStep(1);
        }}
        aria-label="Tăng giá trị"
        className="w-5 h-3.5 flex items-center justify-center rounded-[3px] text-[#64748B] hover:text-[#064343] hover:bg-[#064343]/10 active:scale-90 transition-all cursor-pointer"
      >
        <svg
          width="11"
          height="7"
          viewBox="0 0 12 6"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <path
            d="M8.46656 4.59155H5.87073H3.53323C3.13323 4.59155 2.93323 4.10822 3.21656 3.82489L5.3749 1.66655C5.72073 1.32072 6.28323 1.32072 6.62906 1.66655L7.44989 2.48739L8.7874 3.82489C9.06656 4.10822 8.86656 4.59155 8.46656 4.59155Z"
            fill="currentColor"
          />
        </svg>
      </button>

      <button
        type="button"
        tabIndex={-1}
        disabled={disabled}
        onPointerDown={(e) => e.preventDefault()}
        onClick={(e) => {
          e.stopPropagation();
          handleStep(-1);
        }}
        aria-label="Giảm giá trị"
        className="w-5 h-3.5 flex items-center justify-center rounded-[3px] text-[#64748B] hover:text-[#064343] hover:bg-[#064343]/10 active:scale-90 transition-all cursor-pointer"
      >
        <svg
          width="11"
          height="7"
          viewBox="0 6 12 6"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <path
            d="M8.46656 7.40845H5.87073H3.53323C3.13323 7.40845 2.93323 7.89178 3.21656 8.17511L5.3749 10.3334C5.72073 10.6793 6.28323 10.6793 6.62906 10.3334L7.44989 9.51261L8.7874 8.17511C9.06656 7.89178 8.86656 7.40845 8.46656 7.40845Z"
            fill="currentColor"
          />
        </svg>
      </button>
    </div>
  );
}

export default NumberStepper;
