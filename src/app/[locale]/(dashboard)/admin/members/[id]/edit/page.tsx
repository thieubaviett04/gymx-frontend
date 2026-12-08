import React from 'react';
import { MemberDetailPage } from '@/components/admin/members';

export const metadata = {
  title: 'Chỉnh sửa hội viên | GymX Admin',
  description: 'Cập nhật thông tin hồ sơ hội viên hệ thống GymX',
};

export default function EditMemberRoute() {
  return (
    <div className="w-full flex-1 flex flex-col">
      <MemberDetailPage initialEditing />
    </div>
  );
}
