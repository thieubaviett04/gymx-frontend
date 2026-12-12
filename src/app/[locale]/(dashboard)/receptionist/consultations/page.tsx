import React from 'react';
import { ConsultationsView } from '@/components/admin/consultations/ConsultationsView';

export const metadata = {
  title: 'Khách tư vấn | GymX Lễ tân',
  description: 'Tiếp nhận và chăm sóc khách hàng đăng ký tư vấn tại GymX',
};

export default function ReceptionistConsultationsPage() {
  return <ConsultationsView portalRole="RECEPTIONIST" />;
}
