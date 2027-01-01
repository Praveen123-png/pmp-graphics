// src/lib/calculations.ts

import type { QuotationInput, QuotationItem } from "./quotation-types";

// Round to two decimal places
export function round(value: number) {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

// 130000 -> 1,30,000.00
export function formatMoney(value: number) {
  return value.toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

// Calculate individual product amount
export function calculateItemAmount(item: QuotationItem) {
  if (item.isAmountEdited) {
    return round(Number(item.amount) || 0);
  }

  return round((Number(item.quantity) || 0) * (Number(item.rate) || 0));
}

// Calculate quotation totals
export function calculateTotals(form: QuotationInput) {
  const subtotal = round(
    form.items.reduce((sum, item) => sum + calculateItemAmount(item), 0),
  );

  const discount = Number(form.discount) || 0;

  const discountAmount = round(
    form.discountType === "PERCENT" ? (subtotal * discount) / 100 : discount,
  );

  const afterDiscount = round(subtotal - discountAmount);

  const gstRate = form.isGst ? Number(form.gstRate) || 0 : 0;

  let taxableAmount = afterDiscount;
  let gstAmount = 0;
  let total = afterDiscount;

  if (form.isGst) {
    if (form.gstIncluded) {
      taxableAmount = round(afterDiscount / (1 + gstRate / 100));
      gstAmount = round(afterDiscount - taxableAmount);
    } else {
      gstAmount = round((afterDiscount * gstRate) / 100);
      total = round(afterDiscount + gstAmount);
    }
  }

  return {
    subtotal,
    discountAmount,
    afterDiscount,
    taxableAmount,
    gstAmount,
    total,
  };
}

// Amount in words - Indian numbering system

const ones = [
  "",
  "One",
  "Two",
  "Three",
  "Four",
  "Five",
  "Six",
  "Seven",
  "Eight",
  "Nine",
  "Ten",
  "Eleven",
  "Twelve",
  "Thirteen",
  "Fourteen",
  "Fifteen",
  "Sixteen",
  "Seventeen",
  "Eighteen",
  "Nineteen",
];

const tens = [
  "",
  "",
  "Twenty",
  "Thirty",
  "Forty",
  "Fifty",
  "Sixty",
  "Seventy",
  "Eighty",
  "Ninety",
];

function numberToWords(number: number): string {
  if (number === 0) return "";

  if (number < 20) return ones[number];

  if (number < 100) {
    return `${tens[Math.floor(number / 10)]} ${ones[number % 10]}`.trim();
  }

  if (number < 1000) {
    return `${ones[Math.floor(number / 100)]} Hundred ${numberToWords(
      number % 100,
    )}`.trim();
  }

  if (number < 100000) {
    return `${numberToWords(Math.floor(number / 1000))} Thousand ${numberToWords(
      number % 1000,
    )}`.trim();
  }

  if (number < 10000000) {
    return `${numberToWords(Math.floor(number / 100000))} Lakh ${numberToWords(
      number % 100000,
    )}`.trim();
  }

  return `${numberToWords(Math.floor(number / 10000000))} Crore ${numberToWords(
    number % 10000000,
  )}`.trim();
}

export function amountInWords(amount: number) {
  if (!Number.isFinite(amount) || amount < 0) return "";

  const totalPaise = Math.round(round(amount) * 100);

  const rupees = Math.floor(totalPaise / 100);
  const paise = totalPaise % 100;

  let words = `Rupees ${numberToWords(rupees) || "Zero"}`;

  if (paise > 0) {
    words += ` and ${numberToWords(paise)} Paise`;
  }

  return `${words} Only.`;
}
