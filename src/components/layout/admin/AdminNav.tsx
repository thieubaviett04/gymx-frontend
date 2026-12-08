'use client';

import React from 'react';
import { Link, usePathname } from '@/i18n/routing';
import {
  AlertTriangle,
  ArrowLeftRight,
  Award,
  Banknote,
  Calculator,
  CalendarDays,
  Camera,
  Clock,
  CreditCard,
  Dumbbell,
  FileCheck,
  FileText,
  FileX2,
  Layers,
  LayoutDashboard,
  LucideIcon,
  PauseCircle,
  Receipt,
  RefreshCw,
  ShoppingBag,
  Target,
  TrendingUp,
  UserCheck,
  Users,
} from 'lucide-react';
import { cn } from '@/lib/utils';

export interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  badge?: string | number;
  badgeVariant?: 'default' | 'danger' | 'warning';
}

export const ADMIN_NAV_ITEMS: NavItem[] = [
  {
    label: 'Tổng quan',
    href: '/admin',
    icon: LayoutDashboard,
  },
  {
    label: 'Bán vé lẻ',
    href: '/admin/pos',
    icon: ShoppingBag,
  },
  {
    label: 'Lấy khuôn mặt',
    href: '/admin/face-enrollment',
    icon: Camera,
  },
  {
    label: 'Quản lý nhân viên',
    href: '/admin/employees',
    icon: Users,
  },
  {
    label: 'Quản lý hội viên',
    href: '/admin/members',
    icon: UserCheck,
  },
  {
    label: 'Quản lý hợp đồng',
    href: '/admin/contracts',
    icon: FileCheck,
  },
  {
    label: 'Phiếu gia hạn',
    href: '/admin/renewals',
    icon: RefreshCw,
  },
  {
    label: 'Phiếu bảo lưu',
    href: '/admin/freezes',
    icon: PauseCircle,
  },
  {
    label: 'Phiếu sang nhượng',
    href: '/admin/transfers',
    icon: ArrowLeftRight,
  },
  {
    label: 'Phiếu hủy hợp đồng',
    href: '/admin/cancellations',
    icon: FileX2,
  },
  {
    label: 'Lịch làm việc',
    href: '/admin/schedules',
    icon: CalendarDays,
  },
  {
    label: 'Lịch sử chấm công',
    href: '/admin/attendance',
    icon: Clock,
  },
  {
    label: 'Quản lý gói tập',
    href: '/admin/packages',
    icon: Dumbbell,
  },
  {
    label: 'Danh mục gói tập',
    href: '/admin/package-categories',
    icon: Layers,
  },
  {
    label: 'Quản lý vi phạm',
    href: '/admin/violations',
    icon: AlertTriangle,
  },
  {
    label: 'Quản lý nội quy',
    href: '/admin/rules',
    icon: FileText,
  },
  {
    label: 'Công thức tính lương',
    href: '/admin/payroll/formulas',
    icon: Calculator,
  },
  {
    label: 'Quản lý bảng lương',
    href: '/admin/payroll',
    icon: Banknote,
  },
  {
    label: 'Quản lý KPI',
    href: '/admin/kpi',
    icon: Target,
  },
  {
    label: 'Khen thưởng',
    href: '/admin/payroll/rewards',
    icon: Award,
  },
  {
    label: 'Thống kê doanh thu',
    href: '/admin/finance/analytics',
    icon: TrendingUp,
  },
  {
    label: 'Khoản thu & chi',
    href: '/admin/finance',
    icon: Receipt,
  },
];

export interface AdminNavProps {
  items?: NavItem[];
  activePath?: string;
  onItemClick?: () => void;
  className?: string;
}

export function AdminNav({
  items = ADMIN_NAV_ITEMS,
  activePath,
  onItemClick,
  className,
}: AdminNavProps) {
  const currentPathname = usePathname();
  const effectivePath = activePath ?? currentPathname;

  const isItemActive = (href: string) => {
    if (href === '/admin' || href === '/admin/dashboard') {
      return (
        effectivePath === '/admin' ||
        effectivePath === '/admin/dashboard' ||
        effectivePath === '/'
      );
    }
    if (href === '/admin/payroll') {
      return effectivePath === '/admin/payroll';
    }
    if (href === '/admin/finance') {
      return effectivePath === '/admin/finance';
    }
    return effectivePath === href || effectivePath.startsWith(`${href}/`);
  };

  return (
    <nav className={cn('flex flex-col gap-1 2xl:gap-1.5 w-full', className)}>
      {items.map((item) => {
        const Icon = item.icon;
        const active = isItemActive(item.href);

        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onItemClick}
            className={cn(
              'group relative flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-[13.5px] 2xl:text-[14px] font-medium transition-all duration-200 outline-none select-none',
              active
                ? 'bg-[#064343] text-white shadow-xs font-semibold'
                : 'text-[#0A0A0A] hover:bg-[#F3F4F6] hover:text-black'
            )}
          >
            <Icon
              className={cn(
                'w-[18px] h-[18px] shrink-0 transition-transform duration-200 group-hover:scale-105',
                active ? 'text-white' : 'text-[#0A0A0A]'
              )}
            />
            <span className="truncate flex-1 tracking-tight">{item.label}</span>

            {item.badge !== undefined && (
              <span
                className={cn(
                  'px-2 py-0.5 text-xs font-semibold rounded-full',
                  item.badgeVariant === 'danger'
                    ? 'bg-red-500/20 text-red-600'
                    : item.badgeVariant === 'warning'
                    ? 'bg-amber-500/20 text-amber-600'
                    : 'bg-white/20 text-white'
                )}
              >
                {item.badge}
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}

export default AdminNav;
