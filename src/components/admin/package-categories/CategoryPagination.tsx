'use client';

import { DataPagination } from '@/components/ui';

interface CategoryPaginationProps {
  pageIndex: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
  hasPreviousPage: boolean;
  hasNextPage: boolean;
  onPageChange: (page: number) => void;
  onPageSizeChange: (size: number) => void;
}

export function CategoryPagination(props: CategoryPaginationProps) {
  return <DataPagination {...props} />;
}
