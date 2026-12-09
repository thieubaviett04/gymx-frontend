'use client';

import { DataPagination } from '@/components/ui';

interface FormulaPaginationProps {
  pageIndex: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
  hasPreviousPage: boolean;
  hasNextPage: boolean;
  onPageChange: (page: number) => void;
  onPageSizeChange: (size: number) => void;
}

export function FormulaPagination(props: FormulaPaginationProps) {
  return <DataPagination {...props} />;
}
