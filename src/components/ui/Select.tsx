// src/components/ui/Select.tsx
import { SelectHTMLAttributes, forwardRef, useId } from "react";

interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
  helperText?: string;
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(
  ({ label, error, helperText, id, className = "", children, ...props }, ref) => {
    const generatedId = useId();
    const selectId = id ?? generatedId;
    const messageId = `${selectId}-message`;

    return (
      <div>
        {label && (
          <label
            htmlFor={selectId}
            className="mb-1.5 block text-xs font-bold text-slate-700"
          >
            {label}
          </label>
        )}

        <select
          ref={ref}
          id={selectId}
          aria-invalid={error ? true : undefined}
          aria-describedby={error || helperText ? messageId : undefined}
          className={`custom-select space-y-1 h-10 w-full shadow-sm cursor-pointer rounded-lg border bg-white px-3 text-sm text-slate-900 outline-none transition focus:ring-4 ${
            error
              ? "border-red-400 focus:border-red-500 focus:ring-red-100"
              : "border-slate-300 focus:border-primary focus:ring-primary/10"
          } ${className}`}
          {...props}
        >
          {children}
        </select>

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

Select.displayName = "Select";

// Usage:
{
  /* <Select label="Payment Mode" value={mode} onChange={...}>
  <option value="CASH">Cash</option>
</Select> */
}
