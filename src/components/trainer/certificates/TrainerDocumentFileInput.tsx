'use client';

import React, { useRef, useState } from 'react';
import { Loader2, X } from 'lucide-react';
import { LinkChainIcon } from '@/components/ui';
import { cn } from '@/lib/utils';
import { trainerService } from '@/lib/api';

interface TrainerDocumentFileInputProps {
  value: string;
  error?: string;
  onChange: (value: string) => void;
  onClearError: () => void;
  onFocusField: () => void;
}

export function TrainerDocumentFileInput({
  value,
  error,
  onChange,
  onClearError,
  onFocusField,
}: TrainerDocumentFileInputProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');

  React.useEffect(() => {
    if (!value && fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }, [value]);

  const handleFileSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const allowedExtensions = ['.jpg', '.jpeg', '.png', '.webp', '.pdf'];
    const fileName = file.name.toLowerCase();
    if (!allowedExtensions.some((ext) => fileName.endsWith(ext))) {
      setUploadError('Chỉ chấp nhận các tệp định dạng JPG, PNG, WEBP hoặc PDF.');
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      setUploadError('Dung lượng tệp không được vượt quá 10MB.');
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    try {
      setIsUploading(true);
      setUploadError('');
      onFocusField();
      onClearError();
      const res = await trainerService.uploadDocument(file);
      if (res?.data?.fileUrl) {
        onChange(res.data.fileUrl);
      }
    } catch (err: unknown) {
      const apiErr = err as {
        response?: { data?: { error?: { description?: string; message?: string } } };
        message?: string;
      };
      setUploadError(
        apiErr?.response?.data?.error?.description ||
          apiErr?.response?.data?.error?.message ||
          apiErr?.message ||
          'Tải lên tệp chứng chỉ thất bại.'
      );
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  return (
    <div className="flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0" onClick={onFocusField}>
      <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939] flex items-center gap-1">
        Tệp chứng chỉ <span className="text-[#EE0033]">*</span>
      </label>
      <div
        className={cn(
          'h-[38px] min-[1680px]:h-[42px] px-3 min-[1680px]:px-3.5 rounded-[8px] flex items-center justify-between gap-2 transition-colors border',
          error || uploadError
            ? 'border-[#EE464C] bg-[#FFF5F5] focus-within:border-[#EE464C]'
            : 'border-slate-200 bg-slate-50 focus-within:bg-white focus-within:border-[#064343] focus-within:ring-1 focus-within:ring-[#064343]'
        )}
      >
        <input
          type="text"
          maxLength={500}
          value={value}
          onFocus={onFocusField}
          disabled={isUploading}
          onChange={(event) => {
            setUploadError('');
            onFocusField();
            onClearError();
            onChange(event.target.value);
          }}
          placeholder={isUploading ? 'Đang tải tệp lên...' : 'Chọn tệp hoặc nhập liên kết'}
          className="w-full bg-transparent text-[13px] min-[1680px]:text-[14px] text-[#202939] placeholder:text-slate-400 outline-none font-normal truncate disabled:opacity-60"
        />

        <input
          ref={fileInputRef}
          type="file"
          accept=".jpg,.jpeg,.png,.webp,.pdf"
          onChange={handleFileSelect}
          className="hidden"
        />

        {value && !isUploading && (
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              onChange('');
              setUploadError('');
              if (fileInputRef.current) fileInputRef.current.value = '';
            }}
            className="w-5 h-5 rounded-[6px] inline-flex items-center justify-center text-[#94A3B8] hover:bg-[#FEE2E2]/80 hover:text-[#EE0033] transition-colors cursor-pointer shrink-0"
            title="Xóa tệp đính kèm"
          >
            <X className="w-3.5 h-3.5 stroke-[2.2]" />
          </button>
        )}

        <button
          type="button"
          disabled={isUploading}
          onClick={() => fileInputRef.current?.click()}
          className="p-1 text-[#064343] hover:bg-slate-200/60 rounded transition-colors cursor-pointer shrink-0 disabled:opacity-50"
          title={isUploading ? 'Đang tải lên...' : 'Tải tệp lên'}
        >
          {isUploading ? (
            <Loader2 className="w-4 h-4 animate-spin text-[#064343]" />
          ) : (
            <LinkChainIcon className="w-4 h-4 text-[#064343]" color="#064343" />
          )}
        </button>
      </div>
      {(error || uploadError) && (
        <p className="text-[11.5px] min-[1680px]:text-[12px] text-[#EE464C] font-normal leading-none mt-1.5">
          {error || uploadError}
        </p>
      )}
    </div>
  );
}
