// src/lib/quotation-types.ts

export type QuotationItem = {
  name: string;
  specifications: string[];
  quantity: string;
  unit: string;
  rate: string;
  amount: string;
  isAmountEdited: boolean;
};

export type QuotationInput = {
  clientName: string;
  addressLine1: string;
  addressLine2: string;
  cityPincode: string;
  phone: string;

  quotationNo: string;
  date: string;
  subject: string;
  introduction: string;

  items: QuotationItem[];

  discountType: "PERCENT" | "AMOUNT";
  discount: string;

  isGst: boolean;
  gstRate: string;
  gstIncluded: boolean;

  amountInWords: string;
  isAmountInWordsEdited: boolean;
};

export type SavedQuotation = QuotationInput & {
  id: string;
  createdAt: string;
  updatedAt: string;
};

export function emptyItem(): QuotationItem {
  return {
    name: "",
    specifications: [],
    quantity: "",
    unit: "Nos.",
    rate: "",
    amount: "",
    isAmountEdited: false,
  };
}

// PMP/QTN/2027/001
export function formatQuotationNo(year: number, number: number) {
  return `PMP/QTN/${year}/${String(number).padStart(3, "0")}`;
}

// Suggest the next quotation number for the selected year.
export function getNextQuotationNo(year: number) {
  const lastNumber = Number(localStorage.getItem(`pmp-quotation-counter-${year}`) || "0");

  return formatQuotationNo(year, lastNumber + 1);
}

export function emptyQuotation(): QuotationInput {
  const date = new Date().toLocaleDateString("en-CA", {
    timeZone: "Asia/Kolkata",
  });

  const year = Number(date.split("-")[0]);

  return {
    clientName: "",
    addressLine1: "",
    addressLine2: "",
    cityPincode: "",
    phone: "",

    quotationNo: getNextQuotationNo(year),
    date,
    subject: "Quotation for Custom Printed Plastic Files",
    introduction:
      "Thank you for your inquiry. With reference to your requirement, we are pleased to submit our competitive quotation for custom printed plastic files as detailed below:",

    items: [emptyItem()],

    discountType: "PERCENT",
    discount: "",

    isGst: false,
    gstRate: "18",
    gstIncluded: false,

    amountInWords: "",
    isAmountInWordsEdited: false,
  };
}
