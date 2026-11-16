import React from 'react';
import { MemberDetailPage } from '@/components/admin/members';

export const metadata = {
  title: 'Chi tiết hội viên | GymX Admin',
  description: 'Xem thông tin chi tiết hồ sơ hội viên hệ thống GymX',
};

export default function MemberDetailRoute() {
  return (
    <div className="w-full flex-1 flex flex-col">
      <MemberDetailPage />
    </div>
  );
}
