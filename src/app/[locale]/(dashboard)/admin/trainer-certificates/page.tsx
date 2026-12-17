import React from 'react';
import { TrainerDocumentBoard } from '@/components/trainer/certificates';

export const metadata = {
  title: 'Quản lý chứng chỉ huấn luyện viên | GymX Admin',
  description: 'Quản lý và phê duyệt chứng chỉ hành nghề huấn luyện viên',
};

export default function AdminTrainerCertificatesPage() {
  return (
    <div className="w-full flex-1 flex flex-col">
      <TrainerDocumentBoard mode="admin" />
    </div>
  );
}
