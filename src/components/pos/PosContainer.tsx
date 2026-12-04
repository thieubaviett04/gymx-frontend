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
  const [toast, setToast] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const handleNotify = (type: 'success' | 'error', text: string) => {
    setToast({ type, text });
    setTimeout(() => {
      setToast((prev) => (prev?.text === text ? null : prev));
    }, 4500);
  };

  return (
    <div className="space-y-5">
      {toast && (
        <div
          className={`px-4 py-3 rounded-[8px] border text-[13.5px] font-medium flex items-center justify-between gap-3 ${
            toast.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-red-50 border-red-200 text-red-700'
          }`}
        >
          <span>{toast.text}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            className="text-xs opacity-70 hover:opacity-100 cursor-pointer"
          >
            Đóng
          </button>
        </div>
      )}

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
          onNotify={handleNotify}
          onSaleCompleted={() => {
            queryClient.invalidateQueries({ queryKey: ['admin-pos-tickets'] });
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
        onNotify={handleNotify}
        onUpdated={() => {
          queryClient.invalidateQueries({ queryKey: ['admin-pos-tickets'] });
        }}
      />
    </div>
  );
}

export default PosContainer;
