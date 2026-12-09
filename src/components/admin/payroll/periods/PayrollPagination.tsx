'use client';

import { DataPagination } from '@/components/ui';

interface PayrollPaginationProps {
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

export function PayrollPagination({ itemUnit = 'bản ghi', ...rest }: PayrollPaginationProps) {
  return <DataPagination {...rest} totalLabel={itemUnit} />;
}
