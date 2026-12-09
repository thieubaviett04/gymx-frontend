'use client';

import { DataPagination } from '@/components/ui';

interface RulePaginationProps {
  pageIndex: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
  hasPreviousPage: boolean;
  hasNextPage: boolean;
  onPageChange: (page: number) => void;
  onPageSizeChange: (size: number) => void;
}

export function RulePagination(props: RulePaginationProps) {
  return <DataPagination {...props} />;
}
