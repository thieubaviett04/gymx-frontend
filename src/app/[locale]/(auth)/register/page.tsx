'use client';

import { useEffect } from 'react';
import { useRouter } from '@/i18n/routing';
import { AuthRedirectLoader } from '@/components/auth/AuthRedirectLoader';

export default function RegisterPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace('/login');
  }, [router]);

  return <AuthRedirectLoader mode="checking" />;
}
