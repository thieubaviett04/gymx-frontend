import React from 'react';
import { RegisterMemberPackagePage } from '@/components/admin/members';

export const metadata = {
  title: 'Đăng ký gói tập | GymX Admin',
  description: 'Đăng ký gói tập và thanh toán POS cho hội viên hệ thống GymX',
};

export default function RegisterMemberPackageRoute() {
  return (
    <div className="w-full flex-1 flex flex-col">
      <RegisterMemberPackagePage />
    </div>
  );
}
