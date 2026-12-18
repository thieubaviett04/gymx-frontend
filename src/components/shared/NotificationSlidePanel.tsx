'use client';

import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { usePathname, useRouter } from '@/i18n/routing';
import {
  Bell,
  CheckCheck,
  Loader2,
  X,
} from 'lucide-react';
import notificationService from '@/lib/api/modules/notificationService';
import {
  Button,
  Skeleton,
  Tabs,
  TrashBinIcon,
  type TabItem,
} from '@/components/ui';
import {
  ContractLoopIcon,
  ContractPauseIcon,
  ContractReloadIcon,
  FinanceReceiptIcon,
  KpiTargetIcon,
  PopAlarmMinimalIcon,
  PopBagShoppingIcon,
  PopBoxIcon,
  PopCalendarIcon,
  PopFaceIdIcon,
  PopFileCheckIcon,
  PopFileMinusIcon,
  PopLayerIcon,
  PopMedalStarIcon,
  PopShieldCheckIcon,
  PopTriangleExclamationIcon,
  PopUsersIcon,
  PopWalletIcon,
  ProfileOctagonIcon,
  RewardGiftIcon,
} from '@/components/ui/icons';
import { ViolationPagination } from '@/components/admin/violations/ViolationPagination';
import type { NotificationItem, NotificationType } from '@/types/notification';
import { cn } from '@/lib/utils';
import {
  formatFullNotificationTime,
  formatNotificationDisplay,
} from './notificationMeta';
import { ConnectionErrorState } from './ConnectionErrorState';
import { EmptyState } from './EmptyState';

interface NotificationSlidePanelProps {
  open: boolean;
  onClose: () => void;
  unreadCount: number;
}

