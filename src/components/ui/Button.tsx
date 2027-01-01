// src\components\ui\Button.tsx
import { ButtonHTMLAttributes, forwardRef } from "react";
import { Loader2, type LucideIcon } from "lucide-react";

// type ButtonVariant = "primary" | "secondary" | "success" | "danger" | "delete" | "ghost";
export type ButtonVariant =
  | "primary"
  | "secondary"
  | "danger"
  | "delete"
  | "ghost"
  | "dark"
  | "outline"
  | "link"
  | "purple";

export type ButtonSize = "xs" | "sm" | "md" | "lg";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  isLoading?: boolean;
  icon?: LucideIcon;
}

// "primary" and "primary-dark" come from the theme in globals.css
export const variantStyles: Record<ButtonVariant, string> = {
  primary: "bg-primary text-white hover:bg-primary-dark",
  secondary: "border border-slate-200 bg-slate-100 text-slate-700 hover:bg-slate-200",
  // success: "bg-emerald-700 text-white hover:bg-emerald-800",
  danger: "bg-red-600 text-white hover:bg-red-700",
  // Soft red
  delete: "border border-red-200 bg-red-50 text-red-700 hover:bg-red-100",
  ghost: "bg-transparent text-slate-600 hover:bg-slate-100",
  dark: "bg-slate-900 text-white hover:bg-slate-800",
  link: "text-sm font-semibold text-blue-600 hover:underline cursor-pointer",
  outline:
    "border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 hover:border-slate-400",
  purple: "bg-violet-700 text-white hover:bg-violet-800",
};

export const sizeStyles: Record<ButtonSize, string> = {
  xs: "px-2.5 py-1.5 text-xs",
  sm: "px-3 py-2 text-sm",
  md: "px-4 py-2.5 text-sm",
  lg: "px-5 py-3 text-base",
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      variant = "primary",
      size = "md",
      isLoading,
      disabled,
      icon: Icon,
      // Defaults to "button" so a button inside a form never submits by accident.
      // Pass type="submit" on the real submit button.
      type = "button",
      className = "",
      children,
      ...props
    },
    ref,
  ) => {
    return (
      <button
        ref={ref}
        type={type}
        disabled={disabled || isLoading}
        className={`flex items-center justify-center gap-2 rounded-lg font-semibold whitespace-nowrap transition cursor-pointer disabled:cursor-not-allowed disabled:opacity-60 ${variantStyles[variant]} ${sizeStyles[size]} ${className} ${variant === "primary" && "shadow-sm"}`}
        {...props}
      >
        {isLoading ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : Icon ? (
          <Icon className="h-4 w-4" />
        ) : null}
        {children}
      </button>
    );
  },
);

Button.displayName = "Button";

// Usage: <Button type="submit" isLoading={isSaving}>Add Entry</Button>
