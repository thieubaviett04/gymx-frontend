import React from 'react';
import { ContractVerificationView } from '@/components/electronic-contracts/ContractVerificationView';

interface VerifyContractPageProps {
  searchParams: Promise<{ code?: string }>;
}

export default async function VerifyContractPage({ searchParams }: VerifyContractPageProps) {
  const { code } = await searchParams;
  return <ContractVerificationView initialContractCode={code || ''} />;
}
