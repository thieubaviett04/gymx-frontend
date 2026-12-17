'use client';

import React from 'react';
import {
  EmptyState,
  type EmptyIllustration,
} from '@/components/shared';

interface EmployeeTabEmptyStateProps {
  message: string;
  subtitle?: string;
  illustration?: EmptyIllustration;
}

export function EmployeeTabEmptyState({
  message,
  subtitle,
  illustration = 'clipboard',
}: EmployeeTabEmptyStateProps) {
  return (
    <EmptyState
      illustration={illustration}
      title={message}
      description={subtitle}
      size="sm"
    />
  );
}
