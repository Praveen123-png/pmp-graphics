// src/components/ui/Input.tsx
import { InputHTMLAttributes, forwardRef, useId } from "react";

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  helperText?: string;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, helperText, id, className = "", ...props }, ref) => {
    const generatedId = useId();
    const inputId = id ?? generatedId;
    const messageId = `${inputId}-message`;

    return (
      <div>
        {label && (
          <label
            htmlFor={inputId}
            className="mb-1.5 block text-xs font-bold text-slate-700"
          >
            {label}
          </label>
        )}

        <input
          ref={ref}
          id={inputId}
          aria-invalid={error ? true : undefined}
          aria-describedby={error || helperText ? messageId : undefined}
          className={`h-10 w-full rounded-lg border bg-white px-3 text-sm text-slate-900 outline-none transition shadow-sm focus:ring-4 ${
            error
              ? "border-red-400 focus:border-red-500 focus:ring-red-100"
              : "border-slate-300 focus:border-primary focus:ring-primary/10"
          } ${className}`}
          {...props}
        />

        {error ? (
          <p id={messageId} className="mt-1.5 text-xs text-red-600">
            {error}
          </p>
        ) : helperText ? (
          <p id={messageId} className="mt-1.5 text-xs text-slate-500">
            {helperText}
          </p>
        ) : null}
      </div>
    );
  },
);

Input.displayName = "Input";

// Usage: <Input label="Amount" type="number" error={errors.amount} value={amount} onChange={...} />
