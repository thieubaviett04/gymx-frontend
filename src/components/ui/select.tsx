"use client"

import * as React from "react"
import * as SelectPrimitive from "@radix-ui/react-select"
import { Check, ChevronDown, ChevronUp, X } from "lucide-react"

import { cn } from "@/lib/utils"

interface SelectClearContextValue {
  canClear: boolean
  onClear: () => void
}

const SelectClearContext = React.createContext<SelectClearContextValue>({
  canClear: false,
  onClear: () => {},
})

function collectSelectItemValues(node: React.ReactNode, out: Set<string>) {
  React.Children.forEach(node, (child) => {
    if (!React.isValidElement(child)) return
    const props = child.props as { value?: unknown; children?: React.ReactNode }
    const type = child.type as { displayName?: string } | string
    const isItem =
      type === SelectItem ||
      type === SelectPrimitive.Item ||
      (typeof type !== "string" && type?.displayName === SelectPrimitive.Item.displayName)
    if (isItem && typeof props.value === "string") {
      out.add(props.value)
    }
    if (props.children !== undefined && props.children !== null) {
      collectSelectItemValues(props.children, out)
    }
  })
}

export interface SelectProps
  extends React.ComponentPropsWithoutRef<typeof SelectPrimitive.Root> {
  allowClear?: boolean
  clearValue?: string
}

const Select: React.FC<SelectProps> = ({
  allowClear = true,
  clearValue,
  children,
  onValueChange,
  onOpenChange,
  disabled,
  ...props
}) => {
  const isControlled = "value" in props
  const normalizedValue = isControlled ? (props.value ?? "") : undefined

  const resolvedClearValue = React.useMemo(() => {
    if (clearValue !== undefined) return clearValue
    const itemValues = new Set<string>()
    collectSelectItemValues(children, itemValues)
    if (itemValues.has("ALL")) return "ALL"
    if (itemValues.has("all")) return "all"
    if (itemValues.has("NONE")) return "NONE"
    return ""
  }, [clearValue, children])

  const canClear = Boolean(
    allowClear &&
      !disabled &&
      onValueChange &&
      isControlled &&
      normalizedValue !== undefined &&
      normalizedValue !== "" &&
      normalizedValue !== resolvedClearValue
  )

  const handleClear = React.useCallback(() => {
    if (!onValueChange || disabled) return
    onValueChange(resolvedClearValue)
  }, [onValueChange, disabled, resolvedClearValue])

  const handleOpenChange = React.useCallback(
    (open: boolean) => {
      onOpenChange?.(open)
      if (!open && typeof window !== "undefined") {
        window.requestAnimationFrame(() => {
          const active = document.activeElement
          if (
            active instanceof HTMLElement &&
            active.getAttribute("role") === "combobox"
          ) {
            active.blur()
          }
        })
      }
    },
    [onOpenChange]
  )

  const contextValue = React.useMemo(
    () => ({ canClear, onClear: handleClear }),
    [canClear, handleClear]
  )

  return (
    <SelectClearContext.Provider value={contextValue}>
      <SelectPrimitive.Root
        {...props}
        {...(isControlled ? { value: normalizedValue } : {})}
        disabled={disabled}
        onOpenChange={handleOpenChange}
        onValueChange={onValueChange}
      >
        {children}
      </SelectPrimitive.Root>
    </SelectClearContext.Provider>
  )
}

const SelectGroup = SelectPrimitive.Group

const SelectValue = SelectPrimitive.Value

const SelectTrigger = React.forwardRef<
  React.ElementRef<typeof SelectPrimitive.Trigger>,
  React.ComponentPropsWithoutRef<typeof SelectPrimitive.Trigger>
>(({ className, children, ...props }, ref) => {
  const { canClear, onClear } = React.useContext(SelectClearContext)
  const showClear = canClear && !props.disabled
  const internalRef = React.useRef<HTMLButtonElement | null>(null)

  const setRefs = React.useCallback(
    (node: HTMLButtonElement | null) => {
      internalRef.current = node
      if (typeof ref === "function") {
        ref(node)
      } else if (ref) {
        ;(ref as React.MutableRefObject<HTMLButtonElement | null>).current = node
      }
    },
    [ref]
  )

  return (
    <SelectPrimitive.Trigger
      ref={setRefs}
      className={cn(
        "flex h-[44px] w-full min-w-0 overflow-hidden items-center justify-between gap-2 rounded-[8px] border border-[#E2E8F0] bg-white px-3.5 py-2 text-[14px] text-[#2F3D50] shadow-none transition-all placeholder:text-[#9EA5C0] hover:border-[#CBD5E1] focus:outline-none focus-visible:border-[#064343] focus-visible:ring-1 focus-visible:ring-[#064343] data-[state=open]:border-[#064343] data-[state=open]:ring-1 data-[state=open]:ring-[#064343] disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer [&>span]:truncate [&>span]:min-w-0 [&>span]:text-left",
        className
      )}
      {...props}
    >
      {children}
      <div className="flex items-center gap-1 shrink-0">
        {showClear && (
          <span
            role="button"
            tabIndex={-1}
            aria-label="Xóa lựa chọn"
            title="Xóa lựa chọn"
            onPointerDown={(e) => {
              e.preventDefault()
              e.stopPropagation()
            }}
            onMouseDown={(e) => {
              e.preventDefault()
              e.stopPropagation()
            }}
            onClick={(e) => {
              e.preventDefault()
              e.stopPropagation()
              onClear()
              internalRef.current?.blur()
            }}
            className="w-5 h-5 rounded-[6px] inline-flex items-center justify-center text-[#94A3B8] hover:bg-[#FEE2E2]/80 hover:text-[#EE0033] transition-colors cursor-pointer"
          >
            <X className="w-3.5 h-3.5 stroke-[2.2]" />
          </span>
        )}
        <SelectPrimitive.Icon asChild>
          <ChevronDown className="w-5 h-5 text-[#064343] transition-transform duration-200 shrink-0 stroke-[2.2]" />
        </SelectPrimitive.Icon>
      </div>
    </SelectPrimitive.Trigger>
  )
})
SelectTrigger.displayName = SelectPrimitive.Trigger.displayName

