'use client';

import React, { useEffect } from 'react';
import { usePathname, useRouter } from '@/i18n/routing';
import { authService } from '@/lib/api/auth/authService';
import { useAuthStore } from '@/lib/store/authStore';
import { useUiStore } from '@/lib/store/uiStore';
import ReceptionistSidebar from './ReceptionistSidebar';
import AdminHeader from '../admin/AdminHeader';
import { BreadcrumbItemData } from '@/components/ui';
import { AdminPaymentNotificationListener } from '@/components/shared/AdminPaymentNotificationListener';

const PERSONAL_RECEPTIONIST_PREFIXES = [
  '/receptionist/my-schedule',
  '/receptionist/my-attendance',
  '/receptionist/my-payroll',
  '/receptionist/my-kpi',
  '/receptionist/my-violations',
  '/receptionist/rules',
];

interface ReceptionistDashboardLayoutProps {
  children: React.ReactNode;
  title?: string;
  breadcrumbs?: BreadcrumbItemData[];
  activePath?: string;
  actions?: React.ReactNode;
}

function getReceptionistRouteMetadata(pathname: string): {
  title: string;
  breadcrumbs: BreadcrumbItemData[];
} {
  const cleanPath = pathname.replace(/^\/(?:vi|en)(?=\/|$)/, '').toLowerCase();
  const segments = cleanPath.split('/').filter(Boolean);

  if (cleanPath.includes('/receptionist/pos')) {
    return {
      title: 'Bán vé lẻ',
      breadcrumbs: [{ label: 'Bán vé lẻ', href: '/receptionist/pos' }],
    };
  }

  if (cleanPath.includes('/receptionist/consultations')) {
    return {
      title: 'Lịch hẹn tư vấn',
      breadcrumbs: [
        { label: 'Vận hành', href: '/receptionist/consultations' },
        { label: 'Lịch hẹn tư vấn' },
      ],
    };
  }

  if (cleanPath.includes('/receptionist/face-enrollment')) {
    return {
      title: 'Chấm công FaceID',
      breadcrumbs: [
        { label: 'Chấm công FaceID', href: '/receptionist/face-enrollment' },
        { label: 'Điểm danh khuôn mặt' },
      ],
    };
  }

  if (cleanPath.includes('/receptionist/register-package')) {
    return {
      title: 'Đăng ký gói tập',
      breadcrumbs: [
        { label: 'Hợp đồng', href: '/receptionist/contracts' },
        { label: 'Đăng ký gói tập' },
      ],
    };
  }

  if (cleanPath.includes('/receptionist/contracts')) {
    return {
      title: 'Hợp đồng',
      breadcrumbs: [{ label: 'Hợp đồng', href: '/receptionist/contracts' }],
    };
  }

  if (cleanPath.includes('/receptionist/renewals')) {
    return {
      title: 'Phiếu gia hạn',
      breadcrumbs: [{ label: 'Phiếu gia hạn', href: '/receptionist/renewals' }],
    };
  }

  if (cleanPath.includes('/receptionist/freezes')) {
    return {
      title: 'Phiếu bảo lưu',
      breadcrumbs: [{ label: 'Phiếu bảo lưu', href: '/receptionist/freezes' }],
    };
  }

  if (cleanPath.includes('/receptionist/transfers')) {
    return {
      title: 'Phiếu sang nhượng',
      breadcrumbs: [{ label: 'Phiếu sang nhượng', href: '/receptionist/transfers' }],
    };
  }

  if (cleanPath.includes('/receptionist/cancellations')) {
    return {
      title: 'Phiếu hủy gói',
      breadcrumbs: [{ label: 'Phiếu hủy gói', href: '/receptionist/cancellations' }],
    };
  }

  if (cleanPath.includes('/receptionist/members')) {
    const isCreate = cleanPath.includes('/create');
    const isEdit = cleanPath.includes('/edit');
    const isRegisterPackage = cleanPath.includes('/register-package');
    const isDeep = segments.length > 2;
    const memberId = segments[2];
    return {
      title: 'Hội viên',
      breadcrumbs: isCreate
        ? [
            { label: 'Hội viên', href: '/receptionist/members' },
            { label: 'Danh sách hội viên', href: '/receptionist/members' },
            { label: 'Thêm mới hội viên' },
          ]
        : isEdit
        ? [
            { label: 'Hội viên', href: '/receptionist/members' },
            { label: 'Danh sách hội viên', href: '/receptionist/members' },
            { label: 'Cập nhật thông tin hội viên' },
          ]
        : isRegisterPackage
        ? [
            { label: 'Hội viên', href: '/receptionist/members' },
            { label: 'Danh sách hội viên', href: '/receptionist/members' },
            {
              label: 'Chi tiết hội viên',
              href: memberId ? `/receptionist/members/${memberId}` : '/receptionist/members',
            },
            { label: 'Đăng ký gói tập' },
          ]
        : isDeep
        ? [
            { label: 'Hội viên', href: '/receptionist/members' },
            { label: 'Danh sách hội viên', href: '/receptionist/members' },
            { label: 'Chi tiết hội viên' },
          ]
        : [
            { label: 'Hội viên', href: '/receptionist/members' },
            { label: 'Danh sách hội viên' },
          ],
    };
  }

  if (cleanPath.includes('/receptionist/package-categories')) {
    return {
      title: 'Danh mục gói',
      breadcrumbs: [
        { label: 'Danh mục gói', href: '/receptionist/package-categories' },
        { label: 'Danh sách danh mục' },
      ],
    };
  }

  if (cleanPath.includes('/receptionist/packages')) {
    return {
      title: 'Các gói tập',
      breadcrumbs: [
        { label: 'Gói tập', href: '/receptionist/packages' },
        { label: 'Danh sách gói tập' },
      ],
    };
  }

  if (cleanPath.includes('/receptionist/my-schedule')) {
    return {
      title: 'Lịch làm việc của tôi',
      breadcrumbs: [{ label: 'Lịch làm việc', href: '/receptionist/my-schedule' }],
    };
  }

  if (cleanPath.includes('/receptionist/my-attendance')) {
    return {
      title: 'Lịch sử chấm công của tôi',
      breadcrumbs: [
        { label: 'Lịch sử chấm công', href: '/receptionist/my-attendance' },
        { label: 'Danh sách chấm công cá nhân' },
      ],
    };
  }

  if (cleanPath.includes('/receptionist/my-payroll')) {
    return {
      title: 'Bảng lương của tôi',
      breadcrumbs: [
        { label: 'Bảng lương', href: '/receptionist/my-payroll' },
        { label: 'Phiếu lương cá nhân' },
      ],
    };
  }

  if (cleanPath.includes('/receptionist/my-kpi')) {
    return {
      title: 'KPI của tôi',
      breadcrumbs: [
        { label: 'KPI của tôi', href: '/receptionist/my-kpi' },
        { label: 'Tiến độ KPI cá nhân' },
      ],
    };
  }

  if (cleanPath.includes('/receptionist/my-violations')) {
    return {
      title: 'Vi phạm của tôi',
      breadcrumbs: [
        { label: 'Vi phạm', href: '/receptionist/my-violations' },
        { label: 'Lịch sử vi phạm cá nhân' },
      ],
    };
  }

  if (cleanPath.includes('/receptionist/rules')) {
    return {
      title: 'Nội quy phòng tập',
      breadcrumbs: [
        { label: 'Nội quy phòng tập', href: '/receptionist/rules' },
        { label: 'Danh sách nội quy' },
      ],
    };
  }

  if (cleanPath.includes('/receptionist/member-violations')) {
    return {
      title: 'Vi phạm hội viên',
      breadcrumbs: [
        { label: 'Hội viên & Hợp đồng', href: '/receptionist/members' },
        { label: 'Ghi nhận vi phạm hội viên' },
      ],
    };
  }

  return {
    title: 'Tổng quan quầy lễ tân',
    breadcrumbs: [
      { label: 'Tổng quan', href: '/receptionist' },
      { label: 'Tổng quan quầy lễ tân' },
    ],
  };
}

