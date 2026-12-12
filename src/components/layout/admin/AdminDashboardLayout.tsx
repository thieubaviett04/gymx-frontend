'use client';

import React from 'react';
import { usePathname } from '@/i18n/routing';
import { useUiStore } from '@/lib/store/uiStore';
import AdminSidebar from './AdminSidebar';
import AdminHeader from './AdminHeader';
import { BreadcrumbItemData } from '@/components/ui';
import { AdminPaymentNotificationListener } from '@/components/shared/AdminPaymentNotificationListener';

interface AdminDashboardLayoutProps {
  children: React.ReactNode;
  title?: string;
  breadcrumbs?: BreadcrumbItemData[];
  activePath?: string;
  actions?: React.ReactNode;
}

function getRouteMetadata(pathname: string): { title: string; breadcrumbs: BreadcrumbItemData[] } {
  const cleanPath = pathname.replace(/^\/(?:vi|en)(?=\/|$)/, '').toLowerCase();
  const segments = cleanPath.split('/').filter(Boolean);

  if (cleanPath.includes('/admin/pos')) {
    return {
      title: 'Bán vé lẻ',
      breadcrumbs: [{ label: 'Bán vé lẻ', href: '/admin/pos' }],
    };
  }

  if (cleanPath.includes('/admin/consultations')) {
    return {
      title: 'Khách tư vấn',
      breadcrumbs: [
        { label: 'Hội viên & HĐ', href: '/admin/members' },
        { label: 'Khách tư vấn' },
      ],
    };
  }

  if (cleanPath.includes('/admin/register-package')) {
    return {
      title: 'Đăng ký gói tập',
      breadcrumbs: [
        { label: 'Hợp đồng', href: '/admin/contracts' },
        { label: 'Đăng ký gói tập' },
      ],
    };
  }

  if (cleanPath.includes('/admin/contracts')) {
    return {
      title: 'Hợp đồng',
      breadcrumbs: [{ label: 'Hợp đồng', href: '/admin/contracts' }],
    };
  }

  if (cleanPath.includes('/admin/renewals')) {
    return {
      title: 'Phiếu gia hạn',
      breadcrumbs: [{ label: 'Phiếu gia hạn', href: '/admin/renewals' }],
    };
  }

  if (cleanPath.includes('/admin/freezes')) {
    return {
      title: 'Phiếu bảo lưu',
      breadcrumbs: [{ label: 'Phiếu bảo lưu', href: '/admin/freezes' }],
    };
  }

  if (cleanPath.includes('/admin/transfers')) {
    return {
      title: 'Phiếu sang nhượng',
      breadcrumbs: [{ label: 'Phiếu sang nhượng', href: '/admin/transfers' }],
    };
  }

  if (cleanPath.includes('/admin/cancellations')) {
    return {
      title: 'Phiếu hủy gói',
      breadcrumbs: [{ label: 'Phiếu hủy gói', href: '/admin/cancellations' }],
    };
  }

  if (cleanPath.includes('/admin/members')) {
    const isCreate = cleanPath.includes('/create');
    const isEdit = cleanPath.includes('/edit');
    const isRegisterPackage = cleanPath.includes('/register-package');
    const isDeep = segments.length > 2;
    const memberId = segments[2];
    return {
      title: 'Hội viên',
      breadcrumbs: isCreate
        ? [
            { label: 'Hội viên', href: '/admin/members' },
            { label: 'Danh sách hội viên', href: '/admin/members' },
            { label: 'Thêm mới hội viên' },
          ]
        : isEdit
        ? [
            { label: 'Hội viên', href: '/admin/members' },
            { label: 'Danh sách hội viên', href: '/admin/members' },
            { label: 'Cập nhật thông tin hội viên' },
          ]
        : isRegisterPackage
        ? [
            { label: 'Hội viên', href: '/admin/members' },
            { label: 'Danh sách hội viên', href: '/admin/members' },
            { label: 'Chi tiết hội viên', href: memberId ? `/admin/members/${memberId}` : '/admin/members' },
            { label: 'Đăng ký gói tập' },
          ]
        : isDeep
        ? [
            { label: 'Hội viên', href: '/admin/members' },
            { label: 'Danh sách hội viên', href: '/admin/members' },
            { label: 'Chi tiết hội viên' },
          ]
        : [
            { label: 'Hội viên', href: '/admin/members' },
            { label: 'Danh sách hội viên' },
          ],
    };
  }

  if (cleanPath.includes('/admin/attendance')) {
    return {
      title: 'Lịch sử chấm công',
      breadcrumbs: [
        { label: 'Lịch sử chấm công', href: '/admin/attendance' },
        { label: 'Danh sách chấm công' },
      ],
    };
  }

  if (cleanPath.includes('/admin/schedules')) {
    const isDeep = segments.length > 2;
    return {
      title: 'Lịch làm việc',
      breadcrumbs: isDeep
        ? [
            { label: 'Lịch làm việc', href: '/admin/schedules' },
            { label: 'Chi tiết đơn đăng ký tuần' },
          ]
        : [{ label: 'Lịch làm việc', href: '/admin/schedules' }],
    };
  }

  if (cleanPath.includes('/admin/face-enrollment')) {
    return {
      title: 'Chấm công FaceID',
      breadcrumbs: [
        { label: 'Chấm công FaceID', href: '/admin/face-enrollment' },
        { label: 'Điểm danh & Đăng ký khuôn mặt' },
      ],
    };
  }

  if (cleanPath.includes('/admin/trainer-certificates')) {
    return {
      title: 'Chứng chỉ PT',
      breadcrumbs: [
        { label: 'Nhân sự & Lương', href: '/admin/employees' },
        { label: 'Chứng chỉ PT' },
      ],
    };
  }

  if (cleanPath.includes('/admin/employees') || cleanPath.includes('/admin/staff')) {
    const isCreate = cleanPath.includes('/create');
    const isEdit = cleanPath.includes('/edit');
    const isDeep = segments.length > 2;
    return {
      title: 'Nhân viên',
      breadcrumbs: isCreate
        ? [
            { label: 'Nhân viên', href: '/admin/employees' },
            { label: 'Danh sách nhân viên', href: '/admin/employees' },
            { label: 'Thêm mới nhân viên' },
          ]
        : isEdit
        ? [
            { label: 'Nhân viên', href: '/admin/employees' },
            { label: 'Danh sách nhân viên', href: '/admin/employees' },
            { label: 'Cập nhật thông tin nhân viên' },
          ]
        : isDeep
        ? [
            { label: 'Nhân viên', href: '/admin/employees' },
            { label: 'Danh sách nhân viên', href: '/admin/employees' },
            { label: 'Chi tiết nhân viên' },
          ]
        : [
            { label: 'Nhân viên', href: '/admin/employees' },
            { label: 'Danh sách nhân viên' },
          ],
    };
  }
  if (cleanPath.includes('/admin/package-categories')) {
    const isDeep = segments.length > 2;
    return {
      title: 'Danh mục gói',
      breadcrumbs: isDeep
        ? [
            { label: 'Danh mục gói', href: '/admin/package-categories' },
            { label: 'Danh sách danh mục', href: '/admin/package-categories' },
            { label: 'Chi tiết danh mục' },
          ]
        : [
            { label: 'Danh mục gói', href: '/admin/package-categories' },
            { label: 'Danh sách danh mục' },
          ],
    };
  }
  if (cleanPath.includes('/admin/packages')) {
    const isDeep = segments.length > 2;
    return {
      title: 'Gói tập',
      breadcrumbs: isDeep
        ? [
            { label: 'Gói tập', href: '/admin/packages' },
            { label: 'Danh sách gói tập', href: '/admin/packages' },
            { label: 'Chi tiết gói tập' },
          ]
        : [
            { label: 'Gói tập', href: '/admin/packages' },
            { label: 'Danh sách gói tập' },
          ],
    };
  }
  if (cleanPath.includes('/admin/violations')) {
    const isDeep = segments.length > 2;
    return {
      title: 'Xử lý vi phạm',
      breadcrumbs: isDeep
        ? [
            { label: 'Xử lý vi phạm', href: '/admin/violations' },
            { label: 'Danh sách vi phạm', href: '/admin/violations' },
            { label: 'Chi tiết vi phạm' },
          ]
        : [
            { label: 'Xử lý vi phạm', href: '/admin/violations' },
            { label: 'Danh sách vi phạm' },
          ],
    };
  }
  if (cleanPath.includes('/admin/rules')) {
    const isDeep = segments.length > 2;
    return {
      title: 'Nội quy phòng tập',
      breadcrumbs: isDeep
        ? [
            { label: 'Nội quy phòng tập', href: '/admin/rules' },
            { label: 'Danh sách nội quy', href: '/admin/rules' },
            { label: 'Chi tiết nội quy' },
          ]
        : [
            { label: 'Nội quy phòng tập', href: '/admin/rules' },
            { label: 'Danh sách nội quy' },
          ],
    };
  }
  if (cleanPath.includes('/admin/kpi')) {
    const isDeep = segments.length > 2;
    return {
      title: 'KPI nhân viên',
      breadcrumbs: isDeep
        ? [
            { label: 'KPI nhân viên', href: '/admin/kpi' },
            { label: 'Chi tiết KPI' },
          ]
        : [{ label: 'KPI nhân viên', href: '/admin/kpi' }],
    };
  }
  if (cleanPath.includes('/admin/payroll/formulas')) {
    return {
      title: 'Công thức lương',
      breadcrumbs: [
        { label: 'Công thức lương', href: '/admin/payroll/formulas' },
        { label: 'Danh sách công thức lương' },
      ],
    };
  }
  if (cleanPath.includes('/admin/payroll/rewards')) {
    return {
      title: 'Khen thưởng',
      breadcrumbs: [
        { label: 'Khen thưởng', href: '/admin/payroll/rewards' },
        { label: 'Danh sách khen thưởng' },
      ],
    };
  }
  if (cleanPath.includes('/admin/payroll/bonuses')) {
    return {
      title: 'Thưởng & Phụ cấp',
      breadcrumbs: [
        { label: 'Thưởng & Phụ cấp', href: '/admin/payroll/bonuses' },
        { label: 'Danh sách thưởng & phụ cấp' },
      ],
    };
  }
  if (cleanPath.includes('/admin/payroll')) {
    return {
      title: 'Bảng lương',
      breadcrumbs: [{ label: 'Bảng lương', href: '/admin/payroll' }],
    };
  }
  if (cleanPath.includes('/admin/finance/analytics')) {
    return {
      title: 'Thống kê doanh thu',
      breadcrumbs: [
        { label: 'Thống kê doanh thu', href: '/admin/finance/analytics' },
        { label: 'Báo cáo doanh thu' },
      ],
    };
  }
  if (cleanPath.includes('/admin/finance')) {
    const isDeep = segments.length > 2;
    return {
      title: 'Khoản thu & chi',
      breadcrumbs: isDeep
        ? [
            { label: 'Khoản thu & chi', href: '/admin/finance' },
            { label: 'Chi tiết giao dịch' },
          ]
        : [{ label: 'Khoản thu & chi', href: '/admin/finance' }],
    };
  }
  if (cleanPath.includes('/admin/settings')) {
    const isDeep = segments.length > 2;
    return {
      title: 'Cài đặt hệ thống',
      breadcrumbs: isDeep
        ? [
            { label: 'Cài đặt', href: '/admin/settings' },
            { label: 'Cài đặt hệ thống', href: '/admin/settings' },
            { label: 'Chi tiết cài đặt' },
          ]
        : [
            { label: 'Cài đặt', href: '/admin/settings' },
            { label: 'Cài đặt hệ thống' },
          ],
    };
  }
  return {
    title: 'Tổng quan hệ thống',
    breadcrumbs: [
      { label: 'Tổng quan', href: '/admin' },
      { label: 'Tổng quan hệ thống' },
    ],
  };
}

export function AdminDashboardLayout({
  children,
  title,
  breadcrumbs,
  activePath,
  actions,
}: AdminDashboardLayoutProps) {
  const { isSidebarOpen, toggleSidebar, isMobileMenuOpen, setMobileMenuOpen, activeTabBreadcrumb } = useUiStore();
  const pathname = usePathname() || '';
  const routeMeta = getRouteMetadata(pathname);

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
      <AdminPaymentNotificationListener />
      <div 
        className="fixed inset-0 bg-cover bg-center bg-no-repeat pointer-events-none -z-10"
        style={{ backgroundImage: `url('/images/auth/auth-bg.png')` }}
      >
        <div className="absolute inset-0 bg-black/40 backdrop-blur-[2px]" />
      </div>

      <AdminSidebar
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

export default AdminDashboardLayout;
