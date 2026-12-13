import React from 'react';
import { ConsultationsView } from '@/components/admin/consultations/ConsultationsView';

export const metadata = {
  title: 'Lịch hẹn tư vấn | GymX Lễ tân',
  description: 'Tiếp nhận và xác nhận lịch hẹn tư vấn tại quầy GymX',
};

export default function ReceptionistConsultationsPage() {
  return <ConsultationsView portalRole="RECEPTIONIST" />;
}
