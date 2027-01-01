// src\components\ui\Section.tsx

import { ReactNode } from "react";

export default function Section({
  title,
  subtitle,
  children,
  className = "",
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
  className?: string;
  topDivider?: boolean;
  bottomDivider?: boolean;
}) {
  return (
    <div className={`py-4 border-t-3 border-t-gray-200 ${className}`}>
      <h3 className="mb-0 text-sm font-bold text-slate-900">{title}</h3>
      <p className="mb-3 text-xs text-slate-500">{subtitle}</p>
      <div className="grid gap-4 sm:grid-cols-2">{children}</div>
    </div>
  );
}
