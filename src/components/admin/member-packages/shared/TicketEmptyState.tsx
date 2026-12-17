'use client';

import React from 'react';
import {
  EmptyState,
  type EmptyIllustration,
} from '@/components/shared';

export interface TicketEmptyStateProps {
  title: string;
  subtitle?: string;
  illustration?: EmptyIllustration;
  size?: 'sm' | 'md' | 'lg';
  action?: React.ReactNode;
  className?: string;
}

export function TicketEmptyState({
  title,
  subtitle,
  illustration = 'default',
  size = 'md',
  action,
  className,
}: TicketEmptyStateProps) {
  return (
    <EmptyState
      illustration={illustration}
      title={title}
      description={subtitle}
      size={size}
      action={action}
      className={className}
    />
  );
}

export default TicketEmptyState;
