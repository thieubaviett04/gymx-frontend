import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"

/**
 * Component Badge theo chuẩn GymX Design System (Figma Node 1437:1446)
 * - active: #06D7A0 (Hoạt động)
 * - inactive: #FDAD73 (Chưa có dữ liệu / Chưa kích hoạt)
 * - discontinued / locked: #F37277 (Đang khóa / Ngừng kinh doanh)
 * - processing: #4BC9F0 (Đang xử lý)
 * - planning: #5B70B3 (Lên kế hoạch)
 */
const badgeVariants = cva(
  "inline-flex items-center justify-center max-w-full overflow-hidden whitespace-nowrap rounded-[6px] px-2.5 py-[3px] min-[1680px]:px-3 min-[1680px]:py-[5px] text-[12px] min-[1680px]:text-[13px] leading-[17px] min-[1680px]:leading-[18px] font-normal transition-colors select-none focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2",
  {
    variants: {
      variant: {
        default:
          "border-transparent bg-primary text-primary-foreground font-semibold shadow-sm hover:bg-primary-hover",
        secondary:
          "border-transparent bg-secondary text-secondary-foreground hover:bg-secondary/90",
        accent:
          "border-transparent bg-primary-light text-primary-foreground",
        teal:
          "border-transparent bg-secondary-light text-secondary-dark font-medium",
        destructive:
          "border-transparent bg-[#F37277] text-white",
        outline: "text-foreground border border-border",
        success:
          "border-transparent bg-[#06D7A0] text-white",
        warning:
          "border-transparent bg-[#FDAD73] text-white",
        muted:
          "border-transparent bg-muted text-muted-foreground",
        // Chuẩn GymX Figma Node 1437:1446
        active:
          "border-transparent bg-[#06D7A0] text-white",
        inactive:
          "border-transparent bg-[#FDAD73] text-white",
        discontinued:
          "border-transparent bg-[#F37277] text-white",
        locked:
          "border-transparent bg-[#F37277] text-white",
        processing:
          "border-transparent bg-[#4BC9F0] text-white",
        planning:
          "border-transparent bg-[#5B70B3] text-white",
        upcoming:
          "border-transparent bg-[#64748B] text-white",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
)

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, children, title, ...props }: BadgeProps) {
  const isPlainText =
    typeof children === "string" ||
    typeof children === "number" ||
    (Array.isArray(children) &&
      children.every(
        (c) => typeof c === "string" || typeof c === "number" || c == null || typeof c === "boolean"
      ))

  const textTitle =
    title ?? (isPlainText ? React.Children.toArray(children).join("") : undefined)

  return (
    <div
      title={textTitle}
      className={cn(badgeVariants({ variant }), className)}
      {...props}
    >
      {isPlainText ? (
        <span className="truncate min-w-0 flex-1">{children}</span>
      ) : (
        React.Children.map(children, (child) =>
          typeof child === "string" || typeof child === "number" ? (
            <span className="truncate min-w-0 flex-1">{child}</span>
          ) : (
            child
          )
        )
      )}
    </div>
  )
}

const statusDotToneMap: Record<string, { dot: string; text: string }> = {
  active: { dot: "bg-[#064343]", text: "text-[#064343]" },
  success: { dot: "bg-[#064343]", text: "text-[#064343]" },
  processing: { dot: "bg-[#0284C7]", text: "text-[#0284C7]" },
  warning: { dot: "bg-[#D97706]", text: "text-[#D97706]" },
  upcoming: { dot: "bg-[#F97316]", text: "text-[#F97316]" },
  planning: { dot: "bg-[#7C3AED]", text: "text-[#7C3AED]" },
  destructive: { dot: "bg-[#DC2626]", text: "text-[#DC2626]" },
  discontinued: { dot: "bg-[#DC2626]", text: "text-[#DC2626]" },
  locked: { dot: "bg-[#DC2626]", text: "text-[#DC2626]" },
  inactive: { dot: "bg-[#F97316]", text: "text-[#F97316]" },
  muted: { dot: "bg-[#64748B]", text: "text-[#64748B]" },
  secondary: { dot: "bg-[#64748B]", text: "text-[#64748B]" },
  default: { dot: "bg-[#064343]", text: "text-[#064343]" },
}

export interface StatusDotProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: keyof typeof statusDotToneMap | string
}

function StatusDot({
  className,
  variant = "default",
  children,
  title,
  ...props
}: StatusDotProps) {
  const tone = statusDotToneMap[variant] || statusDotToneMap.default
  const isPlainText =
    typeof children === "string" ||
    typeof children === "number" ||
    (Array.isArray(children) &&
      children.every(
        (c) => typeof c === "string" || typeof c === "number" || c == null || typeof c === "boolean"
      ))
  const textTitle =
    title ?? (isPlainText ? React.Children.toArray(children).join("") : undefined)

  return (
    <span
      title={textTitle}
      className={cn(
        "inline-flex items-center gap-2 max-w-full min-w-0 overflow-hidden text-[12.5px] min-[1680px]:text-[14px] font-medium leading-5 select-none",
        tone.text,
        className
      )}
      {...props}
    >
      <span className={cn("w-2 h-2 min-[1680px]:w-2.5 min-[1680px]:h-2.5 rounded-full shrink-0", tone.dot)} />
      <span className="truncate min-w-0">{children}</span>
    </span>
  )
}

export { Badge, StatusDot, badgeVariants }
