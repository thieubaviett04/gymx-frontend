'use client';

import { DataPagination } from '@/components/ui';

interface RewardPaginationProps {
  pageIndex: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
  hasPreviousPage: boolean;
  hasNextPage: boolean;
  onPageChange: (page: number) => void;
  onPageSizeChange: (size: number) => void;
}

export function RewardPagination(props: RewardPaginationProps) {
  return <DataPagination {...props} />;
}
