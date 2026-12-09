import * as React from "react"
import { ChevronRight, MoreHorizontal } from "lucide-react"
import { Link } from "@/i18n/routing"
import { cn } from "@/lib/utils"

export interface BreadcrumbProps extends React.ComponentPropsWithoutRef<"nav"> {
  separator?: React.ReactNode
}

const Breadcrumb = React.forwardRef<HTMLElement, BreadcrumbProps>(
  ({ ...props }, ref) => <nav ref={ref} aria-label="breadcrumb" {...props} />
)
Breadcrumb.displayName = "Breadcrumb"

const BreadcrumbList = React.forwardRef<
  HTMLOListElement,
  React.ComponentPropsWithoutRef<"ol">
>(({ className, ...props }, ref) => (
  <ol
    ref={ref}
    className={cn(
      "flex flex-wrap items-center gap-0.5 break-words text-[14px] leading-[24px] font-normal text-[#525252]",
      className
    )}
    {...props}
  />
))
BreadcrumbList.displayName = "BreadcrumbList"

const BreadcrumbItem = React.forwardRef<
  HTMLLIElement,
  React.ComponentPropsWithoutRef<"li">
>(({ className, ...props }, ref) => (
  <li
    ref={ref}
    className={cn("inline-flex items-center gap-1.5", className)}
    {...props}
  />
))
BreadcrumbItem.displayName = "BreadcrumbItem"

export interface BreadcrumbLinkProps
  extends React.ComponentPropsWithoutRef<typeof Link> {
  asChild?: boolean
}

const BreadcrumbLink = React.forwardRef<
  HTMLAnchorElement,
  BreadcrumbLinkProps
>(({ className, href, ...props }, ref) => {
  return (
    <Link
      ref={ref}
      href={href}
      className={cn(
        "transition-colors hover:text-[#0A0A0A] text-[#525252] font-normal",
        className
      )}
      {...props}
    />
  )
})
BreadcrumbLink.displayName = "BreadcrumbLink"

const BreadcrumbPage = React.forwardRef<
  HTMLSpanElement,
  React.ComponentPropsWithoutRef<"span">
>(({ className, ...props }, ref) => (
  <span
    ref={ref}
    role="link"
    aria-disabled="true"
    aria-current="page"
    className={cn("font-normal text-[#0A0A0A]", className)}
    {...props}
  />
))
BreadcrumbPage.displayName = "BreadcrumbPage"

const BreadcrumbSeparator = ({
  children,
  className,
  ...props
}: React.ComponentProps<"li">) => (
  <li
    role="presentation"
    aria-hidden="true"
    className={cn(
      "flex h-7 w-7 items-center justify-center shrink-0 text-[#525252] [&>svg]:size-4",
      className
    )}
    {...props}
  >
    {children ?? <ChevronRight className="w-4 h-4 stroke-[1.6]" />}
  </li>
)
BreadcrumbSeparator.displayName = "BreadcrumbSeparator"

const BreadcrumbEllipsis = ({
  className,
  ...props
}: React.ComponentProps<"span">) => (
  <span
    role="presentation"
    aria-hidden="true"
    className={cn("flex h-7 w-7 items-center justify-center text-[#525252]", className)}
    {...props}
  >
    <MoreHorizontal className="h-4 w-4" />
    <span className="sr-only">More</span>
  </span>
)
BreadcrumbEllipsis.displayName = "BreadcrumbElipssis"

export interface BreadcrumbItemData {
  label: string
  href?: string
}

export interface BreadcrumbsProps extends React.ComponentPropsWithoutRef<"nav"> {
  items: BreadcrumbItemData[]
  maxItems?: number
}

/**
 * Reusable helper component to render a full breadcrumb list from an array of items.
 * Last item is automatically rendered as the active page.
 */
export function Breadcrumbs({ items, maxItems, className, ...props }: BreadcrumbsProps) {
  if (!items || items.length === 0) return null

  const shouldCollapse = Boolean(maxItems && maxItems >= 3 && items.length > maxItems)
  const visibleItems: Array<BreadcrumbItemData | { isEllipsis: true }> = shouldCollapse
    ? [items[0], { isEllipsis: true }, ...items.slice(-(maxItems! - 1))]
    : items

  return (
    <Breadcrumb className={className} {...props}>
      <BreadcrumbList>
        {visibleItems.map((entry, index) => {
          const isLast = index === visibleItems.length - 1

          if ("isEllipsis" in entry) {
            return (
              <React.Fragment key={`ellipsis-${index}`}>
                <BreadcrumbItem>
                  <BreadcrumbEllipsis />
                </BreadcrumbItem>
                <BreadcrumbSeparator />
              </React.Fragment>
            )
          }

          return (
            <React.Fragment key={`${entry.label}-${index}`}>
              <BreadcrumbItem>
                {isLast || !entry.href ? (
                  <BreadcrumbPage>{entry.label}</BreadcrumbPage>
                ) : (
                  <BreadcrumbLink href={entry.href}>{entry.label}</BreadcrumbLink>
                )}
              </BreadcrumbItem>
              {!isLast && <BreadcrumbSeparator />}
            </React.Fragment>
          )
        })}
      </BreadcrumbList>
    </Breadcrumb>
  )
}

export {
  Breadcrumb,
  BreadcrumbList,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbPage,
  BreadcrumbSeparator,
  BreadcrumbEllipsis,
}
