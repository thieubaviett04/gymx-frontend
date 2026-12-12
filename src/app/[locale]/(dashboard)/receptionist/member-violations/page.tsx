'use client';

import React from 'react';
import { MemberViolationBoard } from '@/components/admin/member-violations/MemberViolationBoard';

export default function ReceptionistMemberViolationsPage() {
  return <MemberViolationBoard canCreate canReview={false} />;
}
