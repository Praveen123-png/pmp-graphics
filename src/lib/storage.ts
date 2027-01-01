// src/lib/storage.ts

import type { QuotationInput, SavedQuotation } from "./quotation-types";

const STORAGE_KEY = "pmp-quotations";

// Get all saved quotations
export function getQuotations(): SavedQuotation[] {
  const data = localStorage.getItem(STORAGE_KEY);

  return data ? JSON.parse(data) : [];
}

// Save quotation history
function saveQuotations(quotations: SavedQuotation[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(quotations));
}

// Update the quotation counter
function updateCounter(quotationNo: string) {
  const match = quotationNo.match(/^PMP\/QTN\/(\d{4})\/(\d+)$/i);

  if (!match) return;

  const year = match[1];
  const number = Number(match[2]);

  const key = `pmp-quotation-counter-${year}`;
  const lastNumber = Number(localStorage.getItem(key) || "0");

  // Never move the counter backwards
  if (number > lastNumber) {
    localStorage.setItem(key, String(number));
  }
}

// Check whether a quotation number already exists
export function quotationNumberExists(quotationNo: string, editingId?: string) {
  const quotations = getQuotations();

  return quotations.some(
    (quotation) =>
      quotation.quotationNo.trim().toLowerCase() === quotationNo.trim().toLowerCase() &&
      quotation.id !== editingId,
  );
}

// Create or edit a quotation
export function saveQuotation(form: QuotationInput, editingId?: string): SavedQuotation {
  const quotations = getQuotations();

  const quotationNo = form.quotationNo.trim();

  if (!quotationNo) {
    throw new Error("Enter a quotation number");
  }

  if (quotationNumberExists(quotationNo, editingId)) {
    throw new Error("Quotation number already exists");
  }

  const now = new Date().toISOString();

  // Edit existing quotation
  if (editingId) {
    const index = quotations.findIndex((quotation) => quotation.id === editingId);

    if (index === -1) {
      throw new Error("Quotation not found");
    }

    const updatedQuotation: SavedQuotation = {
      ...form,
      quotationNo,
      id: editingId,
      createdAt: quotations[index].createdAt,
      updatedAt: now,
    };

    quotations[index] = updatedQuotation;

    saveQuotations(quotations);
    updateCounter(quotationNo);

    return updatedQuotation;
  }

  // Create new quotation
  const newQuotation: SavedQuotation = {
    ...form,
    quotationNo,
    id: crypto.randomUUID(),
    createdAt: now,
    updatedAt: now,
  };

  quotations.unshift(newQuotation);

  saveQuotations(quotations);
  updateCounter(quotationNo);

  return newQuotation;
}

// Delete a quotation
export function deleteQuotation(id: string) {
  const quotations = getQuotations();

  const remaining = quotations.filter((quotation) => quotation.id !== id);

  saveQuotations(remaining);
}

// Download quotation history as a JSON backup
export function exportBackup() {
  const quotations = getQuotations();

  const counters: Record<string, string> = {};

  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);

    if (key?.startsWith("pmp-quotation-counter-")) {
      counters[key] = localStorage.getItem(key) || "0";
    }
  }

  const backup = {
    quotations,
    counters,
    exportedAt: new Date().toISOString(),
  };

  const blob = new Blob([JSON.stringify(backup, null, 2)], {
    type: "application/json",
  });

  const url = URL.createObjectURL(blob);

  const link = document.createElement("a");

  link.href = url;
  link.download = `PMP-Backup-${new Date().toISOString().slice(0, 10)}.json`;

  link.click();

  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
