'use client';

import { DataPagination } from '@/components/ui';

interface EmployeePaginationProps {
  pageIndex: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
  hasPreviousPage: boolean;
  hasNextPage: boolean;
  onPageChange: (page: number) => void;
  onPageSizeChange: (size: number) => void;
}

export function EmployeePagination(props: EmployeePaginationProps) {
  return <DataPagination {...props} />;
}
