"use client";

// src/components/ui/DataTable.tsx
import { ReactNode, useState } from "react";
import { ChevronLeft, ChevronRight, Inbox } from "lucide-react";

export interface Column<T> {
  header: string;
  // The row index is passed too, e.g. for an S.No column: (_, index) => index + 1
  accessor: (row: T, index: number) => ReactNode;
  className?: string;
}

interface DataTableProps<T> {
  columns: Column<T>[];
  data: T[];
  keyExtractor: (row: T) => string;
  isLoading?: boolean;
  emptyMessage?: string;
  onRowClick?: (row: T) => void;
  rowClassName?: (row: T) => string;
  // Optional totals row(s). Pass <tr> elements, e.g.
  // footer={<tr><td colSpan={4}>Total</td><td>...</td></tr>}
  footer?: ReactNode;
  // Rows per page. Omit to show all rows.
  pageSize?: number;
}

export function DataTable<T>({
  columns,
  data,
  keyExtractor,
  isLoading,
  emptyMessage = "No records found",
  onRowClick,
  rowClassName,
  footer,
  pageSize,
}: DataTableProps<T>) {
  const [page, setPage] = useState(1);

  const totalPages = pageSize ? Math.max(1, Math.ceil(data.length / pageSize)) : 1;
  const currentPage = Math.min(page, totalPages); // stays valid if rows get removed
  const start = pageSize ? (currentPage - 1) * pageSize : 0;
  const visibleRows = pageSize ? data.slice(start, start + pageSize) : data;

  return (
    <div className="custom-scrollbar overflow-auto scrollbar-thin rounded-xl border border-slate-200 bg-white shadow-md print:overflow-visible print:shadow-none">
      <table className="w-full text-left text-sm ">
        <thead className="text-left">
          <tr className="border-b border-slate-200 bg-slate-100 text-nowrap print:text-wrap">
            {columns.map((column, index) => (
              <th
                key={index}
                className={`px-4 py-3 font-medium text-slate-600 ${column.className ?? ""}`}
              >
                {column.header}
              </th>
            ))}
          </tr>
        </thead>

        <tbody className="text-left">
          {isLoading ? (
            Array.from({ length: 5 }).map((_, rowIndex) => (
              <tr
                key={rowIndex}
                className="border-b border-slate-100 text-nowrap last:border-0"
              >
                {columns.map((_, colIndex) => (
                  <td key={colIndex} className="px-4 py-3.5">
                    <div className="h-4 w-full max-w-35 animate-pulse rounded bg-slate-100" />
                  </td>
                ))}
              </tr>
            ))
          ) : data.length === 0 ? (
            <tr>
              <td colSpan={columns.length} className="px-4 py-16">
                <div className="flex flex-col items-center justify-center gap-2 text-center">
                  <Inbox className="h-8 w-8 text-slate-300" />
                  <p className="text-sm text-slate-500">{emptyMessage}</p>
                </div>
              </td>
            </tr>
          ) : (
            // data.map((row, rowIndex) => {
            visibleRows.map((row, rowIndex) => {
              const extra = rowClassName?.(row) ?? "";
              return (
                <tr
                  key={keyExtractor(row)}
                  onClick={() => onRowClick?.(row)}
                  // className={`border-b border-slate-100 text-nowrap last:border-0 print:text-wrap ${rowIndex % 2 !== 0 ? "bg-gray-100/70" : ""} ${
                  className={`border-b border-slate-100 text-nowrap last:border-0 print:text-wrap ${
                    onRowClick ? "cursor-pointer" : ""
                  } ${extra || (onRowClick ? "hover:bg-slate-50" : "")}`}
                >
                  {columns.map((column, index) => (
                    <td
                      key={index}
                      className={`px-4 py-3.5 text-slate-700 ${column.className ?? ""} `}
                    >
                      {/* start + rowIndex keeps S.No continuous across pages */}
                      {column.accessor(row, start + rowIndex)}
                    </td>
                  ))}
                </tr>
              );
            })
          )}
        </tbody>

        {footer && !isLoading && (
          <tfoot className="border-t border-slate-200 bg-green-100 font-semibold text-slate-800 [&_td]:px-4 [&_td]:py-3">
            {footer}
          </tfoot>
        )}
      </table>

      {/* pagination */}
      {pageSize && data.length > pageSize && !isLoading && (
        <div className="flex items-center justify-between border-t border-slate-200 px-4 py-3 text-sm text-slate-600 print:hidden">
          <span>
            {start + 1}–{Math.min(start + pageSize, data.length)} of {data.length}
          </span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setPage(currentPage - 1)}
              disabled={currentPage === 1}
              aria-label="Previous page"
              className="cursor-pointer rounded-lg p-1.5 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronLeft size={18} />
            </button>
            <span className="px-2">
              Page {currentPage} / {totalPages}
            </span>
            <button
              type="button"
              onClick={() => setPage(currentPage + 1)}
              disabled={currentPage === totalPages}
              aria-label="Next page"
              className="cursor-pointer rounded-lg p-1.5 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronRight size={18} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// Usage:
// const columns: Column<Row>[] = [
//   { header: "S.No", accessor: (_, index) => index + 1 },
//   { header: "Amount", accessor: (row) => <Currency value={row.amount} />, className: "text-right" },
// ];
// <DataTable columns={columns} data={rows} keyExtractor={(row) => row.id} isLoading={isLoading} pageSize={10} />
