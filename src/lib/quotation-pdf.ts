/* eslint-disable prefer-const */
// src/lib/quotation-pdf.ts

import { jsPDF } from "jspdf";
import type { QuotationInput } from "./quotation-types";
import {
  calculateItemAmount,
  calculateTotals,
  formatMoney,
  amountInWords,
} from "./calculations";

// Company details
const COMPANY = {
  name: "PMP GRAPHICS",
  owner: "V.K. Prakash",
  phone: "+91 98659 92467",
  email: "pmpscreens@gmail.com",
  address1: "No. 22, Mahal 6th Street, 1st Floor,",
  address2: "Sun Medical Store Upstairs, Madurai - 625 001.",
};

const LOGO_URL = "/logo.webp";

type Color = [number, number, number];

const GREEN: Color = [103, 163, 66];
const DARK: Color = [40, 40, 40];
const WHITE: Color = [255, 255, 255];
const BORDER: Color = [195, 195, 195];
const LIGHT_GREEN: Color = [243, 247, 239];
const LIGHT_GRAY: Color = [248, 248, 248];

// Convert WebP logo to PNG for jsPDF
async function loadLogo(): Promise<string> {
  const image = new Image();

  image.src = LOGO_URL;

  await image.decode();

  const canvas = document.createElement("canvas");

  canvas.width = image.naturalWidth;
  canvas.height = image.naturalHeight;

  const context = canvas.getContext("2d");

  if (!context) {
    throw new Error("Unable to load company logo");
  }

  context.drawImage(image, 0, 0);

  return canvas.toDataURL("image/png");
}

// 2027-01-01 -> 01/01/2027
function formatDate(date: string) {
  return date.split("-").reverse().join("/");
}

type TextOptions = {
  size?: number;
  bold?: boolean;
  color?: Color;
  align?: "left" | "center" | "right";
};

