'use client';

import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { usePathname, useRouter } from '@/i18n/routing';
import {
  Bell,
  CheckCheck,
  CreditCard,
  FileText,
  Loader2,
  UserPlus,
  Wallet,
  X,
} from 'lucide-react';
import notificationService from '@/lib/api/modules/notificationService';
import {
  Button,
  FigmaCalendarIcon,
  Tabs,
  TrashBinIcon,
  type TabItem,
} from '@/components/ui';
import { ViolationPagination } from '@/components/admin/violations/ViolationPagination';
import type { NotificationItem, NotificationType } from '@/types/notification';
import { cn } from '@/lib/utils';
import { formatFullNotificationTime } from './notificationMeta';

interface NotificationSlidePanelProps {
  open: boolean;
  onClose: () => void;
  unreadCount: number;
}

export function NotificationTypeIcon({
  type,
  className = 'w-4 h-4',
}: {
  type?: NotificationType;
  className?: string;
}) {
  switch ((type || '').toUpperCase()) {
    case 'CONSULTATION':
      return <UserPlus className={className} />;
    case 'SCHEDULE':
      return <FigmaCalendarIcon className={className} />;
    case 'PAYMENT':
      return <CreditCard className={className} />;
    case 'PAYROLL':
      return <Wallet className={className} />;
    case 'DOCUMENT':
      return <FileText className={className} />;
    case 'SYSTEM':
    default:
      return <Bell className={className} />;
  }
}

