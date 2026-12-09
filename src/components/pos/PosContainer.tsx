'use client';

import React, { useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { PopBagShoppingIcon, PopClipboardTextIcon } from '@/components/ui/icons';
import {
  extractPagedTotal,
  MemberPackageTopTabs,
} from '@/components/admin/member-packages/MemberPackageTopTabs';
import { adminPosService } from '@/lib/api';
import type { DayTicket } from '@/types/pos';
import { DayTicketSaleForm } from './DayTicketSaleForm';
import { DayTicketsTable } from './DayTicketsTable';
import { DayTicketDetailSlidePanel } from './DayTicketDetailSlidePanel';

type PosTab = 'sale' | 'list';

export function PosContainer() {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<PosTab>('sale');
  const [selectedTicket, setSelectedTicket] = useState<DayTicket | null>(null);

  const todayVnDate = useMemo(
    () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' }),
    []
  );

  const { data: posStats } = useQuery({
    queryKey: ['admin-pos-tickets', 'top-stats', todayVnDate],
    queryFn: async () => {
      const [todayRes, activeRes, pendingRes] = await Promise.all([
        adminPosService.getTickets({ date: todayVnDate, page: 1, pageSize: 1 }),
        adminPosService.getTickets({ status: 'ACTIVE', page: 1, pageSize: 1 }),
        adminPosService.getTickets({ status: 'PENDING_PAYMENT', page: 1, pageSize: 1 }),
      ]);
      return {
        today: extractPagedTotal(todayRes),
        active: extractPagedTotal(activeRes),
        pending: extractPagedTotal(pendingRes),
      };
    },
  });

  return (
    <div className="w-full flex-1 flex flex-col space-y-3.5 min-[1680px]:space-y-5">
      <MemberPackageTopTabs
        tabs={[
          { key: 'sale', title: 'Bán vé mới', icon: PopBagShoppingIcon },
          { key: 'list', title: 'Danh sách vé đã bán', icon: PopClipboardTextIcon },
        ]}
        activeTab={activeTab}
        onTabChange={(tab: PosTab) => setActiveTab(tab)}
        stats={[
          { label: 'Vé hôm nay', value: posStats?.today ?? '—', tone: 'primary' },
          { label: 'Đang hiệu lực', value: posStats?.active ?? '—', tone: 'success' },
          { label: 'Chờ thanh toán', value: posStats?.pending ?? '—', tone: 'warning' },
        ]}
      />

      {activeTab === 'sale' ? (
        <DayTicketSaleForm
          onSaleCompleted={() => {
            queryClient.invalidateQueries({ queryKey: ['admin-pos-tickets'] });
            setActiveTab('list');
          }}
        />
      ) : (
        <DayTicketsTable
          onSelectTicket={(ticket) => setSelectedTicket(ticket)}
        />
      )}

      <DayTicketDetailSlidePanel
        ticket={selectedTicket}
        open={Boolean(selectedTicket)}
        onClose={() => setSelectedTicket(null)}
        onUpdated={() => {
          queryClient.invalidateQueries({ queryKey: ['admin-pos-tickets'] });
        }}
      />
    </div>
  );
}

export default PosContainer;
