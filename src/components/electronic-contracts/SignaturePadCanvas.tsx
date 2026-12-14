'use client';

import React, { useEffect, useRef, useState, useCallback } from 'react';
import { cn } from '@/lib/utils';

interface SignaturePadCanvasProps {
  onChange: (pngDataUrl: string | null) => void;
  disabled?: boolean;
  className?: string;
}

export function SignaturePadCanvas({
  onChange,
  disabled = false,
  className,
}: SignaturePadCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const isDrawingRef = useRef(false);
  const hasStrokeRef = useRef(false);
  const [hasSignature, setHasSignature] = useState(false);

  const setupCanvasContext = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;

    const deviceRatio = Math.max(window.devicePixelRatio || 1, 1);
    canvas.width = Math.round(rect.width * deviceRatio);
    canvas.height = Math.round(rect.height * deviceRatio);

    const context = canvas.getContext('2d');
    if (!context) return;
    context.scale(deviceRatio, deviceRatio);
    context.lineCap = 'round';
    context.lineJoin = 'round';
    context.lineWidth = 2;
    context.strokeStyle = '#0B2545';
  }, []);

  useEffect(() => {
    setupCanvasContext();
  }, [setupCanvasContext]);

  const getPointerPoint = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: event.clientX - rect.left,
      y: event.clientY - rect.top,
    };
  };

  const handlePointerDown = (event: React.PointerEvent<HTMLCanvasElement>) => {
    if (disabled) return;
    const canvas = canvasRef.current;
    const context = canvas?.getContext('2d');
    if (!canvas || !context) return;

    event.currentTarget.setPointerCapture(event.pointerId);
    const point = getPointerPoint(event);
    context.beginPath();
    context.moveTo(point.x, point.y);
    context.lineTo(point.x + 0.1, point.y + 0.1);
    context.stroke();

    isDrawingRef.current = true;
    hasStrokeRef.current = true;
    setHasSignature(true);
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current || disabled) return;
    const canvas = canvasRef.current;
    const context = canvas?.getContext('2d');
    if (!canvas || !context) return;

    const point = getPointerPoint(event);
    context.lineTo(point.x, point.y);
    context.stroke();
  };

  const finishStroke = () => {
    if (!isDrawingRef.current) return;
    isDrawingRef.current = false;
    const canvas = canvasRef.current;
    if (canvas && hasStrokeRef.current) {
      onChange(canvas.toDataURL('image/png'));
    }
  };

  const handleClear = () => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext('2d');
    if (canvas && context) {
      context.clearRect(0, 0, canvas.width, canvas.height);
    }
    hasStrokeRef.current = false;
    isDrawingRef.current = false;
    setHasSignature(false);
    onChange(null);
  };

  return (
    <div className={cn('relative w-full', className)}>
      <div className="relative rounded-lg border border-dashed border-[#CBD5E1] bg-white hover:bg-[#FCFCFA] transition-colors">
        <canvas
          ref={canvasRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={finishStroke}
          onPointerCancel={finishStroke}
          className={cn(
            'w-full h-[116px] block touch-none select-none',
            disabled ? 'cursor-not-allowed opacity-60' : 'cursor-crosshair'
          )}
        />
        {!hasSignature && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center text-[#9CA3AF] px-2 text-center">
            <span className="text-[13px] italic">Ký tên trực tiếp tại đây</span>
          </div>
        )}
        {hasSignature && !disabled && (
          <button
            type="button"
            onClick={handleClear}
            className="absolute top-1 right-1 text-[11px] underline text-[#6B7280] hover:text-black cursor-pointer font-sans"
          >
            Ký lại
          </button>
        )}
      </div>
    </div>
  );
}
