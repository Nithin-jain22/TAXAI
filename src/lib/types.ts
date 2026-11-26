export type StaffRole = "OWNER" | "BILLING_STAFF" | "CA_AUDITOR";

export type PaymentMode = "CASH" | "BANK_UPI" | "CREDIT";

export type ClaimType =
  | "ITC_ELIGIBLE_INPUT"
  | "ITC_ELIGIBLE_CAPITAL"
  | "ITC_ELIGIBLE_SERVICE"
  | "BLOCKED_CREDIT_17_5"
  | "ITR_DEDUCTIBLE_ONLY";

export interface BusinessProfile {
  businessName: string;
  ownerPhone: string;
  gstin: string;
  stateCode: string;
  businessType: "Retail" | "Wholesale" | "Services" | "Manufacturing";
  financialYear: string;
  invoicePrefix: string;
  upiId: string;
  openingCash: number;
  openingBank: number;
}

export interface Item {
  id: string;
  name: string;
  category: string;
  hsnSac: string;
  unit: string;
  gstRate: number;
  purchasePrice: number;
  sellingPrice: number;
  stockQty: number;
  lowStockAlert: number;
}

export interface Party {
  id: string;
  name: string;
  partyType: "CUSTOMER" | "SUPPLIER" | "BOTH";
  phone: string;
  gstin: string;
  stateCode: string;
  balance: number; // + receivable, - payable
}

export interface InvoiceLineItem {
  itemId: string;
  name: string;
  hsnSac: string;
  qty: number;
  unit: string;
  unitPurchasePrice: number;
  unitSellingPrice: number;
  discountPct: number;
  gstRate: number;
  taxableValue: number;
  cgst: number;
  sgst: number;
  igst: number;
  lineTotal: number;
  lineCogs: number;
  lineProfit: number;
}

export interface Invoice {
  id: string;
  invoiceNo: string;
  invoiceDate: string;
  partyId: string | null;
  partyName: string;
  partyGstin: string;
  partyStateCode: string;
  isB2B: boolean;
  paymentMode: PaymentMode;
  taxableTotal: number;
  cgstTotal: number;
  sgstTotal: number;
  igstTotal: number;
  grandTotal: number;
  totalCogs: number;
  grossProfit: number;
  items: InvoiceLineItem[];
}

export interface PurchaseClaim {
  id: string;
  vendorName: string;
  vendorGstin: string;
  invoiceNo: string;
  invoiceDate: string;
  hsnSac: string;
  description: string;
  claimType: ClaimType;
  taxableValue: number;
  gstRate: number;
  cgst: number;
  sgst: number;
  igst: number;
  totalAmount: number;
  paymentMode: PaymentMode;
  source: "MANUAL" | "OCR" | "INVENTORY";
}

export interface Expense {
  id: string;
  expenseDate: string;
  category: string;
  description: string;
  amount: number;
  paymentMode: "CASH" | "BANK_UPI";
  taxClaimEligible: boolean;
}

export interface CashBankTxn {
  id: string;
  txnDate: string;
  account: "CASH" | "BANK_UPI";
  direction: "IN" | "OUT";
  amount: number;
  category: string;
  note: string;
}

export interface StaffMember {
  id: string;
  name: string;
  phone: string;
  role: StaffRole;
  active: boolean;
}

export interface PreAuditFlag {
  severity: "HIGH" | "MEDIUM" | "INFO";
  code: string;
  recordRef: string;
  message: string;
}
