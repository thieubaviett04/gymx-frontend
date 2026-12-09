'use client';

import { DataPagination } from '@/components/ui';

interface MemberPaginationProps {
  pageIndex: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
  hasPreviousPage: boolean;
  hasNextPage: boolean;
  onPageChange: (page: number) => void;
  onPageSizeChange: (size: number) => void;
}

export function MemberPagination(props: MemberPaginationProps) {
  return <DataPagination {...props} />;
}
