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
    let host: HTMLElement | null = containerRef.current?.parentElement ?? null;
    for (let depth = 0; depth < 3 && host; depth++) {
      const found =
        host.querySelector<HTMLInputElement>('input[type="number"]') ??
        host.querySelector<HTMLInputElement>('input');
      if (found) return found;
      host = host.parentElement;
    }
    return null;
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
        'inline-flex flex-col items-center justify-center -space-y-[1.5px] shrink-0 select-none',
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
        className="w-5 h-[11px] flex items-center justify-center rounded-[4px] text-[#64748B] hover:text-[#064343] hover:bg-[#064343]/10 active:scale-90 transition-all cursor-pointer"
      >
        <svg
          width="10"
          height="6"
          viewBox="0 0 10 6"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <path
            d="M2 4.5L4.45 2.05C4.75 1.75 5.25 1.75 5.55 2.05L8 4.5"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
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
        className="w-5 h-[11px] flex items-center justify-center rounded-[4px] text-[#64748B] hover:text-[#064343] hover:bg-[#064343]/10 active:scale-90 transition-all cursor-pointer"
      >
        <svg
          width="10"
          height="6"
          viewBox="0 0 10 6"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <path
            d="M2 1.5L4.45 3.95C4.75 4.25 5.25 4.25 5.55 3.95L8 1.5"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>
    </div>
  );
}

export default NumberStepper;
