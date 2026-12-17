import React from 'react';
import { Link } from '@/i18n/routing';
import { ConnectionErrorState } from '@/components/shared';

export default function LocaleNotFoundPage() {
  return (
    <div className="min-h-screen w-full bg-[#F8FAFC] flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-[540px] bg-white border border-[#E2E8F0] rounded-[12px]">
        <ConnectionErrorState
          variant="not-found"
          size="md"
          title="Không tìm thấy trang"
          message="Đường dẫn bạn truy cập không tồn tại hoặc đã bị thay đổi. Vui lòng quay về trang chủ để tiếp tục."
          action={
            <Link
              href="/"
              className="h-[36px] min-[1680px]:h-[40px] px-4 min-[1680px]:px-5 bg-[#064343] hover:bg-[#053737] text-white text-[13px] min-[1680px]:text-[14px] font-normal rounded-[8px] transition-colors inline-flex items-center justify-center"
            >
              Về trang chủ
            </Link>
          }
        />
      </div>
    </div>
  );
}