export function ReceptionistDashboardLayout({
  children,
  title,
  breadcrumbs,
  activePath,
  actions,
}: ReceptionistDashboardLayoutProps) {
  const {
    isSidebarOpen,
    toggleSidebar,
    isMobileMenuOpen,
    setMobileMenuOpen,
    activeTabBreadcrumb,
  } = useUiStore();
  const pathname = usePathname() || '';
  const router = useRouter();
  const { user, updateUser } = useAuthStore();
  const cleanPath = pathname.replace(/^\/(?:vi|en)(?=\/|$)/, '').toLowerCase();
  const isReceptionistOnly =
    Boolean(user?.roles?.includes('RECEPTIONIST')) && !user?.roles?.includes('ADMIN');
  const isPersonalReceptionist = isReceptionistOnly && user?.hasEmployeeProfile === true;
  const isDeskReceptionist = isReceptionistOnly && user?.hasEmployeeProfile === false;
  const isPersonalRoute = PERSONAL_RECEPTIONIST_PREFIXES.some(
    (prefix) => cleanPath === prefix || cleanPath.startsWith(`${prefix}/`)
  );

  useEffect(() => {
    if (!isReceptionistOnly || typeof user?.hasEmployeeProfile === 'boolean') return;
    let active = true;
    authService
      .getProfile()
      .then((profile) => {
        if (active && typeof profile?.hasEmployeeProfile === 'boolean') {
          updateUser({ hasEmployeeProfile: profile.hasEmployeeProfile });
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [isReceptionistOnly, user?.hasEmployeeProfile, updateUser]);

  useEffect(() => {
    if (isPersonalReceptionist && !isPersonalRoute) {
      router.replace('/receptionist/my-schedule');
    } else if (isDeskReceptionist && isPersonalRoute) {
      router.replace('/receptionist');
    }
  }, [isPersonalReceptionist, isDeskReceptionist, isPersonalRoute, router]);

  const routeMeta = getReceptionistRouteMetadata(pathname);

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

  const shouldBlockRoute =
    (isPersonalReceptionist && !isPersonalRoute) ||
    (isDeskReceptionist && isPersonalRoute);

  if (shouldBlockRoute) {
    return null;
  }

  return (
    <div className="min-h-screen bg-[#011010] relative isolate flex text-foreground font-sans selection:bg-primary selection:text-primary-foreground overflow-x-hidden">
      {!isPersonalReceptionist && <AdminPaymentNotificationListener />}
      <div
        className="fixed inset-0 bg-cover bg-center bg-no-repeat pointer-events-none -z-10"
        style={{ backgroundImage: `url('/images/auth/auth-bg.png')` }}
      >
        <div className="absolute inset-0 bg-black/40 backdrop-blur-[2px]" />
      </div>

      <ReceptionistSidebar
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

export default ReceptionistDashboardLayout;
