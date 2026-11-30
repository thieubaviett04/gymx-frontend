'use client';

import React from 'react';
import { usePathname } from '@/i18n/routing';
import { useUiStore } from '@/lib/store/uiStore';
import AdminSidebar from './AdminSidebar';
import AdminHeader from './AdminHeader';
import { BreadcrumbItemData } from '@/components/ui';

interface AdminDashboardLayoutProps {
  children: React.ReactNode;
  title?: string;
  breadcrumbs?: BreadcrumbItemData[];
  activePath?: string;
  actions?: React.ReactNode;
}

function getRouteMetadata(pathname: string): { title: string; breadcrumbs: BreadcrumbItemData[] } {
  const cleanPath = pathname.replace(/^\/(?:vi|en)/, '');
  const segments = cleanPath.split('/').filter(Boolean);

  if (cleanPath.includes('/admin/pos')) {
    return {
      title: 'Quầy POS Bán lẻ & Vé ngày',
      breadcrumbs: [{ label: 'Quầy POS' }],
    };
  }

  if (cleanPath.includes('/admin/register-package')) {
    return {
      title: 'Đăng ký gói tập',
      breadcrumbs: [{ label: 'Đăng ký gói tập' }],
    };
  }

  if (cleanPath.includes('/admin/members')) {
    const isCreate = cleanPath.includes('/create');
    const isRegisterPackage = cleanPath.includes('/register-package');
    const isDeep = segments.length > 2;
    const memberId = segments[2];
    return {
      title: 'Quản lý hội viên',
      breadcrumbs: isCreate
        ? [
            { label: 'Danh sách hội viên', href: '/admin/members' },
            { label: 'Thêm mới hội viên' },
          ]
        : isRegisterPackage
        ? [
            { label: 'Danh sách hội viên', href: '/admin/members' },
            { label: 'Chi tiết hội viên', href: memberId ? `/admin/members/${memberId}` : '/admin/members' },
            { label: 'Đăng ký gói tập' },
          ]
        : isDeep
        ? [
            { label: 'Danh sách hội viên', href: '/admin/members' },
            { label: 'Chi tiết hội viên' },
          ]
        : [{ label: 'Danh sách hội viên' }],
    };
  }

  if (cleanPath.includes('/admin/schedules')) {
    return {
      title: 'Lịch làm việc nhân viên',
      breadcrumbs: [{ label: 'Lịch làm việc' }],
    };
  }

  if (cleanPath.includes('/admin/face-enrollment')) {
    return {
      title: 'Lấy dữ liệu khuôn mặt',
      breadcrumbs: [{ label: 'Lấy khuôn mặt' }],
    };
  }

  if (cleanPath.includes('/admin/employees') || cleanPath.includes('/admin/staff')) {
    const isCreate = cleanPath.includes('/create');
    const isEdit = cleanPath.includes('/edit');
    const isDeep = segments.length > 2;
    return {
      title: 'Quản lý nhân viên',
      breadcrumbs: isCreate
        ? [
            { label: 'Danh sách nhân viên', href: '/admin/employees' },
            { label: 'Thêm mới nhân viên' },
          ]
        : isEdit
        ? [
            { label: 'Danh sách nhân viên', href: '/admin/employees' },
            { label: 'Cập nhật thông tin nhân viên' },
          ]
        : isDeep
        ? [
            { label: 'Danh sách nhân viên', href: '/admin/employees' },
            { label: 'Chi tiết nhân viên' },
          ]
        : [{ label: 'Danh sách nhân viên' }],
    };
  }
  if (cleanPath.includes('/admin/package-categories')) {
    const isDeep = segments.length > 2;
    return {
      title: 'Danh mục gói tập',
      breadcrumbs: isDeep
        ? [
            { label: 'Danh mục gói tập', href: '/admin/package-categories' },
            { label: 'Chi tiết danh mục' },
          ]
        : [{ label: 'Danh mục gói tập' }],
    };
  }
  if (cleanPath.includes('/admin/packages')) {
    const isDeep = segments.length > 2;
    return {
      title: 'Quản lý gói tập',
      breadcrumbs: isDeep
        ? [
            { label: 'Danh sách gói tập', href: '/admin/packages' },
            { label: 'Chi tiết gói tập' },
          ]
        : [{ label: 'Danh sách gói tập' }],
    };
  }
  if (cleanPath.includes('/admin/violations')) {
    const isDeep = segments.length > 2;
    return {
      title: 'Quản lý vi phạm',
      breadcrumbs: isDeep
        ? [
            { label: 'Quản lý vi phạm', href: '/admin/violations' },
            { label: 'Chi tiết vi phạm' },
          ]
        : [{ label: 'Quản lý vi phạm' }],
    };
  }
  if (cleanPath.includes('/admin/rules')) {
    const isDeep = segments.length > 2;
    return {
      title: 'Quản lý nội quy',
      breadcrumbs: isDeep
        ? [
            { label: 'Quản lý nội quy', href: '/admin/rules' },
            { label: 'Chi tiết nội quy' },
          ]
        : [{ label: 'Quản lý nội quy' }],
    };
  }
  if (cleanPath.includes('/admin/kpi')) {
    const isDeep = segments.length > 2;
    return {
      title: 'Quản lý KPI',
      breadcrumbs: isDeep
        ? [
            { label: 'Quản lý KPI', href: '/admin/kpi' },
            { label: 'Chi tiết KPI' },
          ]
        : [{ label: 'Quản lý KPI' }],
    };
  }
  if (cleanPath.includes('/admin/finance/analytics')) {
    return {
      title: 'Thống kê doanh thu',
      breadcrumbs: [{ label: 'Thống kê doanh thu' }],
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
        : [{ label: 'Khoản thu & chi' }],
    };
  }
  if (cleanPath.includes('/admin/settings')) {
    const isDeep = segments.length > 2;
    return {
      title: 'Cài đặt hệ thống',
      breadcrumbs: isDeep
        ? [
            { label: 'Cài đặt hệ thống', href: '/admin/settings' },
            { label: 'Chi tiết cài đặt' },
          ]
        : [{ label: 'Cài đặt' }],
    };
  }
  return {
    title: 'Tổng quan hệ thống',
    breadcrumbs: [{ label: 'Tổng quan' }],
  };
}

