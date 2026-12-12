import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { LandingLayout } from '@/components/layout/landing';
import ContactPageContent from '@/components/layout/landing/ContactPageContent';

export const metadata: Metadata = {
  title: 'Đăng Ký Tư Vấn Gói Tập & HLV | GymX',
  description:
    'Để lại thông tin cá nhân, mục tiêu tập luyện, gói tập hoặc HLV bạn quan tâm để đội ngũ lễ tân GymX chủ động liên hệ và sắp xếp lịch tư vấn tại quầy.',
  openGraph: {
    title: 'Đăng Ký Tư Vấn Gói Tập & HLV | GymX',
    description:
      'Gửi yêu cầu tư vấn miễn phí để lễ tân GymX hỗ trợ chọn gói tập và ghép huấn luyện viên phù hợp thể trạng.',
    type: 'website',
    locale: 'vi_VN',
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function ContactPage() {
  return (
    <LandingLayout hideFooter>
      <Suspense
        fallback={
          <div className="bg-[#090B0A] py-16 px-6 min-h-[calc(100vh-64px)] flex items-center justify-center text-sm text-[#CBD5E1]">
            Đang tải biểu mẫu tư vấn...
          </div>
        }
      >
        <ContactPageContent />
      </Suspense>
    </LandingLayout>
  );
}
