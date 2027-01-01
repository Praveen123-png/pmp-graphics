"use client";

// src/components/quotation/QuotationHistory.tsx

import { useState } from "react";
import { Download, Pencil, Trash2, Copy, Search, FileText } from "lucide-react";

import { Button } from "@/src/components/ui/Button";
import { Input } from "@/src/components/ui/Input";
import { ConfirmDialog } from "@/src/components/ui/ConfirmDialog";
import { DataTable, type Column } from "@/src/components/ui/DataTable";

import type { SavedQuotation } from "@/src/lib/quotation-types";
import { calculateTotals, formatMoney } from "@/src/lib/calculations";
import { downloadQuotationPdf } from "@/src/lib/quotation-pdf";
import { deleteQuotation } from "@/src/lib/storage";

interface QuotationHistoryProps {
  quotations: SavedQuotation[];
  onEdit: (quotation: SavedQuotation) => void;
  onDuplicate: (quotation: SavedQuotation) => void;
  onRefresh: () => void;
}

export default function QuotationHistory({
  quotations,
  onEdit,
  onDuplicate,
  onRefresh,
}: QuotationHistoryProps) {
  const [search, setSearch] = useState("");

  const [deleteTarget, setDeleteTarget] = useState<SavedQuotation | null>(null);

  const [downloadingId, setDownloadingId] = useState("");

  const [error, setError] = useState("");

  // ---------------- SEARCH ----------------

  const query = search.trim().toLowerCase();

  const filteredQuotations = quotations.filter((quotation) =>
    [
      quotation.clientName,
      quotation.quotationNo,
      quotation.phone,
      quotation.cityPincode,
      quotation.subject,
    ].some((value) => value.toLowerCase().includes(query)),
  );

  // ---------------- DATE ----------------

  function formatDate(date: string) {
    return date.split("-").reverse().join("/");
  }

  // ---------------- DOWNLOAD ----------------

  async function handleDownload(quotation: SavedQuotation) {
    try {
      setError("");
      setDownloadingId(quotation.id);

      await downloadQuotationPdf(quotation);
    } catch (error) {
      setError(error instanceof Error ? error.message : "Unable to download quotation");
    } finally {
      setDownloadingId("");
    }
  }

  // ---------------- DELETE ----------------

  function handleDelete() {
    if (!deleteTarget) return;

    try {
      deleteQuotation(deleteTarget.id);

      setDeleteTarget(null);
      setError("");

      onRefresh();
    } catch {
      setError("Unable to delete quotation");
      setDeleteTarget(null);
    }
  }

  // ---------------- ACTION BUTTONS ----------------

  function renderActions(quotation: SavedQuotation) {
    return (
      <div className="grid grid-cols-2 gap-2 md:flex md:items-center">
        <Button
          variant="primary"
          size="sm"
          icon={Download}
          className="min-h-10"
          isLoading={downloadingId === quotation.id}
          disabled={Boolean(downloadingId)}
          onClick={() => handleDownload(quotation)}
        >
          PDF
        </Button>

        <Button
          variant="outline"
          size="sm"
          icon={Pencil}
          className="min-h-10"
          onClick={() => onEdit(quotation)}
        >
          Edit
        </Button>

        <Button
          variant="secondary"
          size="sm"
          icon={Copy}
          className="min-h-10"
          onClick={() => onDuplicate(quotation)}
        >
          Duplicate
        </Button>

        <Button
          variant="delete"
          size="sm"
          icon={Trash2}
          className="min-h-10"
          onClick={() => setDeleteTarget(quotation)}
        >
          Delete
        </Button>
      </div>
    );
  }

  // ---------------- DESKTOP TABLE ----------------

  const columns: Column<SavedQuotation>[] = [
    {
      header: "S.No",
      accessor: (_, index) => index + 1,
    },
    {
      header: "Quotation No.",
      accessor: (quotation) => (
        <span className="font-semibold text-primary-dark">{quotation.quotationNo}</span>
      ),
    },
    {
      header: "Date",
      accessor: (quotation) => formatDate(quotation.date),
    },
    {
      header: "Client Name",
      accessor: (quotation) => (
        <div>
          <p className="font-semibold text-slate-900">{quotation.clientName}</p>

          {quotation.phone && (
            <p className="mt-1 text-xs text-slate-500">{quotation.phone}</p>
          )}
        </div>
      ),
    },
    {
      header: "Products",
      accessor: (quotation) => quotation.items.length,
    },
    {
      header: "Total Amount",
      accessor: (quotation) => (
        <span className="font-bold text-slate-900">
          ₹{formatMoney(calculateTotals(quotation).total)}
        </span>
      ),
      className: "text-right",
    },
    {
      header: "Actions",
      accessor: (quotation) => renderActions(quotation),
    },
  ];

  return (
    <div className="space-y-4">
      {/* SEARCH */}

      <div className="relative">
        <Search
          size={18}
          className="absolute top-1/2 left-3 z-10 -translate-y-1/2 text-slate-400"
        />

        <Input
          type="search"
          aria-label="Search quotations"
          placeholder="Search client, quotation number, phone..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="h-12! pl-10! text-base!"
        />
      </div>

      {/* ERROR */}

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          {error}
        </div>
      )}

      {/* EMPTY STATE */}

      {filteredQuotations.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white px-5 py-16 text-center shadow-sm">
          <div className="mb-4 rounded-full bg-primary/10 p-5">
            <FileText size={36} className="text-primary" />
          </div>

          <h3 className="font-bold text-slate-800">
            {search ? "No matching quotations" : "No quotations yet"}
          </h3>

          <p className="mt-2 text-sm text-slate-500">
            {search
              ? "Try searching with another name or number."
              : "Create your first quotation to get started."}
          </p>
        </div>
      ) : (
        <>
          {/* MOBILE VIEW */}

          <div className="space-y-3 lg:hidden">
            {filteredQuotations.map((quotation) => {
              const totals = calculateTotals(quotation);

              return (
                <div
                  key={quotation.id}
                  className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="rounded-lg bg-primary/10 px-2.5 py-1 text-xs font-bold text-primary-dark">
                      {quotation.quotationNo}
                    </span>

                    <span className="text-xs font-medium text-slate-500">
                      {formatDate(quotation.date)}
                    </span>
                  </div>

                  <div>
                    <h3 className="text-base font-bold wrap-break-word text-slate-900">
                      {quotation.clientName}
                    </h3>

                    {quotation.cityPincode && (
                      <p className="mt-1 text-sm text-slate-500">
                        {quotation.cityPincode}
                      </p>
                    )}

                    {quotation.phone && (
                      <p className="mt-1 text-sm text-slate-500">{quotation.phone}</p>
                    )}
                  </div>

                  <div className="rounded-xl bg-slate-50 p-3">
                    {quotation.items.map((item, index) => (
                      <div
                        key={index}
                        className="flex justify-between gap-3 py-1.5 text-sm"
                      >
                        <span className="min-w-0 wrap-break-word text-slate-700">
                          {item.name}
                        </span>

                        <span className="shrink-0 font-medium text-slate-600">
                          {item.quantity} {item.unit}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium text-slate-500">Total</span>

                      {quotation.isGst && (
                        <span className="rounded-full bg-blue-50 px-2 py-1 text-xs font-semibold text-blue-700">
                          GST {quotation.gstRate}%
                        </span>
                      )}
                    </div>

                    <span className="text-lg font-bold text-primary-dark">
                      ₹{formatMoney(totals.total)}
                    </span>
                  </div>

                  {renderActions(quotation)}
                </div>
              );
            })}
          </div>

          {/* DESKTOP VIEW */}

          <div className="hidden lg:block">
            <DataTable
              key={query}
              columns={columns}
              data={filteredQuotations}
              keyExtractor={(quotation) => quotation.id}
              pageSize={10}
              emptyMessage="No quotations found"
            />
          </div>
        </>
      )}

      {/* DELETE CONFIRMATION */}

      {deleteTarget && (
        <ConfirmDialog
          title="Delete Quotation"
          confirmLabel="Delete"
          onConfirm={handleDelete}
          onCancel={() => setDeleteTarget(null)}
        >
          <p>Are you sure you want to delete this quotation?</p>

          <div className="rounded-xl bg-slate-100 p-4">
            <p className="font-bold text-slate-900">{deleteTarget.clientName}</p>

            <p className="mt-1 text-slate-600">{deleteTarget.quotationNo}</p>
          </div>

          <p className="text-red-600">This action cannot be undone.</p>
        </ConfirmDialog>
      )}
    </div>
  );
}
