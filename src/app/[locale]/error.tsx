'use client';

import React, { useEffect } from 'react';
import { Link } from '@/i18n/routing';
import { ConnectionErrorState } from '@/components/shared';

export default function LocaleErrorPage({
  error,
  reset,
  unstable_retry,
}: {
  error: Error & { digest?: string };
  reset?: () => void;
  unstable_retry?: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  const handleRetry = () => {
    if (unstable_retry) {
      unstable_retry();
      return;
    }
    if (reset) {
      reset();
      return;
    }
    window.location.reload();
  };

  return (
    <div className="min-h-screen w-full bg-[#F8FAFC] flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-[540px] bg-white border border-[#E2E8F0] rounded-[12px]">
        <ConnectionErrorState
          variant="server"
          size="md"
          title="Hệ thống đang gặp sự cố"
          message="Đã có lỗi không mong muốn xảy ra trong quá trình xử lý. Vui lòng thử tải lại hoặc quay về trang chủ."
          retryLabel="Thử lại"
          onRetry={handleRetry}
          action={
            <Link
              href="/"
              className="h-[36px] min-[1680px]:h-[40px] px-4 min-[1680px]:px-5 bg-white hover:bg-[#F8FAFC] border border-[#E2E8F0] text-[#202939] text-[13px] min-[1680px]:text-[14px] font-normal rounded-[8px] transition-colors inline-flex items-center justify-center"
            >
              Về trang chủ
            </Link>
          }
        />
      </div>
    </div>
  );
}