const SelectScrollUpButton = React.forwardRef<
  React.ElementRef<typeof SelectPrimitive.ScrollUpButton>,
  React.ComponentPropsWithoutRef<typeof SelectPrimitive.ScrollUpButton>
>(({ className, ...props }, ref) => (
  <SelectPrimitive.ScrollUpButton
    ref={ref}
    className={cn(
      "flex cursor-default items-center justify-center py-1",
      className
    )}
    {...props}
  >
    <ChevronUp className="w-4 h-4 text-[#64748B]" />
  </SelectPrimitive.ScrollUpButton>
))
SelectScrollUpButton.displayName = SelectPrimitive.ScrollUpButton.displayName

const SelectScrollDownButton = React.forwardRef<
  React.ElementRef<typeof SelectPrimitive.ScrollDownButton>,
  React.ComponentPropsWithoutRef<typeof SelectPrimitive.ScrollDownButton>
>(({ className, ...props }, ref) => (
  <SelectPrimitive.ScrollDownButton
    ref={ref}
    className={cn(
      "flex cursor-default items-center justify-center py-1",
      className
    )}
    {...props}
  >
    <ChevronDown className="w-4 h-4 text-[#64748B]" />
  </SelectPrimitive.ScrollDownButton>
))
SelectScrollDownButton.displayName =
  SelectPrimitive.ScrollDownButton.displayName

const SelectContent = React.forwardRef<
  React.ElementRef<typeof SelectPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof SelectPrimitive.Content>
>(({ className, children, position = "popper", sideOffset = 8, onCloseAutoFocus, ...props }, ref) => (
  <SelectPrimitive.Portal>
    <SelectPrimitive.Content
      ref={ref}
      sideOffset={sideOffset}
      onCloseAutoFocus={(e) => {
        e.preventDefault()
        onCloseAutoFocus?.(e)
      }}
      className={cn(
        "relative z-50 max-h-96 min-w-[var(--radix-select-trigger-width)] overflow-hidden rounded-[10px] border border-[#E2E8F0] bg-white p-1.5 text-[#0A0A0A] shadow-[0px_10px_30px_rgba(0,0,0,0.12)] data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2",
        position === "popper" &&
          "data-[side=bottom]:translate-y-1.5 data-[side=left]:-translate-x-1.5 data-[side=right]:translate-x-1.5 data-[side=top]:-translate-y-1.5",
        className
      )}
      position={position}
      {...props}
    >
      <SelectScrollUpButton />
      <SelectPrimitive.Viewport
        className={cn(
          "p-1 space-y-1",
          position === "popper" && "w-full"
        )}
      >
        {children}
      </SelectPrimitive.Viewport>
      <SelectScrollDownButton />
    </SelectPrimitive.Content>
  </SelectPrimitive.Portal>
))
SelectContent.displayName = SelectPrimitive.Content.displayName

const SelectLabel = React.forwardRef<
  React.ElementRef<typeof SelectPrimitive.Label>,
  React.ComponentPropsWithoutRef<typeof SelectPrimitive.Label>
>(({ className, ...props }, ref) => (
  <SelectPrimitive.Label
    ref={ref}
    className={cn("px-2 py-1.5 text-xs font-semibold text-[#64748B]", className)}
    {...props}
  />
))
SelectLabel.displayName = SelectPrimitive.Label.displayName

const SelectItem = React.forwardRef<
  React.ElementRef<typeof SelectPrimitive.Item>,
  React.ComponentPropsWithoutRef<typeof SelectPrimitive.Item>
>(({ className, children, ...props }, ref) => (
  <SelectPrimitive.Item
    ref={ref}
    className={cn(
      "relative flex w-full cursor-pointer select-none items-center justify-between gap-3 rounded-[6px] px-3.5 py-2.5 text-[14px] leading-5 text-[#202939] outline-none transition-colors hover:bg-[#F8FAFC] focus:bg-[#F0FDF4] focus:text-[#064343] data-[disabled]:pointer-events-none data-[disabled]:opacity-50 data-[state=checked]:bg-[#064343]/10 data-[state=checked]:text-[#064343] data-[state=checked]:font-medium",
      className
    )}
    {...props}
  >
    <SelectPrimitive.ItemText>{children}</SelectPrimitive.ItemText>
    <SelectPrimitive.ItemIndicator>
      <Check className="w-4 h-4 text-[#064343] shrink-0 stroke-[2.5]" />
    </SelectPrimitive.ItemIndicator>
  </SelectPrimitive.Item>
))
SelectItem.displayName = SelectPrimitive.Item.displayName

const SelectSeparator = React.forwardRef<
  React.ElementRef<typeof SelectPrimitive.Separator>,
  React.ComponentPropsWithoutRef<typeof SelectPrimitive.Separator>
>(({ className, ...props }, ref) => (
  <SelectPrimitive.Separator
    ref={ref}
    className={cn("-mx-1 my-1 h-px bg-[#E5E5E5]", className)}
    {...props}
  />
))
SelectSeparator.displayName = SelectPrimitive.Separator.displayName

export {
  Select,
  SelectGroup,
  SelectValue,
  SelectTrigger,
  SelectContent,
  SelectLabel,
  SelectItem,
  SelectSeparator,
  SelectScrollUpButton,
  SelectScrollDownButton,
}