export function NotificationTypeIcon({
  type,
  title,
  className = 'w-4 h-4',
}: {
  type?: NotificationType;
  title?: string;
  className?: string;
}) {
  const normalizedType = (type || '').toUpperCase();
  const titleLower = (title || '').toLowerCase();

  if (normalizedType === 'CONSULTATION' || titleLower.includes('tư vấn') || titleLower.includes('lịch hẹn')) {
    return <PopAlarmMinimalIcon className={className} />;
  }

  if (titleLower.includes('faceid') || titleLower.includes('khuôn mặt')) {
    return <PopFaceIdIcon className={className} />;
  }

  if (titleLower.includes('vi phạm') || titleLower.includes('quy định phạt')) {
    return <PopTriangleExclamationIcon className={className} />;
  }

  if (titleLower.includes('thưởng')) {
    return <RewardGiftIcon className={className} />;
  }

  if (titleLower.includes('kpi')) {
    return <KpiTargetIcon className={className} />;
  }

  if (titleLower.includes('chứng chỉ')) {
    return <PopMedalStarIcon className={className} />;
  }

  if (titleLower.includes('gia hạn')) {
    return <ContractReloadIcon className={className} />;
  }

  if (titleLower.includes('bảo lưu')) {
    return <ContractPauseIcon className={className} />;
  }

  if (titleLower.includes('chuyển nhượng') || titleLower.includes('sang nhượng')) {
    return <ContractLoopIcon className={className} />;
  }

  if (titleLower.includes('hủy hợp đồng') || titleLower.includes('phiếu hủy')) {
    return <PopFileMinusIcon className={className} />;
  }

  if (titleLower.includes('vé ngày')) {
    return <PopBagShoppingIcon className={className} />;
  }

  if (titleLower.includes('loại hình') || titleLower.includes('danh mục')) {
    return <PopLayerIcon className={className} />;
  }

  if (titleLower.includes('gói tập')) {
    return <PopBoxIcon className={className} />;
  }

  if (titleLower.includes('bảo mật') || titleLower.includes('mật khẩu')) {
    return <PopShieldCheckIcon className={className} />;
  }

  if (
    titleLower.includes('hồ sơ') ||
    titleLower.includes('tài khoản') ||
    titleLower.includes('ảnh đại diện')
  ) {
    return <ProfileOctagonIcon className={className} />;
  }

  if (
    titleLower.includes('hội viên') ||
    titleLower.includes('nhân viên') ||
    titleLower.includes('nhân sự')
  ) {
    return <PopUsersIcon className={className} />;
  }

  switch (normalizedType) {
    case 'SCHEDULE':
      return <PopCalendarIcon className={className} />;
    case 'PAYMENT':
      return <FinanceReceiptIcon className={className} />;
    case 'PAYROLL':
      return <PopWalletIcon className={className} />;
    case 'DOCUMENT':
      return <PopFileCheckIcon className={className} />;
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

  const { data, isLoading, isFetching, isError, error, refetch } = useQuery({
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
      router.push('/receptionist/consultations');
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
      return;
    }

    const isPayrollPayslipNotification =
      (item.notificationType || '').toUpperCase() === 'PAYROLL' &&
      (titleLower.includes('phiếu lương') || titleLower.includes('kỳ lương') || titleLower.includes('bảng lương'));

    if (isPayrollPayslipNotification) {
      onClose();
      if (pathname.includes('/trainer')) {
        router.push('/trainer/my-payroll');
      } else if (pathname.includes('/receptionist')) {
        router.push('/receptionist/my-payroll');
      } else if (pathname.includes('/admin')) {
        router.push('/admin/payroll');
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
                className="h-[32px] min-[1680px]:h-[36px] px-2.5 rounded-[8px] border-0 shadow-none text-[12px] min-[1680px]:text-[13px] font-normal text-[#064343] hover:text-[#053737] hover:bg-[#F0F5F5] disabled:opacity-45 cursor-pointer"
              >
                {markAllReadMutation.isPending ? 'Đang xử lý...' : 'Đọc tất cả'}
              </Button>
            </div>
          </div>
        </div>

        {/* Danh sách thông báo ngăn cách bằng line nhạt */}
        <div className="flex-1 overflow-y-auto px-4 sm:px-5 min-[1680px]:px-6 py-2.5 min-[1680px]:py-3 bg-white [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
          {isLoading ? (
            <div className="space-y-2.5 py-2">
              {Array.from({ length: 6 }).map((_, idx) => (
                <div
                  key={idx}
                  className="rounded-[8px] px-3 py-3 border border-[#F1F5F9] flex items-start gap-3"
                >
                  <Skeleton className="w-8 h-8 min-[1680px]:w-9 min-[1680px]:h-9 rounded-[8px] shrink-0" />
                  <div className="flex-1 min-w-0 space-y-2">
                    <Skeleton className="h-3.5 w-3/5 rounded" />
                    <Skeleton className="h-3 w-full rounded" />
                    <Skeleton className="h-2.5 w-24 rounded" />
                  </div>
                </div>
              ))}
            </div>
          ) : isError ? (
            <div className="h-full flex items-center justify-center">
              <ConnectionErrorState
                error={error}
                size="sm"
                title="Không thể tải thông báo"
                message="Kết nối đến máy chủ bị gián đoạn. Vui lòng thử lại."
                onRetry={() => refetch()}
              />
            </div>
          ) : items.length === 0 ? (
            <div className="h-full min-h-[240px] min-[1680px]:min-h-[280px] flex items-center justify-center">
              <EmptyState
                illustration="notifications"
                size="sm"
                title={
                  readFilter === 'UNREAD'
                    ? 'Không có thông báo chưa đọc'
                    : 'Chưa có thông báo nào'
                }
                description={
                  readFilter === 'UNREAD'
                    ? 'Bạn đã xem toàn bộ thông báo mới nhất.'
                    : 'Mọi cập nhật từ hệ thống và nhân sự sẽ hiển thị tại đây.'
                }
              />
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
                            title={item.title}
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
                            title={formatNotificationDisplay(item.content)}
                            className={cn(
                              'font-sans text-[12px] min-[1680px]:text-[13px] leading-[17px] min-[1680px]:leading-[19px] font-normal mt-0.5 break-words line-clamp-2',
                              isUnread ? 'text-[#334155]' : 'text-[#64748B]',
                            )}
                          >
                            {formatNotificationDisplay(item.content)}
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