export function NotificationSlidePanel({
  open,
  onClose,
  unreadCount,
}: NotificationSlidePanelProps) {
  const queryClient = useQueryClient();
  const router = useRouter();
  const pathname = usePathname() || '';
  const [readFilter, setReadFilter] = useState<'ALL' | 'UNREAD'>('ALL');
  const [pageIndex, setPageIndex] = useState(1);
  const pageSize = 10;

  useEffect(() => {
    if (!open) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [open, onClose]);

  const isReadParam = readFilter === 'UNREAD' ? false : undefined;

  const { data, isLoading, isFetching } = useQuery({
    queryKey: ['notifications', 'panel', { readFilter, pageIndex, pageSize }],
    queryFn: () =>
      notificationService.getNotifications({
        isRead: isReadParam,
        pageIndex,
        pageSize,
      }),
    enabled: open,
  });

  const invalidateNotificationQueries = () => {
    void queryClient.invalidateQueries({ queryKey: ['notifications'] });
    void queryClient.invalidateQueries({ queryKey: ['notifications-unread-count'] });
  };

  const markAsReadMutation = useMutation({
    mutationFn: (id: string) => notificationService.markAsRead(id),
    onSuccess: invalidateNotificationQueries,
  });

  const markAllReadMutation = useMutation({
    mutationFn: () => notificationService.markAllAsRead(),
    onSuccess: () => {
      queryClient.setQueryData(['notifications-unread-count'], 0);
      invalidateNotificationQueries();
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => notificationService.deleteNotification(id),
    onSuccess: invalidateNotificationQueries,
  });

  if (!open || typeof document === 'undefined') return null;

  const items = data?.items ?? [];
  const totalCount = data?.totalCount ?? 0;
  const totalPages = Math.max(1, data?.totalPages ?? Math.ceil(totalCount / pageSize));

  const readTabs: TabItem<'ALL' | 'UNREAD'>[] = [
    { id: 'ALL', label: 'Tất cả' },
    { id: 'UNREAD', label: 'Chưa đọc' },
  ];

  const handleSelectItem = (item: NotificationItem) => {
    if (!item.isRead && !markAsReadMutation.isPending) {
      markAsReadMutation.mutate(item.id);
    }

    const titleLower = (item.title || '').toLowerCase();
    const contentUpper = (item.content || '').toUpperCase();
    const isMemberViolationNotification =
      titleLower.includes('vi phạm hội viên') || contentUpper.includes('HVVP-');
    const isTrainerDocumentNotification = titleLower.includes('chứng chỉ pt');
    const isConsultationNotification =
      (item.notificationType || '').toUpperCase() === 'CONSULTATION' ||
      titleLower.includes('tư vấn') ||
      contentUpper.includes('TV-');

    if (isConsultationNotification) {
      onClose();
      if (pathname.includes('/receptionist')) {
        router.push('/receptionist/consultations');
      } else if (pathname.includes('/admin')) {
        router.push('/admin/consultations');
      }
      return;
    }

    if (isMemberViolationNotification) {
      onClose();
      if (pathname.includes('/receptionist')) {
        router.push('/receptionist/member-violations');
      } else if (pathname.includes('/admin')) {
        router.push('/admin/violations?tab=member');
      }
      return;
    }

    if (isTrainerDocumentNotification) {
      onClose();
      if (pathname.includes('/trainer')) {
        router.push('/trainer/certificates');
      } else if (pathname.includes('/admin')) {
        router.push('/admin/trainer-certificates');
      }
    }
  };

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-[1px] font-sans"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <aside
        className="w-full sm:w-[620px] min-[1680px]:w-[700px] max-w-full bg-white h-full shadow-[0px_25px_50px_-12px_rgba(0,0,0,0.25)] border-l border-[#E2E8F0] flex flex-col overflow-hidden animate-in slide-in-from-right duration-300"
        role="dialog"
        aria-modal="true"
        aria-label="Trung tâm thông báo"
      >
        {/* Header chuẩn SlidePanel hệ thống */}
        <div className="pt-4 pb-3 min-[1680px]:pt-6 min-[1680px]:pb-4 pr-5 min-[1680px]:pr-6 pl-0 flex items-center justify-between gap-4 shrink-0 bg-white border-b border-[#E2E8F0]">
          <div className="min-h-[26px] min-[1680px]:min-h-[30px] border-l-[4px] border-[#064343] pl-4 min-[1680px]:pl-5 flex items-center">
            <h2 className="font-heading text-[17px] min-[1680px]:text-[22px] font-bold text-[#011010] leading-[1.35] tracking-[-0.02em]">
              Trung tâm thông báo
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng trung tâm thông báo"
            className="w-8 h-8 rounded-full bg-[#F5F5F5] hover:bg-[#E5E5E5] flex items-center justify-center text-[#525252] transition-colors shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Toolbar điều hướng: 2 Tabs bên trái + Nút Đọc tất cả bên phải */}
        <div className="px-4 sm:px-5 min-[1680px]:px-6 pt-3.5 min-[1680px]:pt-4 pb-1 bg-white shrink-0">
          <div className="pb-2 min-[1680px]:pb-2.5 flex flex-wrap items-center justify-between gap-2.5 min-[1680px]:gap-3">
            <Tabs
              tabs={readTabs}
              activeTab={readFilter}
              onChange={(tab) => {
                setReadFilter(tab);
                setPageIndex(1);
              }}
              tabClassName="px-3.5 min-[1680px]:px-4 py-1.5 min-[1680px]:py-2 text-[12.5px] min-[1680px]:text-[13px] font-medium whitespace-nowrap"
            />

            <div className="flex items-center gap-2 min-[1680px]:gap-2.5 shrink-0">
              {isFetching && !isLoading && (
                <Loader2 className="w-4 h-4 text-[#064343] animate-spin shrink-0" />
              )}
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => markAllReadMutation.mutate()}
                disabled={unreadCount === 0 || markAllReadMutation.isPending}
                className="h-[32px] min-[1680px]:h-[36px] px-2.5 rounded-[8px] border-0 shadow-none text-[12px] min-[1680px]:text-[13px] font-semibold text-[#064343] hover:text-[#053737] hover:bg-[#F0F5F5] disabled:opacity-45 cursor-pointer"
              >
                {markAllReadMutation.isPending ? 'Đang xử lý...' : 'Đọc tất cả'}
              </Button>
            </div>
          </div>
        </div>

        {/* Danh sách thông báo ngăn cách bằng line nhạt */}
        <div className="flex-1 overflow-y-auto px-4 sm:px-5 min-[1680px]:px-6 py-2.5 min-[1680px]:py-3 bg-white [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
          {isLoading ? (
            <div className="h-full min-h-[220px] min-[1680px]:min-h-[260px] flex flex-col items-center justify-center gap-2.5 text-[#64748B]">
              <Loader2 className="w-6 h-6 animate-spin text-[#064343]" />
              <span className="text-[12.5px] min-[1680px]:text-[13px]">Đang tải danh sách thông báo...</span>
            </div>
          ) : items.length === 0 ? (
            <div className="h-full min-h-[240px] min-[1680px]:min-h-[280px] flex flex-col items-center justify-center text-center px-5 min-[1680px]:px-6">
              <div className="w-11 h-11 min-[1680px]:w-12 min-[1680px]:h-12 rounded-full bg-[#F0F5F5] flex items-center justify-center text-[#064343] mb-3">
                <Bell className="w-5 h-5" />
              </div>
              <p className="font-heading text-[14px] min-[1680px]:text-[15px] font-semibold text-[#011010]">
                {readFilter === 'UNREAD'
                  ? 'Không có thông báo chưa đọc'
                  : 'Chưa có thông báo nào'}
              </p>
              <p className="font-sans text-[12px] min-[1680px]:text-[13px] text-[#64748B] mt-1 max-w-[300px]">
                Mọi cập nhật mới từ hệ thống và nhân sự sẽ xuất hiện tại đây.
              </p>
            </div>
          ) : (
            <div>
              {items.map((item, index) => {
                const isUnread = !item.isRead;
                const prevIsUnread = index > 0 && !items[index - 1].isRead;
                const showDivider = index > 0 && !isUnread && !prevIsUnread;

                return (
                  <div
                    key={item.id}
                    className={cn(
                      'py-1 min-[1680px]:py-1.5 first:pt-0 last:pb-0',
                      showDivider && 'border-t border-[#E2E8F0]/70',
                    )}
                  >
                    <div
                      onClick={() => handleSelectItem(item)}
                      className={cn(
                        'rounded-[8px] px-3 min-[1680px]:px-3.5 py-2.5 min-[1680px]:py-3 transition-colors flex items-start justify-between gap-3 min-[1680px]:gap-4',
                        isUnread
                          ? 'bg-[#F0F5F5] hover:bg-[#E3EDED] cursor-pointer'
                          : 'bg-white hover:bg-[#F8FAFC]',
                      )}
                    >
                      <div className="flex items-start gap-3 min-[1680px]:gap-3.5 min-w-0 flex-1">
                        <div
                          className={cn(
                            'w-8 h-8 min-[1680px]:w-9 min-[1680px]:h-9 rounded-[8px] flex items-center justify-center shrink-0 mt-0.5',
                            isUnread
                              ? 'bg-white text-[#064343]'
                              : 'bg-[#F0F5F5] text-[#64748B]',
                          )}
                        >
                          <NotificationTypeIcon
                            type={item.notificationType}
                            className="w-4 h-4 min-[1680px]:w-[18px] min-[1680px]:h-[18px]"
                          />
                        </div>

                        <div className="min-w-0 flex-1">
                          <h3
                            className={cn(
                              'font-heading text-[13px] min-[1680px]:text-[14px] leading-[18px] min-[1680px]:leading-[20px] tracking-[-0.01em] truncate',
                              isUnread
                                ? 'font-extrabold text-[#011010]'
                                : 'font-bold text-[#0F172A]',
                            )}
                          >
                            {item.title}
                          </h3>

                          <p
                            className={cn(
                              'font-sans text-[12px] min-[1680px]:text-[13px] leading-[17px] min-[1680px]:leading-[19px] font-normal mt-0.5 break-words',
                              isUnread ? 'text-[#334155]' : 'text-[#64748B]',
                            )}
                          >
                            {item.content}
                          </p>

                          <time
                            dateTime={item.createdDate}
                            className="block font-sans text-[11px] min-[1680px]:text-[12px] leading-[16px] min-[1680px]:leading-[18px] font-normal text-[#64748B] mt-1 min-[1680px]:mt-1.5 tabular-nums"
                          >
                            {formatFullNotificationTime(item.createdDate)}
                          </time>
                        </div>
                      </div>

                      <div className="shrink-0 flex items-center gap-1 pt-0.5">
                        {isUnread && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              if (!markAsReadMutation.isPending) {
                                markAsReadMutation.mutate(item.id);
                              }
                            }}
                            disabled={markAsReadMutation.isPending}
                            title="Đánh dấu đã đọc"
                            aria-label="Đánh dấu đã đọc"
                            className="w-[26px] h-[26px] min-[1680px]:w-[28px] min-[1680px]:h-[28px] rounded-[6px] flex items-center justify-center hover:bg-[#064343]/10 transition-colors cursor-pointer disabled:opacity-50"
                          >
                            <CheckCheck className="w-4 h-4 min-[1680px]:w-[18px] min-[1680px]:h-[18px] text-[#064343] stroke-[2]" />
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            deleteMutation.mutate(item.id);
                          }}
                          disabled={deleteMutation.isPending}
                          title="Xóa thông báo"
                          aria-label="Xóa thông báo"
                          className="w-[26px] h-[26px] min-[1680px]:w-[28px] min-[1680px]:h-[28px] rounded-[6px] flex items-center justify-center hover:bg-[#EE464C]/10 transition-colors cursor-pointer disabled:opacity-50"
                        >
                          <TrashBinIcon className="w-4 h-4 min-[1680px]:w-[18px] min-[1680px]:h-[18px]" color="#EE464C" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Phân trang chuẩn hệ thống bản gọn cho SlidePanel */}
        {totalCount > 0 && (
          <div className="px-4 sm:px-5 min-[1680px]:px-6 bg-white shrink-0">
            <div className="py-1 border-t border-[#E2E8F0]/70">
              <ViolationPagination
                pageIndex={pageIndex}
                pageSize={pageSize}
                totalCount={totalCount}
                totalPages={totalPages}
                hasPreviousPage={data?.hasPreviousPage ?? pageIndex > 1}
                hasNextPage={data?.hasNextPage ?? pageIndex < totalPages}
                onPageChange={setPageIndex}
                variant="compact"
                totalLabel="thông báo"
                showPageSizeSelector={false}
              />
            </div>
          </div>
        )}
      </aside>
    </div>,
    document.body,
  );
}

export default NotificationSlidePanel;
