'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { ChevronRight } from 'lucide-react';
import { Link, usePathname } from '@/i18n/routing';
import { cn } from '@/lib/utils';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
  Popover,
  PopoverContent,
  PopoverTrigger,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  type IconProps,
} from '@/components/ui';

export type NavIconComponent = React.ComponentType<IconProps>;

export interface NavItem {
  label: string;
  href: string;
  icon: NavIconComponent;
  exactMatch?: boolean;
  badge?: string | number;
  badgeVariant?: 'default' | 'danger' | 'warning';
}

export interface NavGroup {
  id: string;
  label: string;
  icon: NavIconComponent;
  items: NavItem[];
}

export function isNavHrefActive(
  effectivePath: string,
  href: string,
  exactMatch = false,
  exactPaths: readonly string[] = []
): boolean {
  if (href === '/admin' || href === '/admin/dashboard') {
    return (
      effectivePath === '/admin' ||
      effectivePath === '/admin/dashboard' ||
      effectivePath === '/'
    );
  }
  if (exactMatch || exactPaths.includes(href)) {
    return effectivePath === href;
  }
  return effectivePath === href || effectivePath.startsWith(`${href}/`);
}

interface SidebarGroupedNavProps {
  standaloneLabel?: string;
  standaloneItems?: NavItem[];
  groupsLabel?: string;
  groups: NavGroup[];
  activePath?: string;
  onItemClick?: () => void;
  defaultExpandedGroupIds?: string[];
  exactPaths?: readonly string[];
  variant?: 'admin' | 'receptionist';
  collapsed?: boolean;
  className?: string;
}

