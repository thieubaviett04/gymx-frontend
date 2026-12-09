'use client';

import * as React from 'react';
import { Slot as SlotPrimitive } from 'radix-ui';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

function Sidebar({
  className,
  children,
  ...props
}: React.ComponentProps<'aside'>) {
  return (
    <aside
      data-slot="sidebar"
      className={cn(
        'fixed top-0 left-0 bottom-0 z-40 lg:z-30 bg-white flex flex-col justify-between transition-transform duration-300 ease-in-out',
        className
      )}
      {...props}
    >
      {children}
    </aside>
  );
}

function SidebarHeader({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="sidebar-header"
      className={cn('flex flex-col shrink-0', className)}
      {...props}
    />
  );
}

function SidebarContent({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="sidebar-content"
      className={cn(
        'flex min-h-0 flex-1 flex-col overflow-y-auto scrollbar-none',
        className
      )}
      {...props}
    />
  );
}

function SidebarFooter({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="sidebar-footer"
      className={cn('flex flex-col shrink-0', className)}
      {...props}
    />
  );
}

function SidebarGroup({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="sidebar-group"
      className={cn('relative flex w-full min-w-0 flex-col', className)}
      {...props}
    />
  );
}

function SidebarGroupLabel({
  className,
  asChild = false,
  ...props
}: React.ComponentProps<'div'> & { asChild?: boolean }) {
  const Comp = asChild ? SlotPrimitive.Root : 'div';
  return (
    <Comp
      data-slot="sidebar-group-label"
      className={cn(
        'flex h-7 shrink-0 items-center px-3 text-[12px] min-[1680px]:text-[12.5px] font-normal text-[#64748B] outline-none select-none',
        className
      )}
      {...props}
    />
  );
}

function SidebarGroupContent({
  className,
  ...props
}: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="sidebar-group-content"
      className={cn('w-full text-sm', className)}
      {...props}
    />
  );
}

function SidebarMenu({ className, ...props }: React.ComponentProps<'ul'>) {
  return (
    <ul
      data-slot="sidebar-menu"
      className={cn('flex w-full min-w-0 flex-col gap-0.5', className)}
      {...props}
    />
  );
}

function SidebarMenuItem({ className, ...props }: React.ComponentProps<'li'>) {
  return (
    <li
      data-slot="sidebar-menu-item"
      className={cn('group/menu-item relative', className)}
      {...props}
    />
  );
}

const sidebarMenuButtonVariants = cva(
  'peer/menu-button flex w-full items-center gap-2.5 overflow-hidden rounded-lg px-3 py-2 min-[1680px]:py-2.5 text-left text-[13.5px] min-[1680px]:text-[14.5px] leading-[20px] min-[1680px]:leading-[22px] font-normal tracking-[-0.01em] outline-none transition-all duration-150 select-none cursor-pointer disabled:pointer-events-none disabled:opacity-50 [&>span:last-of-type]:truncate',
  {
    variants: {
      variant: {
        default: 'text-[#0F172A] hover:bg-[#F3F4F6] hover:text-black',
        subtle: 'text-[#475569] hover:bg-[#F8FAFC] hover:text-[#1E293B]',
      },
      isActive: {
        true: 'bg-[#064343]/[0.11] text-[#064343] font-medium hover:bg-[#064343]/[0.14] hover:text-[#064343]',
        false: '',
      },
    },
    defaultVariants: {
      variant: 'default',
      isActive: false,
    },
  }
);

function SidebarMenuButton({
  asChild = false,
  isActive = false,
  variant = 'default',
  className,
  ...props
}: React.ComponentProps<'button'> & {
  asChild?: boolean;
  isActive?: boolean;
} & VariantProps<typeof sidebarMenuButtonVariants>) {
  const Comp = asChild ? SlotPrimitive.Root : 'button';

  return (
    <Comp
      data-slot="sidebar-menu-button"
      data-active={isActive}
      className={cn(sidebarMenuButtonVariants({ variant, isActive }), className)}
      {...props}
    />
  );
}

function SidebarMenuSub({ className, ...props }: React.ComponentProps<'ul'>) {
  return (
    <ul
      data-slot="sidebar-menu-sub"
      className={cn(
        'ml-[20px] pl-2 border-l border-[#E2E8F0] my-0.5 flex min-w-0 flex-col gap-0.5',
        className
      )}
      {...props}
    />
  );
}

function SidebarMenuSubItem({
  className,
  ...props
}: React.ComponentProps<'li'>) {
  return (
    <li
      data-slot="sidebar-menu-sub-item"
      className={cn('group/menu-sub-item relative', className)}
      {...props}
    />
  );
}

function SidebarMenuSubButton({
  asChild = false,
  isActive = false,
  className,
  ...props
}: React.ComponentProps<'a'> & {
  asChild?: boolean;
  isActive?: boolean;
}) {
  const Comp = asChild ? SlotPrimitive.Root : 'a';

  return (
    <Comp
      data-slot="sidebar-menu-sub-button"
      data-active={isActive}
      className={cn(
        'flex w-full min-w-0 items-center gap-2.5 overflow-hidden rounded-lg pl-2.5 pr-3 py-2 min-[1680px]:py-2 text-[13.5px] min-[1680px]:text-[14.5px] leading-[20px] min-[1680px]:leading-[22px] tracking-[-0.01em] outline-none transition-all duration-150 select-none cursor-pointer',
        isActive
          ? 'bg-[#064343]/[0.11] text-[#064343] font-medium hover:bg-[#064343]/[0.14]'
          : 'text-[#0F172A] font-normal hover:bg-[#F3F4F6] hover:text-black',
        className
      )}
      {...props}
    />
  );
}

export {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
};
