import type { Metadata } from 'next';
import { LandingLayout, LandingContent } from '@/components/layout/landing';

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://gymx.live';

export const metadata: Metadata = {
  title: 'GymX — Trung Tâm Thể Hình & Huấn Luyện Cá Nhân Minh Bạch',
  description:
    'Khám phá bảng gói tập hội viên, chứng chỉ huấn luyện viên xác minh công khai, vé tập lẻ trải nghiệm và đăng ký tư vấn lộ trình trực tiếp tại quầy GymX.',
  keywords: [
    'phòng tập gym',
    'GymX',
    'gói tập gym',
    'huấn luyện viên cá nhân PT',
    'tập gym cho người mới',
    'đăng ký tư vấn gym',
  ],
  openGraph: {
    title: 'GymX — Trung Tâm Thể Hình & Huấn Luyện Cá Nhân',
    description:
      'Xem trước gói tập, chứng chỉ HLV xác minh và để lại thông tin để lễ tân GymX tư vấn lộ trình phù hợp trực tiếp tại quầy.',
    url: SITE_URL,
    siteName: 'GymX',
    locale: 'vi_VN',
    type: 'website',
  },
  robots: {
    index: true,
    follow: true,
  },
};

const gymJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'ExerciseGym',
  name: 'GymX Training Club',
  description:
    'Trung tâm thể hình và huấn luyện cá nhân minh bạch gói tập, chứng chỉ HLV xác minh và tư vấn trực tiếp tại quầy.',
  url: SITE_URL,
  telephone: '+84-334-841-260',
  email: 'tbviet2004@gmail.com',
  address: {
    '@type': 'PostalAddress',
    streetAddress: '47 Nguyễn Đức Cảnh, Tương Mai',
    addressLocality: 'Hà Nội',
    addressCountry: 'VN',
  },
  openingHoursSpecification: [
    {
      '@type': 'OpeningHoursSpecification',
      dayOfWeek: [
        'Monday',
        'Tuesday',
        'Wednesday',
        'Thursday',
        'Friday',
        'Saturday',
        'Sunday',
      ],
      opens: '05:30',
      closes: '22:30',
    },
  ],
};

export default function HomePage() {
  return (
    <LandingLayout>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(gymJsonLd) }}
      />
      <LandingContent />
    </LandingLayout>
  );
}
