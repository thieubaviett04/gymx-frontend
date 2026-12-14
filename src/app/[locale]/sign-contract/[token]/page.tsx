import React from 'react';
import { PublicContractSigningView } from '@/components/electronic-contracts/PublicContractSigningView';

interface SignContractPageProps {
  params: Promise<{ token: string }>;
}

export default async function SignContractPage({ params }: SignContractPageProps) {
  const { token } = await params;
  return <PublicContractSigningView token={token} />;
}
