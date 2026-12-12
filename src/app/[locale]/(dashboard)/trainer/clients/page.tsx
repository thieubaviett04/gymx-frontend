import React, { Suspense } from 'react';
import { TrainerClientsView } from '@/components/trainer';

export default function TrainerClientsPage() {
  return (
    <Suspense fallback={null}>
      <TrainerClientsView />
    </Suspense>
  );
}
