import React from 'react';
import { TrainerDocumentBoard } from '@/components/trainer/certificates';

export const metadata = {
  title: 'Chứng chỉ huấn luyện viên | GymX',
  description: 'Quản lý chứng chỉ hành nghề và trạng thái phê duyệt',
};

export default function TrainerCertificatesPage() {
  return (
    <div className="w-full flex-1 flex flex-col">
      <TrainerDocumentBoard mode="trainer" />
    </div>
  );
}