export async function generateQuotationPdf(form: QuotationInput) {
  const doc = new jsPDF({
    orientation: "portrait",
    unit: "pt",
    format: "a4",
    compress: true,
  });

  const logo = await loadLogo();

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();

  const left = 45;
  const right = pageWidth - 45;
  const center = pageWidth / 2;
  const width = right - left;

  const bottom = pageHeight - 65;

  const totals = calculateTotals(form);

  let y = 0;

  //  TEXT HELPERS

  function text(value: string, x: number, positionY: number, options: TextOptions = {}) {
    const { size = 10, bold = false, color = DARK, align = "left" } = options;

    doc.setFont("helvetica", bold ? "bold" : "normal");
    doc.setFontSize(size);
    doc.setTextColor(...color);

    doc.text(value, x, positionY, { align });
  }

  function wrap(value: string, maxWidth: number, size = 10, bold = false): string[] {
    doc.setFont("helvetica", bold ? "bold" : "normal");
    doc.setFontSize(size);

    return doc.splitTextToSize(value, maxWidth) as string[];
  }

  function line(x1: number, y1: number, x2: number, y2: number, color: Color = BORDER) {
    doc.setDrawColor(...color);
    doc.setLineWidth(0.6);
    doc.line(x1, y1, x2, y2);
  }

  function box(
    x: number,
    positionY: number,
    boxWidth: number,
    height: number,
    fill?: Color,
  ) {
    doc.setDrawColor(...BORDER);
    doc.setLineWidth(0.6);

    if (fill) {
      doc.setFillColor(...fill);
      doc.rect(x, positionY, boxWidth, height, "FD");
    } else {
      doc.rect(x, positionY, boxWidth, height, "S");
    }
  }

  //  COMPANY HEADER

  // function drawHeader() {
  function drawHeader(firstPage = true) {
    doc.addImage(logo, "PNG", left, 36, 145, 68);

    text(COMPANY.owner, right, 43, {
      bold: true,
      size: 11,
      align: "right",
    });

    const details = [
      `Mobile / WhatsApp: ${COMPANY.phone}`,
      `Email: ${COMPANY.email}`,
      COMPANY.address1,
      COMPANY.address2,
    ];

    details.forEach((detail, index) => {
      text(detail, right, 59 + index * 15, {
        size: 9.5,
        align: "right",
      });
    });

    line(left, 119, right, 119, GREEN);

    // Additional pages only need the company header
    if (!firstPage) {
      y = 139;
      return;
    }

    // Product categories
    doc.setFillColor(...DARK);
    doc.rect(left, 129, width, 32, "F");

    text(
      "X-Ray Cover  •  Medical Cover  •  Sticker, Dust Bin Cover  •  Multicolor Plastic File",
      center,
      142,
      {
        size: 8.5,
        color: WHITE,
        align: "center",
      },
    );

    text("Multicolor Board File  •  Multicolor CT Folder", center, 154, {
      size: 8.5,
      color: WHITE,
      align: "center",
    });

    text("QUOTATION", center, 188, {
      size: 17,
      bold: true,
      color: GREEN,
      align: "center",
    });

    y = 205;
  }

  //  FOOTER

  function drawFooter(pageNumber: number, totalPages: number) {
    const footerY = pageHeight - 43;

    line(left, footerY, right, footerY, GREEN);

    text(
      "PMP GRAPHICS  •  No. 22, Mahal 6th Street, 1st Floor, Sun Medical Store Upstairs, Madurai - 625 001",
      center,
      footerY + 13,
      {
        size: 8,
        align: "center",
      },
    );

    text(`Mobile / WhatsApp: ${COMPANY.phone}`, center, footerY + 25, {
      size: 8,
      align: "center",
    });

    if (totalPages > 1) {
      text(`Page ${pageNumber} of ${totalPages}`, right, footerY + 25, {
        size: 8,
        align: "right",
      });
    }
  }

  //  NEW PAGE
  // function addPage() {
  //   doc.addPage();

  //   drawHeader();

  //   text(form.quotationNo, left, y + 10, {
  //     bold: true,
  //   });

  //   text(formatDate(form.date), right, y + 10, {
  //     align: "right",
  //   });

  //   y += 25;
  // }

  function addPage() {
    doc.addPage();

    drawHeader(false);
  }

  function ensureSpace(height: number) {
    if (y + height > bottom) {
      addPage();
    }
  }

  //  CLIENT DETAILS

  function drawClientDetails() {
    const divider = left + 300;

    const clientLines: {
      value: string;
      bold: boolean;
    }[] = [];

    const clientDetails = [
      { value: form.clientName, bold: true },
      { value: form.addressLine1, bold: false },
      { value: form.addressLine2, bold: false },
      { value: form.cityPincode, bold: false },
      {
        value: form.phone ? `Ph: ${form.phone}` : "",
        bold: false,
      },
    ];

    clientDetails.forEach((detail) => {
      if (!detail.value.trim()) return;

      const lines = wrap(detail.value, 280, 10, detail.bold);

      lines.forEach((value) => {
        clientLines.push({
          value,
          bold: detail.bold,
        });
      });
    });

    const quotationLines = wrap(
      `Quotation No.: ${form.quotationNo}`,
      right - divider - 16,
      10,
      true,
    );

    const height = Math.max(
      90,
      32 + clientLines.length * 15,
      47 + quotationLines.length * 15,
    );

    if (y + height > bottom) {
      throw new Error("Client details are too long");
    }

    box(left, y, width, height);

    line(divider, y, divider, y + height);

    text("TO:", left + 8, y + 15, {
      bold: true,
      color: GREEN,
    });

    clientLines.forEach((detail, index) => {
      text(detail.value, left + 8, y + 32 + index * 15, {
        bold: detail.bold,
      });
    });

    text("QUOTATION DETAILS:", divider + 8, y + 15, {
      bold: true,
      color: GREEN,
    });

    quotationLines.forEach((value, index) => {
      text(value, divider + 8, y + 32 + index * 15, {
        bold: true,
      });
    });

    text(
      `Date: ${formatDate(form.date)}`,
      divider + 8,
      y + 32 + quotationLines.length * 15,
    );

    y += height + 22;
  }

  //  SUBJECT AND INTRODUCTION

  function drawIntroduction() {
    const subjectLines = wrap(`Subject: ${form.subject}`, width, 10.5, true);

    subjectLines.forEach((value) => {
      ensureSpace(15);

      text(value, left, y, {
        bold: true,
        size: 10.5,
      });

      y += 15;
    });

    y += 8;

    ensureSpace(30);

    text("Dear Sir/Madam,", left, y);

    y += 15;

    const introductionLines = wrap(form.introduction, width);

    introductionLines.forEach((value) => {
      ensureSpace(15);

      text(value, left, y);

      y += 15;
    });

    y += 15;
  }

  //  PRODUCT TABLE

  const columns = [left, left + 40, left + 265, left + 340, left + 415, right];

  function drawTableHeader() {
    const height = 36;

    doc.setFillColor(...GREEN);
    doc.rect(left, y, width, height, "F");

    // Vertical column borders in the table header
    columns.slice(1, -1).forEach((x) => {
      line(x, y, x, y + height, WHITE);
    });

    const headers = [
      "S.No.",
      "Item Description & Specifications",
      "Quantity",
      "Unit Rate (Rs.)",
      "Amount (Rs.)",
    ];

    headers.forEach((header, index) => {
      const start = columns[index];
      const end = columns[index + 1];

      text(header, index === 1 ? start + 7 : (start + end) / 2, y + 22, {
        bold: true,
        size: 9,
        color: WHITE,
        align: index === 1 ? "left" : "center",
      });
    });

    y += height;
  }

  function drawProducts() {
    ensureSpace(75);

    drawTableHeader();

    form.items.forEach((item, index) => {
      const descriptionLines: {
        value: string;
        bold: boolean;
        indent: number;
      }[] = [];

      // Product name
      wrap(item.name, columns[2] - columns[1] - 14, 10, true).forEach((value) => {
        descriptionLines.push({
          value,
          bold: true,
          indent: 7,
        });
      });

      // Product specifications
      item.specifications
        .filter((specification) => specification.trim())
        .forEach((specification) => {
          const lines = wrap(specification, columns[2] - columns[1] - 29, 9.5);

          lines.forEach((value, lineIndex) => {
            descriptionLines.push({
              value: lineIndex === 0 ? `• ${value}` : value,
              bold: false,
              indent: lineIndex === 0 ? 14 : 20,
            });
          });
        });

      const quantity = Number(item.quantity).toLocaleString("en-IN");

      const quantityLines = wrap(
        `${quantity} ${item.unit}`.trim(),
        columns[3] - columns[2] - 10,
        9,
      );

      const rate = formatMoney(Number(item.rate) || 0);

      const amount = formatMoney(calculateItemAmount(item));

      const rowHeight = Math.max(
        36,
        descriptionLines.length * 15 + 15,
        quantityLines.length * 15 + 15,
      );

      // Move the product to the next page if needed
      if (y + rowHeight > bottom) {
        addPage();
        drawTableHeader();
      }

      const maxRowHeight = bottom - y;

      // Handle exceptionally long product specifications
      if (quantityLines.length * 15 + 15 > maxRowHeight) {
        throw new Error(`Quantity unit is too long in item ${index + 1}`);
      }

      let remainingLines = [...descriptionLines];
      let firstPart = true;

      do {
        const availableLines = Math.floor((bottom - y - 15) / 15);

        const currentLines = remainingLines.splice(0, availableLines);

        const height = Math.max(
          36,
          currentLines.length * 15 + 15,
          firstPart ? quantityLines.length * 15 + 15 : 0,
        );

        box(left, y, width, height);

        // Vertical column borders
        columns.slice(1, -1).forEach((x) => {
          line(x, y, x, y + height);
        });

        if (firstPart) {
          // Serial number
          text(String(index + 1), (columns[0] + columns[1]) / 2, y + 19, {
            align: "center",
          });

          // Quantity
          quantityLines.forEach((value, lineIndex) => {
            text(value, (columns[2] + columns[3]) / 2, y + 19 + lineIndex * 15, {
              size: 9,
              align: "center",
            });
          });

          // Unit rate
          text(rate, columns[4] - 6, y + 19, {
            size: 9,
            align: "right",
          });

          // Amount
          text(amount, right - 6, y + 19, {
            size: 9,
            align: "right",
          });
        }

        // Product name and specifications
        currentLines.forEach((detail, lineIndex) => {
          text(detail.value, columns[1] + detail.indent, y + 19 + lineIndex * 15, {
            bold: detail.bold,
            size: detail.bold ? 10 : 9.5,
          });
        });

        y += height;

        firstPart = false;

        if (remainingLines.length > 0) {
          addPage();
          drawTableHeader();
        }
      } while (remainingLines.length > 0);
    });
  }

  //  PAYMENT SUMMARY

  function drawSummary() {
    const rows: {
      label: string;
      value: string;
      bold?: boolean;
    }[] = [];

    const hasDiscount = totals.discountAmount > 0;

    if (hasDiscount || form.isGst) {
      rows.push({
        label: "Subtotal",
        value: formatMoney(totals.subtotal),
      });
    }

    if (hasDiscount) {
      const discountLabel =
        form.discountType === "PERCENT" ? `Discount (${form.discount}%)` : "Discount";

      rows.push({
        label: discountLabel,
        value: `- ${formatMoney(totals.discountAmount)}`,
      });
    }

    if (form.isGst) {
      rows.push({
        label: "Taxable Amount",
        value: formatMoney(totals.taxableAmount),
      });

      rows.push({
        label: form.gstIncluded
          ? `GST (${form.gstRate}%) - Included`
          : `GST (${form.gstRate}%)`,
        value: formatMoney(totals.gstAmount),
      });
    }

    rows.push({
      label: "Total Amount",
      value: `Rs. ${formatMoney(totals.total)}`,
      bold: true,
    });

    const rowHeight = 28;

    ensureSpace(rows.length * rowHeight + 10);

    rows.forEach((row) => {
      const divider = right - 130;

      box(left, y, width, rowHeight, row.bold ? LIGHT_GREEN : WHITE);

      line(divider, y, divider, y + rowHeight);

      text(row.label, divider - 10, y + 18, {
        bold: row.bold,
        align: "right",
        size: row.bold ? 10.5 : 10,
      });

      text(row.value, right - 8, y + 18, {
        bold: row.bold,
        align: "right",
        size: row.bold ? 10.5 : 10,
      });

      y += rowHeight;
    });

    y += 12;
  }

  //  AMOUNT IN WORDS

  function drawAmountInWords() {
    const words = form.isAmountInWordsEdited
      ? form.amountInWords
      : amountInWords(totals.total);

    const lines = wrap(`Total Amount (in words): ${words}`, width - 20, 10, true);

    const height = lines.length * 15 + 16;

    if (height > bottom - 230) {
      throw new Error("Amount in words is too long");
    }

    ensureSpace(height);

    box(left, y, width, height, LIGHT_GRAY);

    lines.forEach((value, index) => {
      text(value, left + 10, y + 19 + index * 15, {
        bold: true,
      });
    });

    y += height + 25;
  }

  //  CLOSING

  function drawClosing() {
    ensureSpace(110);

    const closing =
      "We hope our quotation meets your requirements and look forward to receiving your valuable order.";

    const lines = wrap(closing, width);

    lines.forEach((value) => {
      text(value, left, y);
      y += 15;
    });

    y += 25;

    text("Warm regards,", left, y);

    y += 32;

    text(COMPANY.owner, left, y, {
      bold: true,
    });

    y += 15;

    text(COMPANY.name, left, y, {
      bold: true,
    });
  }

  //  GENERATE PDF

  drawHeader();
  drawClientDetails();
  drawIntroduction();
  drawProducts();
  drawSummary();
  drawAmountInWords();
  drawClosing();

  // Add footer to every page
  const totalPages = doc.getNumberOfPages();

  for (let page = 1; page <= totalPages; page++) {
    doc.setPage(page);
    drawFooter(page, totalPages);
  }

  doc.setProperties({
    title: `Quotation - ${form.clientName}`,
    author: COMPANY.name,
    subject: form.subject,
    creator: COMPANY.name,
  });

  return doc;
}

//  DOWNLOAD PDF

export async function downloadQuotationPdf(form: QuotationInput) {
  const doc = await generateQuotationPdf(form);

  const quotationNo = form.quotationNo.replace(/[^a-zA-Z0-9-]/g, "_");

  const clientName = form.clientName.trim().replace(/[^a-zA-Z0-9-]/g, "_");

  doc.save(`${quotationNo}_${clientName}.pdf`);
}

//  PREVIEW PDF

export async function previewQuotationPdf(form: QuotationInput) {
  const doc = await generateQuotationPdf(form);

  const blob = doc.output("blob");

  return URL.createObjectURL(blob);
}
