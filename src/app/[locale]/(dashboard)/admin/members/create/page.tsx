import React, { Suspense } from 'react';
import { CreateMemberForm } from '@/components/admin/members';

export const metadata = {
  title: 'Thêm mới hội viên | GymX Admin',
  description: 'Thêm mới hồ sơ hội viên hệ thống GymX',
};

export default function CreateMemberPage() {
  return (
    <div className="w-full flex-1 flex flex-col">
      <Suspense fallback={null}>
        <CreateMemberForm />
      </Suspense>
    </div>
  );
}
