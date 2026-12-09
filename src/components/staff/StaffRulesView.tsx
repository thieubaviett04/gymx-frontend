'use client';

import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ConnectionErrorState } from '@/components/shared';
import {
  RuleDetailDialog,
  RulePagination,
  RulePrintPreviewDialog,
  RuleTable,
  RuleToolbar,
} from '@/components/admin/penalty-rules';
import { staffSelfService } from '@/lib/api';
import { useDebounce } from '@/lib/hooks';
import type { PenaltyRuleDetail, PenaltyRuleSummary } from '@/types/penaltyRule';

export function StaffRulesView() {
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);
  const [targetAudience, setTargetAudience] = useState('ALL');
  const [severity, setSeverity] = useState('ALL');
  const [pageIndex, setPageIndex] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [activeRule, setActiveRule] = useState<PenaltyRuleDetail | PenaltyRuleSummary | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [isPrintPreviewOpen, setIsPrintPreviewOpen] = useState(false);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: [
      'staff-active-penalty-rules',
      { debouncedSearch, targetAudience, severity, pageIndex, pageSize },
    ],
    queryFn: async () => {
      const res = await staffSelfService.getActivePenaltyRules({
        search: debouncedSearch.trim() || undefined,
        targetAudience: targetAudience !== 'ALL' ? targetAudience : undefined,
        severity: severity !== 'ALL' ? severity : undefined,
        pageIndex,
        pageSize,
      });
      return res.data;
    },
  });

  const handleOpenView = async (rule: PenaltyRuleSummary) => {
    setActiveRule(rule);
    setIsDetailOpen(true);
    try {
      const res = await staffSelfService.getPenaltyRuleById(rule.id);
      if (res.data) {
        setActiveRule(res.data);
      }
    } catch {
      // fallback to summary data already set
    }
  };

  const hasFilter = Boolean(search.trim() || targetAudience !== 'ALL' || severity !== 'ALL');

  const handleClearFilter = () => {
    setSearch('');
    setTargetAudience('ALL');
    setSeverity('ALL');
    setPageIndex(1);
  };

  return (
    <div className="w-full flex-1 flex flex-col space-y-4 min-[1680px]:space-y-6">
      <RuleToolbar
        searchValue={search}
        onSearchChange={(val) => {
          setSearch(val);
          setPageIndex(1);
        }}
        selectedAudience={targetAudience}
        onAudienceChange={(aud) => {
          setTargetAudience(aud);
          setPageIndex(1);
        }}
        selectedSeverity={severity}
        onSeverityChange={(sev) => {
          setSeverity(sev);
          setPageIndex(1);
        }}
        selectedStatus="ACTIVE"
        onStatusChange={() => {}}
        hideStatusFilter
        onPrintPreview={() => setIsPrintPreviewOpen(true)}
      />

      <div className="bg-white rounded-[8px] p-3.5 sm:px-5 sm:py-4 min-[1680px]:p-[16px_24px] shadow-xs flex-1 flex flex-col justify-between">
        {isError ? (
          <ConnectionErrorState onRetry={() => refetch()} />
        ) : (
          <>
            <div className="flex-1 flex flex-col">
              <RuleTable
                items={data?.items ?? []}
                isLoading={isLoading}
                pageIndex={pageIndex}
                pageSize={pageSize}
                onView={handleOpenView}
                onClearFilter={hasFilter ? handleClearFilter : undefined}
              />
            </div>

            {data && data.totalCount > 0 && (
              <RulePagination
                pageIndex={data.pageIndex}
                pageSize={data.pageSize}
                totalCount={data.totalCount}
                totalPages={data.totalPages}
                hasPreviousPage={data.hasPreviousPage}
                hasNextPage={data.hasNextPage}
                onPageChange={(page) => setPageIndex(page)}
                onPageSizeChange={(size) => {
                  setPageSize(size);
                  setPageIndex(1);
                }}
              />
            )}
          </>
        )}
      </div>

      {/* Kế thừa chuẩn slide-over RuleDetailDialog (RuleDetailInfo) từ Admin ở chế độ chỉ đọc */}
      <RuleDetailDialog
        isOpen={isDetailOpen}
        rule={activeRule}
        readOnly
        onClose={() => {
          setIsDetailOpen(false);
          setActiveRule(null);
        }}
      />

      <RulePrintPreviewDialog
        isOpen={isPrintPreviewOpen}
        onClose={() => setIsPrintPreviewOpen(false)}
        rules={data?.items ?? []}
      />
    </div>
  );
}

export default StaffRulesView;
