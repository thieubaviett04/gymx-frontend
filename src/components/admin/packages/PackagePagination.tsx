'use client';

import { DataPagination } from '@/components/ui';

interface PackagePaginationProps {
  pageIndex: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
  hasPreviousPage: boolean;
  hasNextPage: boolean;
  onPageChange: (page: number) => void;
  onPageSizeChange: (size: number) => void;
}

export function PackagePagination(props: PackagePaginationProps) {
  return <DataPagination {...props} />;
}
