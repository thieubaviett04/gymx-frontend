'use client';

import { DataPagination } from '@/components/ui';

interface FinancePaginationProps {
  pageIndex: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
  hasPreviousPage: boolean;
  hasNextPage: boolean;
  onPageChange: (page: number) => void;
  onPageSizeChange: (size: number) => void;
  itemUnit?: string;
}

export function FinancePagination({ itemUnit = 'bản ghi', ...rest }: FinancePaginationProps) {
  return <DataPagination {...rest} totalLabel={itemUnit} />;
}
