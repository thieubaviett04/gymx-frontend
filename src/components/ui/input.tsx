import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { Eye, EyeOff } from "lucide-react"

import { cn } from "@/lib/utils"
import { NumberStepper } from "./number-stepper"

const inputVariants = cva(
  "w-full rounded-[8px] text-[#202939] placeholder:text-[#697586] placeholder:font-normal font-normal text-sm transition-colors duration-150 outline-none truncate text-ellipsis file:border-0 file:bg-transparent file:text-sm file:font-medium disabled:cursor-not-allowed disabled:opacity-50 disabled:bg-muted",
  {
    variants: {
      inputSize: {
        default: "h-11 px-3.5 py-2.5",
        sm: "h-9 px-3 py-1.5 text-xs",
        lg: "h-12 px-4 py-3 text-base",
      },
      hasError: {
        true: "!border !border-[#EE464C] !bg-[#FFF5F5] focus:!border-[#EE464C] focus:!ring-0 shadow-none",
        false:
          "border border-slate-200 bg-slate-50 hover:border-slate-300 focus:bg-white focus:border-[#064343] focus:ring-0 shadow-none",
      },
    },
    defaultVariants: {
      inputSize: "default",
      hasError: false,
    },
  }
)

export interface InputProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "size">,
    VariantProps<typeof inputVariants> {
  label?: React.ReactNode
  error?: string
  hasError?: boolean
  helperText?: string
  leftIcon?: React.ReactNode
  rightIcon?: React.ReactNode
  showPasswordToggle?: boolean
  hideStepper?: boolean
  containerClassName?: string
  labelClassName?: string
}

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  (
    {
      className,
      containerClassName,
      labelClassName,
      type = "text",
      inputSize = "default",
      label,
      error,
      hasError,
      helperText,
      leftIcon,
      rightIcon,
      showPasswordToggle = false,
      hideStepper = false,
      required,
      id,
      disabled,
      ...props
    },
    ref
  ) => {
    const generatedId = React.useId()
    const inputId = id || generatedId
    const localInputRef = React.useRef<HTMLInputElement | null>(null)
    const setRefs = React.useCallback(
      (node: HTMLInputElement | null) => {
        localInputRef.current = node
        if (typeof ref === "function") {
          ref(node)
        } else if (ref) {
          ref.current = node
        }
      },
      [ref]
    )
    const isPassword = type === "password"
    const isNumberStepper = type === "number" && !hideStepper && !rightIcon
    const [passwordVisible, setPasswordVisible] = React.useState(false)

    const actualType = isPassword ? (passwordVisible ? "text" : "password") : type
    const shouldShowToggle = isPassword && (showPasswordToggle || showPasswordToggle === undefined)

    const isError = Boolean(error || hasError)

    return (
      <div className={cn("flex flex-col gap-1.5 w-full", containerClassName)}>
        {label && (
          <label
            htmlFor={inputId}
            className={cn(
              "text-sm font-medium leading-none select-none transition-colors text-[#202939]",
              labelClassName
            )}
          >
            {label}
            {required && <span className="ml-1 text-[#EE0033]">*</span>}
          </label>
        )}

        <div className="relative flex items-center w-full">
          {leftIcon && (
            <div className="absolute left-3.5 flex items-center pointer-events-none text-muted-foreground [&_svg]:size-4">
              {leftIcon}
            </div>
          )}

          <input
            id={inputId}
            ref={setRefs}
            type={actualType}
            disabled={disabled}
            required={required}
            className={cn(
              inputVariants({ inputSize, hasError: isError }),
              leftIcon && "pl-10",
              (rightIcon || shouldShowToggle || isNumberStepper) && "pr-10",
              isNumberStepper &&
                "[appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none",
              className
            )}
            {...props}
          />

          {shouldShowToggle ? (
            <button
              type="button"
              tabIndex={-1}
              onClick={() => setPasswordVisible((prev) => !prev)}
              aria-label={passwordVisible ? "Hide password" : "Show password"}
              className="absolute right-3.5 p-0.5 text-muted-foreground hover:text-foreground transition-colors focus:outline-none"
            >
              {passwordVisible ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
            </button>
          ) : isNumberStepper ? (
            <NumberStepper
              targetRef={localInputRef}
              disabled={disabled || props.readOnly}
              className="absolute right-2"
            />
          ) : (
            rightIcon && (
              <div className="absolute right-3.5 flex items-center text-[#525252] [&_svg]:size-4">
                {rightIcon}
              </div>
            )
          )}
        </div>

        {error ? (
          <p className="text-[11.5px] min-[1680px]:text-[12px] font-normal text-[#EE464C] leading-snug flex items-center gap-1 mt-0.5">
            {error}
          </p>
        ) : helperText ? (
          <p className="text-xs font-normal text-muted-foreground leading-tight mt-0.5">
            {helperText}
          </p>
        ) : null}
      </div>
    )
  }
)

Input.displayName = "Input"

export { Input, inputVariants }
