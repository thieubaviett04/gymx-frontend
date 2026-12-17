'use client';

import React from 'react';
import { usePathname } from '@/i18n/routing';
import { useUiStore } from '@/lib/store/uiStore';
import AdminHeader from '../admin/AdminHeader';
import TrainerSidebar from './TrainerSidebar';
import type { BreadcrumbItemData } from '@/components/ui';

interface TrainerDashboardLayoutProps {
  children: React.ReactNode;
  title?: string;
  breadcrumbs?: BreadcrumbItemData[];
  activePath?: string;
  actions?: React.ReactNode;
}

function getTrainerRouteMetadata(pathname: string): {
  title: string;
  breadcrumbs: BreadcrumbItemData[];
} {
  const cleanPath = pathname.replace(/^\/(?:vi|en)(?=\/|$)/, '').toLowerCase();

  if (cleanPath.includes('/trainer/clients')) {
    return {
      title: 'Học viên PT',
      breadcrumbs: [
        { label: 'Huấn luyện', href: '/trainer/clients' },
        { label: 'Danh sách học viên PT' },
      ],
    };
  }

  if (cleanPath.includes('/trainer/certificates')) {
    return {
      title: 'Chứng chỉ huấn luyện viên',
      breadcrumbs: [
        { label: 'Huấn luyện', href: '/trainer/certificates' },
        { label: 'Quản lý chứng chỉ' },
      ],
    };
  }

  if (cleanPath.includes('/trainer/my-schedule')) {
    return {
      title: 'Lịch làm việc của tôi',
      breadcrumbs: [{ label: 'Lịch làm việc', href: '/trainer/my-schedule' }],
    };
  }

  if (cleanPath.includes('/trainer/my-attendance')) {
    return {
      title: 'Lịch sử chấm công của tôi',
      breadcrumbs: [
        { label: 'Lịch sử chấm công', href: '/trainer/my-attendance' },
        { label: 'Danh sách chấm công cá nhân' },
      ],
    };
  }

  if (cleanPath.includes('/trainer/my-payroll')) {
    return {
      title: 'Bảng lương của tôi',
      breadcrumbs: [
        { label: 'Bảng lương', href: '/trainer/my-payroll' },
        { label: 'Phiếu lương cá nhân' },
      ],
    };
  }

  if (cleanPath.includes('/trainer/my-kpi')) {
    return {
      title: 'KPI của tôi',
      breadcrumbs: [
        { label: 'KPI của tôi', href: '/trainer/my-kpi' },
        { label: 'Tiến độ KPI cá nhân' },
      ],
    };
  }

  if (cleanPath.includes('/trainer/my-violations')) {
    return {
      title: 'Vi phạm của tôi',
      breadcrumbs: [
        { label: 'Vi phạm', href: '/trainer/my-violations' },
        { label: 'Lịch sử vi phạm cá nhân' },
      ],
    };
  }

  if (cleanPath.includes('/trainer/rules')) {
    return {
      title: 'Nội quy phòng tập',
      breadcrumbs: [
        { label: 'Nội quy phòng tập', href: '/trainer/rules' },
        { label: 'Danh sách nội quy' },
      ],
    };
  }

  return {
    title: 'Tổng quan huấn luyện viên',
    breadcrumbs: [
      { label: 'Tổng quan', href: '/trainer' },
      { label: 'Tổng quan huấn luyện viên' },
    ],
  };
}

export function TrainerDashboardLayout({
  children,
  title,
  breadcrumbs,
  activePath,
  actions,
}: TrainerDashboardLayoutProps) {
  const {
    isSidebarOpen,
    toggleSidebar,
    isMobileMenuOpen,
    setMobileMenuOpen,
    activeTabBreadcrumb,
  } = useUiStore();
  const pathname = usePathname() || '';

  const routeMeta = getTrainerRouteMetadata(pathname);
  const effectiveTitle = title ?? routeMeta.title;
  const effectiveBreadcrumbs = React.useMemo(() => {
    const base = breadcrumbs ?? routeMeta.breadcrumbs;
    if (
      activeTabBreadcrumb &&
      activeTabBreadcrumb.pathname === pathname &&
      activeTabBreadcrumb.label &&
      base[base.length - 1]?.label !== activeTabBreadcrumb.label
    ) {
      return [...base, { label: activeTabBreadcrumb.label }];
    }
    return base;
  }, [breadcrumbs, routeMeta.breadcrumbs, activeTabBreadcrumb, pathname]);

  const handleToggleSidebar = () => {
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      setMobileMenuOpen(!isMobileMenuOpen);
    } else {
      toggleSidebar();
    }
  };

  return (
    <div className="min-h-screen bg-[#011010] relative isolate flex text-foreground font-sans selection:bg-primary selection:text-primary-foreground overflow-x-hidden">
      <div
        className="fixed inset-0 bg-cover bg-center bg-no-repeat pointer-events-none -z-10"
        style={{ backgroundImage: `url('/images/auth/auth-bg.png')` }}
      >
        <div className="absolute inset-0 bg-black/40 backdrop-blur-[2px]" />
      </div>

      <TrainerSidebar
        isOpen={isMobileMenuOpen}
        isCollapsed={!isSidebarOpen}
        onClose={() => setMobileMenuOpen(false)}
        activePath={activePath}
      />

      <div
        className={`flex-1 flex flex-col min-h-screen min-w-0 transition-all duration-300 ease-in-out ${
          isSidebarOpen
            ? 'lg:pl-[236px] min-[1680px]:pl-[260px]'
            : 'lg:pl-[68px] min-[1680px]:pl-[72px]'
        }`}
      >
        <AdminHeader
          title={effectiveTitle}
          breadcrumbs={effectiveBreadcrumbs}
          onToggleSidebar={handleToggleSidebar}
          actions={actions}
        />
        <main className="flex-1 min-w-0 px-3 sm:px-4 lg:px-5 min-[1680px]:px-8 pt-2.5 md:pt-3 min-[1680px]:pt-[26px] pb-4 md:pb-5 min-[1680px]:pb-10 w-full flex flex-col">
          {children}
        </main>
      </div>
    </div>
  );
}

export default TrainerDashboardLayout;
