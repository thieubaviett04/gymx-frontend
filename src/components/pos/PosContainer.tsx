'use client';

import React, { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { List, Ticket } from 'lucide-react';
import { MemberPackageTopTabs } from '@/components/admin/member-packages/MemberPackageTopTabs';
import type { DayTicket } from '@/types/pos';
import { DayTicketSaleForm } from './DayTicketSaleForm';
import { DayTicketsTable } from './DayTicketsTable';
import { DayTicketDetailSlidePanel } from './DayTicketDetailSlidePanel';

type PosTab = 'sale' | 'list';

export function PosContainer() {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<PosTab>('sale');
  const [selectedTicket, setSelectedTicket] = useState<DayTicket | null>(null);

  return (
    <div className="space-y-5">
      <MemberPackageTopTabs
        tabs={[
          { key: 'sale', title: 'Bán vé lẻ', icon: Ticket },
          { key: 'list', title: 'Danh sách vé đã bán', icon: List },
        ]}
        activeTab={activeTab}
        onTabChange={(tab: PosTab) => setActiveTab(tab)}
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