export function SidebarGroupedNav({
  standaloneLabel,
  standaloneItems = [],
  groupsLabel,
  groups,
  activePath,
  onItemClick,
  defaultExpandedGroupIds,
  exactPaths = [],
  variant = 'admin',
  collapsed = false,
  className,
}: SidebarGroupedNavProps) {
  const currentPathname = usePathname() || '';
  const effectivePath = activePath ?? currentPathname;
  const [openPopoverGroup, setOpenPopoverGroup] = useState<string | null>(null);

  const activeGroupId = useMemo(() => {
    for (const group of groups) {
      if (
        group.items.some((item) =>
          isNavHrefActive(effectivePath, item.href, item.exactMatch, exactPaths)
        )
      ) {
        return group.id;
      }
    }
    return null;
  }, [groups, effectivePath, exactPaths]);

  const [openGroups, setOpenGroups] = useState<string[]>(() => {
    if (activeGroupId) return [activeGroupId];
    return defaultExpandedGroupIds ?? (groups[0] ? [groups[0].id] : []);
  });

  useEffect(() => {
    if (!activeGroupId) return;
    const timer = setTimeout(() => {
      setOpenGroups((prev) =>
        prev.includes(activeGroupId) ? prev : [...prev, activeGroupId]
      );
    }, 0);
    return () => clearTimeout(timer);
  }, [activeGroupId]);

  const handleToggleGroup = (groupId: string, open: boolean) => {
    setOpenGroups((prev) =>
      open
        ? prev.includes(groupId)
          ? prev
          : [...prev, groupId]
        : prev.filter((id) => id !== groupId)
    );
  };

  const renderActiveDot = (active: boolean) =>
    active ? (
      <span
        className="ml-auto w-4 h-4 flex items-center justify-center shrink-0"
        aria-hidden="true"
      >
        <span className="w-1.5 h-1.5 rounded-full bg-[#10B981]" />
      </span>
    ) : null;

  if (collapsed) {
    return (
      <nav
        className={cn('flex flex-col items-center gap-1.5 w-full', className)}
        aria-label="Thanh điều hướng thu gọn"
      >
        {standaloneItems.map((item) => {
          const Icon = item.icon;
          const active = isNavHrefActive(
            effectivePath,
            item.href,
            item.exactMatch,
            exactPaths
          );
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onItemClick}
              title={item.label}
              aria-label={item.label}
              className={cn(
                'relative w-10 h-10 rounded-[8px] flex items-center justify-center transition-all duration-150 outline-none select-none',
                active
                  ? 'bg-[#064343]/[0.11] text-[#064343]'
                  : 'text-[#1E293B] hover:bg-[#F3F4F6] hover:text-black'
              )}
            >
              <Icon size={18} className="w-[18px] h-[18px] shrink-0" />
              {active && (
                <span
                  className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-[#10B981]"
                  aria-hidden="true"
                />
              )}
            </Link>
          );
        })}

        {groups.map((group) => {
          const GroupIcon = group.icon;
          const hasActiveChild = group.id === activeGroupId;
          const isPopoverOpen = openPopoverGroup === group.id;

          return (
            <Popover
              key={group.id}
              open={isPopoverOpen}
              onOpenChange={(open) => setOpenPopoverGroup(open ? group.id : null)}
            >
              <PopoverTrigger asChild>
                <button
                  type="button"
                  title={group.label}
                  aria-label={group.label}
                  className={cn(
                    'relative w-10 h-10 rounded-[8px] flex items-center justify-center transition-all duration-150 outline-none select-none cursor-pointer',
                    hasActiveChild || isPopoverOpen
                      ? 'bg-[#064343]/[0.11] text-[#064343]'
                      : 'text-[#334155] hover:bg-[#F3F4F6] hover:text-[#0F172A]'
                  )}
                >
                  <GroupIcon size={18} className="w-[18px] h-[18px] shrink-0" />
                  {hasActiveChild && (
                    <span
                      className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-[#10B981]"
                      aria-hidden="true"
                    />
                  )}
                </button>
              </PopoverTrigger>
              <PopoverContent
                side="right"
                align="start"
                sideOffset={12}
                className="w-[224px] p-2 bg-white border border-[#E2E8F0] rounded-[12px] shadow-[0_12px_36px_-4px_rgba(15,23,42,0.16)] z-[70]"
              >
                <div className="px-2.5 py-1.5 mb-1 border-b border-[#F1F5F9] text-[12px] font-medium text-[#64748B]">
                  {group.label}
                </div>
                <div className="flex flex-col gap-0.5">
                  {group.items.map((item) => {
                    const Icon = item.icon;
                    const active = isNavHrefActive(
                      effectivePath,
                      item.href,
                      item.exactMatch,
                      exactPaths
                    );
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={() => {
                          setOpenPopoverGroup(null);
                          onItemClick?.();
                        }}
                        className={cn(
                          'flex items-center gap-2.5 px-2.5 py-2 rounded-[8px] text-[13px] leading-[18px] transition-colors outline-none select-none',
                          active
                            ? 'bg-[#064343]/[0.11] text-[#064343] font-medium'
                            : 'text-[#0F172A] font-normal hover:bg-[#F3F4F6] hover:text-black'
                        )}
                      >
                        <Icon
                          size={17}
                          className={cn(
                            'w-[17px] h-[17px] shrink-0',
                            active ? 'text-[#064343]' : 'text-[#1E293B]'
                          )}
                        />
                        <span className="truncate flex-1 min-w-0">{item.label}</span>
                        {active && (
                          <span
                            className="w-1.5 h-1.5 rounded-full bg-[#10B981] shrink-0"
                            aria-hidden="true"
                          />
                        )}
                      </Link>
                    );
                  })}
                </div>
              </PopoverContent>
            </Popover>
          );
        })}
      </nav>
    );
  }

  return (
    <nav className={cn('flex flex-col gap-1 w-full', className)}>
      {standaloneItems.length > 0 && (
        <SidebarGroup>
          {standaloneLabel && (
            <SidebarGroupLabel>{standaloneLabel}</SidebarGroupLabel>
          )}
          <SidebarGroupContent>
            <SidebarMenu>
              {standaloneItems.map((item) => {
                const Icon = item.icon;
                const active = isNavHrefActive(
                  effectivePath,
                  item.href,
                  item.exactMatch,
                  exactPaths
                );
                return (
                  <SidebarMenuItem key={item.href}>
                    <SidebarMenuButton
                      asChild
                      isActive={active}
                      className={cn(
                        'py-1.5 min-[1680px]:py-2 text-[12.5px] min-[1680px]:text-[13px] tracking-[0.005em] font-medium',
                        !active && 'text-[#334155]'
                      )}
                    >
                      <Link
                        href={item.href}
                        onClick={onItemClick}
                        className="group"
                      >
                        <Icon
                          size={16}
                          className={cn(
                            'w-[16px] h-[16px] shrink-0 transition-transform duration-150 group-hover:scale-105',
                            active ? 'text-[#064343]' : 'text-[#475569]'
                          )}
                        />
                        <span className="truncate flex-1 min-w-0">{item.label}</span>
                        {renderActiveDot(active)}
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      )}

      <SidebarGroup>
        {groupsLabel && <SidebarGroupLabel>{groupsLabel}</SidebarGroupLabel>}
        <SidebarGroupContent>
          <SidebarMenu className="gap-1">
            {groups.map((group) => {
              const GroupIcon = group.icon;
              const hasActiveChild = group.id === activeGroupId;
              const isOpen = openGroups.includes(group.id);

              return (
                <Collapsible
                  key={group.id}
                  asChild
                  open={isOpen}
                  onOpenChange={(open) => handleToggleGroup(group.id, open)}
                  className="group/collapsible"
                >
                  <SidebarMenuItem>
                    <CollapsibleTrigger asChild>
                      <SidebarMenuButton
                        variant="subtle"
                        title={group.label}
                        className={cn(
                          'group/trigger min-w-0 py-1.5 min-[1680px]:py-2 text-[12.5px] min-[1680px]:text-[13px] font-medium tracking-[0.005em]',
                          hasActiveChild
                            ? 'text-[#064343] hover:bg-[#F8FAFC] hover:text-[#064343]'
                            : isOpen
                            ? 'text-[#334155] hover:bg-[#F8FAFC] hover:text-[#0F172A]'
                            : 'text-[#475569] hover:bg-[#F8FAFC] hover:text-[#1E293B]'
                        )}
                      >
                        <GroupIcon
                          size={16}
                          className={cn(
                            'w-[16px] h-[16px] shrink-0 transition-colors',
                            hasActiveChild
                              ? 'text-[#064343]'
                              : 'text-[#475569] group-hover/trigger:text-[#1E293B]'
                          )}
                        />
                        <span className="truncate flex-1 min-w-0 pr-1 text-left">
                          {group.label}
                        </span>
                        <span className="ml-auto flex items-center gap-1.5 shrink-0">
                          {hasActiveChild && !isOpen && (
                            <span
                              className="w-1.5 h-1.5 rounded-full bg-[#10B981] shrink-0"
                              aria-hidden="true"
                            />
                          )}
                          <ChevronRight
                            className={cn(
                              'w-3.5 h-3.5 shrink-0 transition-transform duration-200 stroke-[1.8] group-data-[state=open]/collapsible:rotate-90',
                              hasActiveChild
                                ? 'text-[#064343]/75'
                                : 'text-[#64748B] group-hover/trigger:text-[#334155]'
                            )}
                            aria-hidden="true"
                          />
                        </span>
                      </SidebarMenuButton>
                    </CollapsibleTrigger>

                    <CollapsibleContent>
                      <SidebarMenuSub>
                        {group.items.map((item) => {
                          const Icon = item.icon;
                          const active = isNavHrefActive(
                            effectivePath,
                            item.href,
                            item.exactMatch,
                            exactPaths
                          );
                          return (
                            <SidebarMenuSubItem key={item.href}>
                              <SidebarMenuSubButton asChild isActive={active}>
                                <Link
                                  href={item.href}
                                  onClick={onItemClick}
                                  className="group"
                                >
                                  <Icon
                                    size={18}
                                    className={cn(
                                      'w-[18px] h-[18px] shrink-0 transition-transform duration-150 group-hover:scale-105',
                                      active
                                        ? variant === 'receptionist'
                                          ? 'text-secondary'
                                          : 'text-[#064343]'
                                        : variant === 'receptionist'
                                        ? 'text-[#334155]'
                                        : 'text-[#1E293B]'
                                    )}
                                  />
                                  <span className="truncate flex-1 min-w-0" title={item.label}>
                                    {item.label}
                                  </span>
                                  {item.badge !== undefined && (
                                    <span
                                      className={cn(
                                        'px-2 py-0.5 text-[11px] font-normal rounded-full leading-none',
                                        item.badgeVariant === 'danger'
                                          ? 'bg-red-500/20 text-red-600'
                                          : item.badgeVariant === 'warning'
                                          ? 'bg-amber-500/20 text-amber-600'
                                          : 'bg-[#064343]/10 text-[#064343]'
                                      )}
                                    >
                                      {item.badge}
                                    </span>
                                  )}
                                  {renderActiveDot(active)}
                                </Link>
                              </SidebarMenuSubButton>
                            </SidebarMenuSubItem>
                          );
                        })}
                      </SidebarMenuSub>
                    </CollapsibleContent>
                  </SidebarMenuItem>
                </Collapsible>
              );
            })}
          </SidebarMenu>
        </SidebarGroupContent>
      </SidebarGroup>
    </nav>
  );
}

export default SidebarGroupedNav;
