"use client";

// src\components\quotation\QuotationForm.tsx

import { useState, type FormEvent } from "react";
import { Plus, Trash2, Download, Eye, RotateCcw, X } from "lucide-react";

import { Button } from "@/src/components/ui/Button";
import { Input } from "@/src/components/ui/Input";
import { Select } from "@/src/components/ui/Select";
import Section from "@/src/components/ui/Section";

import {
  emptyItem,
  getNextQuotationNo,
  type QuotationInput,
  type QuotationItem,
  type SavedQuotation,
} from "@/src/lib/quotation-types";

import {
  calculateItemAmount,
  calculateTotals,
  amountInWords,
  formatMoney,
} from "@/src/lib/calculations";

import { saveQuotation, quotationNumberExists } from "@/src/lib/storage";

import { generateQuotationPdf, previewQuotationPdf } from "@/src/lib/quotation-pdf";

interface QuotationFormProps {
  initialData: QuotationInput;
  editingId?: string;
  onSaved: (quotation: SavedQuotation) => void;
  onCancel: () => void;
}

const textareaStyle =
  "w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-base text-slate-900 shadow-sm outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10";

const labelStyle = "mb-1.5 block text-xs font-bold text-slate-700";

export default function QuotationForm({
  initialData,
  editingId,
  onSaved,
  onCancel,
}: QuotationFormProps) {
  const [form, setForm] = useState<QuotationInput>(initialData);

  const [error, setError] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [isPreviewing, setIsPreviewing] = useState(false);

  const totals = calculateTotals(form);

  const words = form.isAmountInWordsEdited
    ? form.amountInWords
    : amountInWords(totals.total);

  // ---------------- UPDATE FORM ----------------

  function updateForm(changes: Partial<QuotationInput>) {
    setForm((previous) => ({
      ...previous,
      ...changes,
    }));

    setError("");
  }

  // ---------------- DATE ----------------

  function updateDate(date: string) {
    const oldYear = Number(form.date.slice(0, 4));
    const newYear = Number(date.slice(0, 4));

    if (
      !editingId &&
      newYear &&
      newYear !== oldYear &&
      form.quotationNo === getNextQuotationNo(oldYear)
    ) {
      updateForm({
        date,
        quotationNo: getNextQuotationNo(newYear),
      });

      return;
    }

    updateForm({ date });
  }

  // ---------------- PRODUCTS ----------------

  function updateItem(index: number, changes: Partial<QuotationItem>) {
    const items = [...form.items];

    items[index] = {
      ...items[index],
      ...changes,
    };

    updateForm({ items });
  }

  function addItem() {
    updateForm({
      items: [...form.items, emptyItem()],
    });
  }

  function removeItem(index: number) {
    updateForm({
      items: form.items.filter((_, i) => i !== index),
    });
  }

  // ---------------- SPECIFICATIONS ----------------

  function addSpecification(itemIndex: number) {
    const specifications = [...form.items[itemIndex].specifications, ""];

    updateItem(itemIndex, { specifications });
  }

  function updateSpecification(
    itemIndex: number,
    specificationIndex: number,
    value: string,
  ) {
    const specifications = [...form.items[itemIndex].specifications];

    specifications[specificationIndex] = value;

    updateItem(itemIndex, { specifications });
  }

  function removeSpecification(itemIndex: number, specificationIndex: number) {
    const specifications = form.items[itemIndex].specifications.filter(
      (_, i) => i !== specificationIndex,
    );

    updateItem(itemIndex, { specifications });
  }

  // ---------------- VALIDATION ----------------

  function validateForm() {
    if (!form.clientName.trim()) {
      return "Enter the client name";
    }

    if (!form.quotationNo.trim()) {
      return "Enter the quotation number";
    }

    if (!form.date) {
      return "Select the quotation date";
    }

    if (!form.subject.trim()) {
      return "Enter the subject";
    }

    if (form.items.length === 0) {
      return "Add at least one product";
    }

    for (const [index, item] of form.items.entries()) {
      const number = index + 1;

      if (!item.name.trim()) {
        return `Enter the product name in item ${number}`;
      }

      if (!Number.isFinite(Number(item.quantity)) || Number(item.quantity) <= 0) {
        return `Enter a valid quantity in item ${number}`;
      }

      if (!item.unit.trim()) {
        return `Enter the unit in item ${number}`;
      }

      if (
        !item.rate.trim() ||
        !Number.isFinite(Number(item.rate)) ||
        Number(item.rate) < 0
      ) {
        return `Enter a valid rate in item ${number}`;
      }

      if (
        item.isAmountEdited &&
        (!item.amount.trim() ||
          !Number.isFinite(Number(item.amount)) ||
          Number(item.amount) < 0)
      ) {
        return `Enter a valid amount in item ${number}`;
      }
    }

    if (!Number.isFinite(Number(form.discount)) || Number(form.discount) < 0) {
      return "Enter a valid discount";
    }

    if (form.discountType === "PERCENT" && Number(form.discount) >= 100) {
      return "Discount must be below 100%";
    }

    if (totals.discountAmount >= totals.subtotal) {
      return "Discount must be less than the subtotal";
    }

    if (
      form.isGst &&
      (!Number.isFinite(Number(form.gstRate)) ||
        Number(form.gstRate) <= 0 ||
        Number(form.gstRate) > 100)
    ) {
      return "Enter a valid GST rate";
    }

    if (!Number.isFinite(totals.total) || totals.total <= 0) {
      return "Total amount must be greater than zero";
    }

    if (!words.trim()) {
      return "Enter the amount in words";
    }

    return "";
  }

  // ---------------- PREVIEW PDF ----------------

  async function handlePreview() {
    const validationError = validateForm();

    if (validationError) {
      setError(validationError);
      return;
    }

    // Open immediately to avoid mobile popup blocking
    const previewWindow = window.open("", "_blank");

    if (!previewWindow) {
      setError("Allow pop-ups to preview the quotation");
      return;
    }

    try {
      setError("");
      setIsPreviewing(true);

      const url = await previewQuotationPdf(form);

      previewWindow.location.href = url;

      setTimeout(() => URL.revokeObjectURL(url), 60000);
    } catch (error) {
      previewWindow.close();

      setError(error instanceof Error ? error.message : "Unable to preview quotation");
    } finally {
      setIsPreviewing(false);
    }
  }

  // ---------------- SAVE AND DOWNLOAD ----------------

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (isSaving || isPreviewing) return;

    const validationError = validateForm();

    if (validationError) {
      setError(validationError);
      return;
    }

    try {
      setError("");
      setIsSaving(true);

      if (quotationNumberExists(form.quotationNo, editingId)) {
        setError("Quotation number already exists");
        return;
      }

      const quotation: QuotationInput = {
        ...form,
        clientName: form.clientName.trim(),
        quotationNo: form.quotationNo.trim(),
        amountInWords: words,

        items: form.items.map((item) => ({
          ...item,
          amount: String(calculateItemAmount(item)),
          specifications: item.specifications
            .map((value) => value.trim())
            .filter(Boolean),
        })),
      };

      // Generate PDF before updating localStorage
      const doc = await generateQuotationPdf(quotation);

      const savedQuotation = saveQuotation(quotation, editingId);

      const quotationNo = quotation.quotationNo.replace(/[^a-zA-Z0-9-]/g, "_");

      const clientName = quotation.clientName.replace(/[^a-zA-Z0-9-]/g, "_");

      doc.save(`${quotationNo}_${clientName}.pdf`);

      onSaved(savedQuotation);
    } catch (error) {
      setError(error instanceof Error ? error.message : "Unable to generate quotation");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-4 [&_input]:text-base [&_select]:text-base"
    >
      {/* CLIENT DETAILS */}

      <div className="rounded-2xl border border-slate-200 bg-white px-4 shadow-sm sm:px-6">
        <Section
          title="Client Details"
          subtitle="Enter the customer's information"
          className="border-t-0!"
        >
          <div className="sm:col-span-2">
            <Input
              label="Client Name *"
              placeholder="Sakthibala Hospital"
              value={form.clientName}
              onChange={(e) => updateForm({ clientName: e.target.value })}
              maxLength={150}
              required
            />
          </div>

          <Input
            label="Address Line 1"
            placeholder="Door number, street name"
            value={form.addressLine1}
            onChange={(e) => updateForm({ addressLine1: e.target.value })}
            maxLength={150}
          />

          <Input
            label="Address Line 2"
            placeholder="Area, landmark"
            value={form.addressLine2}
            onChange={(e) => updateForm({ addressLine2: e.target.value })}
            maxLength={150}
          />

          <Input
            label="City and Pincode"
            placeholder="Madurai - 625009"
            value={form.cityPincode}
            onChange={(e) => updateForm({ cityPincode: e.target.value })}
            maxLength={100}
          />

          <Input
            label="Phone Number"
            type="tel"
            placeholder="Enter phone number"
            value={form.phone}
            onChange={(e) => updateForm({ phone: e.target.value })}
            maxLength={60}
          />
        </Section>
      </div>

      {/* QUOTATION DETAILS */}

      <div className="rounded-2xl border border-slate-200 bg-white px-4 shadow-sm sm:px-6">
        <Section
          title="Quotation Details"
          subtitle="Quotation number and date are filled automatically"
          className="border-t-0!"
        >
          <Input
            label="Quotation Number *"
            value={form.quotationNo}
            onChange={(e) => updateForm({ quotationNo: e.target.value })}
            required
          />

          <Input
            label="Date *"
            type="date"
            value={form.date}
            onChange={(e) => updateDate(e.target.value)}
            required
          />

          <div className="sm:col-span-2">
            <label htmlFor="subject" className={labelStyle}>
              Subject *
            </label>

            <textarea
              id="subject"
              className={textareaStyle}
              rows={2}
              value={form.subject}
              onChange={(e) => updateForm({ subject: e.target.value })}
              required
            />
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="introduction" className={labelStyle}>
              Introduction
            </label>

            <textarea
              id="introduction"
              className={textareaStyle}
              rows={5}
              value={form.introduction}
              onChange={(e) => updateForm({ introduction: e.target.value })}
            />
          </div>
        </Section>
      </div>

      {/* PRODUCTS */}

      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-900">Product Details</h3>

          <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary-dark">
            {form.items.length} {form.items.length === 1 ? "Product" : "Products"}
          </span>
        </div>

        <div className="space-y-4">
          {form.items.map((item, index) => (
            <div
              key={index}
              className="space-y-4 rounded-xl border border-slate-200 bg-slate-50 p-3 sm:p-4"
            >
              <div className="flex items-center justify-between">
                <h4 className="font-semibold text-slate-800">Product {index + 1}</h4>

                {form.items.length > 1 && (
                  <Button
                    variant="delete"
                    size="sm"
                    icon={Trash2}
                    onClick={() => removeItem(index)}
                  >
                    Remove
                  </Button>
                )}
              </div>

              <Input
                label="Product Name *"
                placeholder="Custom Printed Plastic File"
                value={item.name}
                onChange={(e) =>
                  updateItem(index, {
                    name: e.target.value,
                  })
                }
                required
              />

              {/* SPECIFICATIONS */}

              <div className="space-y-2">
                <p className="text-xs font-bold text-slate-700">
                  Specifications (Optional)
                </p>

                {item.specifications.map((specification, specificationIndex) => (
                  <div key={specificationIndex} className="flex items-start gap-2">
                    <textarea
                      rows={2}
                      className={textareaStyle}
                      aria-label={`Specification ${specificationIndex + 1}`}
                      placeholder={`Specification ${specificationIndex + 1}`}
                      value={specification}
                      onChange={(e) =>
                        updateSpecification(index, specificationIndex, e.target.value)
                      }
                    />

                    <Button
                      variant="delete"
                      size="sm"
                      icon={X}
                      aria-label="Remove specification"
                      className="h-11 w-11 shrink-0"
                      onClick={() => removeSpecification(index, specificationIndex)}
                    />
                  </div>
                ))}

                <Button
                  variant="outline"
                  icon={Plus}
                  size="sm"
                  className="min-h-10"
                  onClick={() => addSpecification(index)}
                >
                  Add Specification
                </Button>
              </div>

              {/* QUANTITY AND UNIT */}

              <div className="grid grid-cols-2 gap-3">
                <Input
                  label="Quantity *"
                  type="number"
                  inputMode="decimal"
                  placeholder="5000"
                  min="0.01"
                  step="0.01"
                  value={item.quantity}
                  onChange={(e) =>
                    updateItem(index, {
                      quantity: e.target.value,
                    })
                  }
                  required
                />

                <Input
                  label="Unit *"
                  placeholder="Nos."
                  value={item.unit}
                  onChange={(e) =>
                    updateItem(index, {
                      unit: e.target.value,
                    })
                  }
                  maxLength={20}
                  required
                />
              </div>

              {/* RATE AND AMOUNT */}

              <div className="grid grid-cols-2 gap-3">
                <Input
                  label="Unit Rate (₹) *"
                  type="number"
                  inputMode="decimal"
                  placeholder="26.00"
                  min="0"
                  step="0.01"
                  value={item.rate}
                  onChange={(e) =>
                    updateItem(index, {
                      rate: e.target.value,
                    })
                  }
                  required
                />

                <Input
                  label="Amount (₹) *"
                  type="number"
                  inputMode="decimal"
                  placeholder="0.00"
                  min="0"
                  step="0.01"
                  value={
                    item.isAmountEdited
                      ? item.amount
                      : item.quantity && item.rate
                        ? calculateItemAmount(item)
                        : ""
                  }
                  onChange={(e) =>
                    updateItem(index, {
                      amount: e.target.value,
                      isAmountEdited: true,
                    })
                  }
                  required
                />
              </div>

              {item.isAmountEdited && (
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-medium text-amber-700">
                    Amount manually edited
                  </span>

                  <Button
                    variant="outline"
                    size="sm"
                    icon={RotateCcw}
                    onClick={() =>
                      updateItem(index, {
                        amount: "",
                        isAmountEdited: false,
                      })
                    }
                  >
                    Recalculate
                  </Button>
                </div>
              )}

              <div className="flex items-center justify-between border-t border-slate-200 pt-3">
                <span className="text-sm font-medium text-slate-600">Product Total</span>

                <span className="text-lg font-bold text-primary-dark">
                  ₹{formatMoney(calculateItemAmount(item))}
                </span>
              </div>
            </div>
          ))}
        </div>

        <Button
          variant="outline"
          icon={Plus}
          className="mt-4 min-h-12 w-full border-dashed border-primary! text-primary-dark!"
          onClick={addItem}
        >
          Add Product
        </Button>
      </div>

      {/* DISCOUNT AND GST */}

      <div className="rounded-2xl border border-slate-200 bg-white px-4 shadow-sm sm:px-6">
        <Section
          title="Discount & GST"
          subtitle="Optional adjustments to the quotation"
          className="border-t-0!"
        >
          <Select
            label="Discount Type"
            value={form.discountType}
            onChange={(e) =>
              updateForm({
                discountType: e.target.value as "PERCENT" | "AMOUNT",
              })
            }
          >
            <option value="PERCENT">Percentage (%)</option>
            <option value="AMOUNT">Fixed Amount (₹)</option>
          </Select>

          <Input
            label={form.discountType === "PERCENT" ? "Discount (%)" : "Discount (₹)"}
            type="number"
            inputMode="decimal"
            placeholder="0"
            min="0"
            step="0.01"
            value={form.discount}
            onChange={(e) => updateForm({ discount: e.target.value })}
          />

          <div className="sm:col-span-2">
            <label className="flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4">
              <input
                type="checkbox"
                className="h-5 w-5 accent-primary"
                checked={form.isGst}
                onChange={(e) => updateForm({ isGst: e.target.checked })}
              />

              <span className="text-sm font-semibold text-slate-800">Apply GST</span>
            </label>
          </div>

          {form.isGst && (
            <>
              <Input
                label="GST Rate (%) *"
                type="number"
                inputMode="decimal"
                min="0.01"
                max="100"
                step="0.01"
                value={form.gstRate}
                onChange={(e) => updateForm({ gstRate: e.target.value })}
                required
              />

              <Select
                label="GST Type"
                value={form.gstIncluded ? "INCLUSIVE" : "EXCLUSIVE"}
                onChange={(e) =>
                  updateForm({
                    gstIncluded: e.target.value === "INCLUSIVE",
                  })
                }
              >
                <option value="EXCLUSIVE">Exclusive - Add GST</option>

                <option value="INCLUSIVE">Inclusive - GST Included</option>
              </Select>
            </>
          )}
        </Section>
      </div>

      {/* PAYMENT SUMMARY */}

      <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
        <h3 className="text-sm font-bold text-slate-900">Quotation Summary</h3>

        <div className="space-y-3 text-sm">
          <div className="flex justify-between gap-3">
            <span className="text-slate-600">Subtotal</span>

            <span className="font-semibold text-slate-900">
              ₹{formatMoney(totals.subtotal)}
            </span>
          </div>

          {totals.discountAmount > 0 && (
            <div className="flex justify-between gap-3 text-red-600">
              <span>
                Discount
                {form.discountType === "PERCENT" && ` (${form.discount}%)`}
              </span>

              <span className="font-semibold">
                - ₹{formatMoney(totals.discountAmount)}
              </span>
            </div>
          )}

          {form.isGst && (
            <>
              <div className="flex justify-between gap-3">
                <span className="text-slate-600">Taxable Amount</span>

                <span className="font-semibold text-slate-900">
                  ₹{formatMoney(totals.taxableAmount)}
                </span>
              </div>

              <div className="flex justify-between gap-3">
                <span className="text-slate-600">
                  GST ({form.gstRate}%)
                  {form.gstIncluded && " Included"}
                </span>

                <span className="font-semibold text-slate-900">
                  ₹{formatMoney(totals.gstAmount)}
                </span>
              </div>
            </>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-primary/10 p-4">
            <span className="font-bold text-primary-dark">Grand Total</span>

            <span className="text-xl font-bold text-primary-dark">
              ₹{formatMoney(totals.total)}
            </span>
          </div>
        </div>

        {/* AMOUNT IN WORDS */}

        <div>
          <label htmlFor="amountInWords" className={labelStyle}>
            Amount in Words
          </label>

          <textarea
            id="amountInWords"
            rows={3}
            className={textareaStyle}
            value={words}
            onChange={(e) =>
              updateForm({
                amountInWords: e.target.value,
                isAmountInWordsEdited: true,
              })
            }
            required
          />

          {form.isAmountInWordsEdited && (
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-medium text-amber-700">
                Amount in words manually edited
              </span>

              <Button
                variant="outline"
                size="sm"
                icon={RotateCcw}
                onClick={() =>
                  updateForm({
                    amountInWords: "",
                    isAmountInWordsEdited: false,
                  })
                }
              >
                Recalculate
              </Button>
            </div>
          )}
        </div>
      </div>

      {/* ERROR MESSAGE */}

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-700"
        >
          {error}
        </div>
      )}

      {/* ACTION BUTTONS */}

      <div className="sticky bottom-0 z-10 space-y-3 rounded-t-2xl border border-slate-200 bg-white p-4 pb-[max(1rem,env(safe-area-inset-bottom))] shadow-lg">
        <div className="grid grid-cols-2 gap-3">
          <Button
            variant="secondary"
            className="min-h-11"
            disabled={isSaving || isPreviewing}
            onClick={onCancel}
          >
            Cancel
          </Button>

          <Button
            variant="outline"
            icon={Eye}
            className="min-h-11"
            isLoading={isPreviewing}
            disabled={isSaving}
            onClick={handlePreview}
          >
            Preview PDF
          </Button>
        </div>

        <Button
          type="submit"
          variant="primary"
          icon={Download}
          size="lg"
          className="min-h-12 w-full"
          isLoading={isSaving}
          disabled={isPreviewing}
        >
          {editingId ? "Update & Download PDF" : "Generate Quotation"}
        </Button>
      </div>
    </form>
  );
}
