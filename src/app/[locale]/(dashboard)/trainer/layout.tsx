import { AuthGuard } from '@/components/shared';
import { TrainerDashboardLayout } from '@/components/layout';

export default function TrainerLayout({ children }: { children: React.ReactNode }) {
  return (
    <AuthGuard allowedRoles={['TRAINER']}>
      <TrainerDashboardLayout>{children}</TrainerDashboardLayout>
    </AuthGuard>
  );
}
