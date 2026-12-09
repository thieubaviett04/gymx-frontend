'use client';

import { DataPagination } from '@/components/ui';

interface KpiPaginationProps {
  pageIndex: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
  hasPreviousPage: boolean;
  hasNextPage: boolean;
  onPageChange: (page: number) => void;
  onPageSizeChange: (size: number) => void;
  unitLabel?: string;
}

export function KpiPagination({ unitLabel = 'bản ghi', ...rest }: KpiPaginationProps) {
  return <DataPagination {...rest} totalLabel={unitLabel} />;
}
