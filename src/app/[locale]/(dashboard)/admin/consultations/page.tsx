import React from 'react';
import { ConsultationsView } from '@/components/admin/consultations/ConsultationsView';

export const metadata = {
  title: 'Khách tư vấn | GymX Admin',
  description: 'Quản lý danh sách khách hàng đăng ký tư vấn gói tập và PT tại GymX',
};

export default function AdminConsultationsPage() {
  return <ConsultationsView portalRole="ADMIN" />;
}
