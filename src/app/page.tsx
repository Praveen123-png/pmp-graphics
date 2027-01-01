"use client";

// src/app/page.tsx

import { useEffect, useState } from "react";
import Image from "next/image";

import { Plus, ArrowLeft, DatabaseBackup, Loader2, CheckCircle2, X } from "lucide-react";

import { Button } from "@/src/components/ui/Button";
import { ConfirmDialog } from "@/src/components/ui/ConfirmDialog";

import QuotationForm from "@/src/components/quotation/QuotationForm";
import QuotationHistory from "@/src/components/quotation/QuotationHistory";

import {
  emptyQuotation,
  type QuotationInput,
  type SavedQuotation,
} from "@/src/lib/quotation-types";

import { getQuotations, exportBackup } from "@/src/lib/storage";

export default function Home() {
  const [quotations, setQuotations] = useState<SavedQuotation[]>([]);

  const [formData, setFormData] = useState<QuotationInput | null>(null);

  const [editingId, setEditingId] = useState<string>();

  const [isLoading, setIsLoading] = useState(true);

  const [showCancelDialog, setShowCancelDialog] = useState(false);

  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");

  // ---------------- LOAD QUOTATIONS ----------------

  function loadQuotations() {
    try {
      setQuotations(getQuotations());
      setError("");
    } catch {
      setError("Unable to load saved quotations.");
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    const timer = window.setTimeout(loadQuotations, 0);

    return () => window.clearTimeout(timer);
  }, []);

  // ---------------- NEW QUOTATION ----------------

  function handleNewQuotation() {
    try {
      setFormData(emptyQuotation());
      setEditingId(undefined);

      setSuccess("");
      setError("");

      window.scrollTo({ top: 0 });
    } catch {
      setError("Unable to access browser storage.");
    }
  }

  // ---------------- EDIT QUOTATION ----------------

  function handleEdit(quotation: SavedQuotation) {
    setFormData(quotation);
    setEditingId(quotation.id);

    setSuccess("");
    setError("");

    window.scrollTo({ top: 0 });
  }

  // ---------------- DUPLICATE QUOTATION ----------------

  function handleDuplicate(quotation: SavedQuotation) {
    try {
      const newQuotation = emptyQuotation();

      setFormData({
        ...quotation,
        quotationNo: newQuotation.quotationNo,
        date: newQuotation.date,
      });

      setEditingId(undefined);

      setSuccess("");
      setError("");

      window.scrollTo({ top: 0 });
    } catch {
      setError("Unable to duplicate quotation.");
    }
  }

  // ---------------- SAVE SUCCESS ----------------

  function handleSaved(quotation: SavedQuotation) {
    setSuccess(
      editingId
        ? `${quotation.quotationNo} updated successfully.`
        : `${quotation.quotationNo} created successfully.`,
    );

    setFormData(null);
    setEditingId(undefined);

    loadQuotations();

    window.scrollTo({ top: 0 });
  }

  // ---------------- CANCEL ----------------

  function handleCancel() {
    setShowCancelDialog(false);

    setFormData(null);
    setEditingId(undefined);

    setError("");

    window.scrollTo({ top: 0 });
  }

  // ---------------- BACKUP ----------------

  function handleBackup() {
    try {
      exportBackup();

      setSuccess("Backup download started.");
      setError("");
    } catch {
      setError("Unable to export backup.");
    }
  }

  return (
    <main className="min-h-screen bg-slate-50">
      {/* HEADER */}

      <header className="border-b border-slate-200 bg-white shadow-sm">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-4 sm:px-6">
          <Image
            src="/logo.webp"
            alt="PMP Graphics"
            width={110}
            height={51}
            priority
            className="h-auto w-24 sm:w-28"
          />

          {!formData && (
            <Button
              variant="outline"
              icon={DatabaseBackup}
              size="sm"
              className="min-h-11"
              disabled={isLoading || quotations.length === 0}
              onClick={handleBackup}
            >
              Backup
            </Button>
          )}

          {formData && (
            <Button
              variant="outline"
              icon={ArrowLeft}
              size="sm"
              className="min-h-11"
              onClick={() => setShowCancelDialog(true)}
            >
              Back
            </Button>
          )}
        </div>
      </header>

      {/* CONTENT */}

      <div
        className={`mx-auto px-4 py-5 sm:px-6 sm:py-8 ${
          formData ? "max-w-3xl" : "max-w-7xl"
        }`}
      >
        {/* SUCCESS MESSAGE */}

        {success && (
          <div
            role="status"
            className="mb-5 flex items-center justify-between gap-3 rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-800"
          >
            <div className="flex items-center gap-2">
              <CheckCircle2 size={20} className="shrink-0" />

              <span>{success}</span>
            </div>

            <button
              type="button"
              aria-label="Close message"
              className="cursor-pointer p-1"
              onClick={() => setSuccess("")}
            >
              <X size={18} />
            </button>
          </div>
        )}

        {/* ERROR MESSAGE */}

        {error && (
          <div
            role="alert"
            className="mb-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
          >
            {error}
          </div>
        )}

        {/* LOADING */}

        {isLoading ? (
          <div className="flex min-h-64 items-center justify-center">
            <Loader2 size={32} className="animate-spin text-primary" />
          </div>
        ) : formData ? (
          <>
            {/* QUOTATION FORM */}

            <div className="mb-5">
              <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                {editingId ? "Edit Quotation" : "New Quotation"}
              </h1>

              <p className="mt-1 text-sm text-slate-500">
                {editingId
                  ? "Update the quotation details and download the revised PDF."
                  : "Enter the client and product details to generate a quotation."}
              </p>
            </div>

            <QuotationForm
              initialData={formData}
              editingId={editingId}
              onSaved={handleSaved}
              onCancel={() => setShowCancelDialog(true)}
            />
          </>
        ) : (
          <>
            {/* QUOTATION HISTORY */}

            <div className="mb-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                  Quotations
                </h1>

                <p className="mt-1 text-sm text-slate-500">
                  {quotations.length} saved{" "}
                  {quotations.length === 1 ? "quotation" : "quotations"}
                </p>
              </div>

              <Button
                variant="primary"
                icon={Plus}
                size="lg"
                className="min-h-12 w-full sm:w-auto"
                onClick={handleNewQuotation}
              >
                New Quotation
              </Button>
            </div>

            <QuotationHistory
              quotations={quotations}
              onEdit={handleEdit}
              onDuplicate={handleDuplicate}
              onRefresh={loadQuotations}
            />

            <p className="mt-6 text-center text-xs leading-5 text-slate-400">
              Quotations are stored on this device.
              <br />
              Download a backup regularly to avoid losing your data.
            </p>
          </>
        )}
      </div>

      {/* CANCEL CONFIRMATION */}

      {showCancelDialog && (
        <ConfirmDialog
          title="Discard Changes?"
          confirmLabel="Discard"
          onConfirm={handleCancel}
          onCancel={() => setShowCancelDialog(false)}
        >
          <p>Your unsaved changes will be lost. Are you sure you want to go back?</p>
        </ConfirmDialog>
      )}
    </main>
  );
}