export function AdminDashboardLayout({
  children,
  title,
  breadcrumbs,
  activePath,
  actions,
}: AdminDashboardLayoutProps) {
  const { isMobileMenuOpen, setMobileMenuOpen } = useUiStore();
  const pathname = usePathname() || '';
  const routeMeta = getRouteMetadata(pathname);

  const effectiveTitle = title ?? routeMeta.title;
  const effectiveBreadcrumbs = breadcrumbs ?? routeMeta.breadcrumbs;

  return (
    <div className="min-h-screen bg-[#011010] relative flex text-foreground font-sans selection:bg-primary selection:text-primary-foreground overflow-x-hidden">
      <div 
        className="fixed inset-0 bg-cover bg-center bg-no-repeat pointer-events-none z-0"
        style={{ backgroundImage: `url('/images/auth/auth-bg.png')` }}
      >
        <div className="absolute inset-0 bg-black/40 backdrop-blur-[2px]" />
      </div>

      <AdminSidebar
        isOpen={isMobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
        activePath={activePath}
      />
      <div className="flex-1 lg:pl-[236px] 2xl:pl-[260px] flex flex-col min-h-screen min-w-0 relative z-10">
        <AdminHeader
          title={effectiveTitle}
          breadcrumbs={effectiveBreadcrumbs}
          onToggleSidebar={() => setMobileMenuOpen(!isMobileMenuOpen)}
          actions={actions}
        />
        <main className="flex-1 px-4 md:px-5 lg:px-6 2xl:px-8 pt-3.5 md:pt-5 2xl:pt-[26px] pb-8 2xl:pb-10 w-full flex flex-col">
          {children}
        </main>
      </div>
    </div>
  );
}

export default AdminDashboardLayout;
