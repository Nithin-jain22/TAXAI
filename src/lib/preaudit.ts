import * as XLSX from "xlsx";
import {
  BusinessProfile,
  Invoice,
  PurchaseClaim,
  Expense,
  CashBankTxn,
  PreAuditFlag,
} from "./types";
import { validateGSTIN } from "./gst";
import { d, round2 } from "./money";

export function runPreAuditChecks(
  invoices: Invoice[],
  purchases: PurchaseClaim[],
  expenses: Expense[]
): PreAuditFlag[] {
  const flags: PreAuditFlag[] = [];

  // 1. Check Sales Invoices
  for (const inv of invoices) {
    if (inv.isB2B && !validateGSTIN(inv.partyGstin)) {
      flags.push({
        severity: "HIGH",
        code: "INVALID_BUYER_GSTIN",
        recordRef: inv.invoiceNo,
        message: `B2B Invoice ${inv.invoiceNo} has invalid/missing buyer GSTIN ("${inv.partyGstin || "blank"}").`,
      });
    }
    const missingHsn = inv.items.filter((i) => !i.hsnSac || i.hsnSac.trim().length < 4);
    if (missingHsn.length > 0) {
      flags.push({
        severity: "MEDIUM",
        code: "MISSING_HSN_SAC",
        recordRef: inv.invoiceNo,
        message: `${missingHsn.length} item(s) on ${inv.invoiceNo} have missing or <4 digit HSN/SAC code.`,
      });
    }
  }

  // 2. Check Purchases & Claims
  const seenVendorInvoices = new Set<string>();
  for (const p of purchases) {
    const isItc = p.claimType.startsWith("ITC_ELIGIBLE");
    if (isItc && !validateGSTIN(p.vendorGstin)) {
      flags.push({
        severity: "HIGH",
        code: "ITC_MISSING_VENDOR_GSTIN",
        recordRef: p.invoiceNo,
        message: `ITC claim "${p.description}" (${p.invoiceNo}) lacks a valid 15-char Vendor GSTIN. ITC may be disallowed in GSTR-2B.`,
      });
    }
    const key = `${p.vendorName.toLowerCase()}::${p.invoiceNo.toLowerCase()}`;
    if (seenVendorInvoices.has(key)) {
      flags.push({
        severity: "HIGH",
        code: "DUPLICATE_PURCHASE_INVOICE",
        recordRef: p.invoiceNo,
        message: `Duplicate purchase invoice detected for ${p.vendorName} (${p.invoiceNo}).`,
      });
    }
    seenVendorInvoices.add(key);

    if (p.paymentMode === "CASH" && p.totalAmount > 10000) {
      flags.push({
        severity: "HIGH",
        code: "SEC_40A3_CASH_LIMIT",
        recordRef: p.invoiceNo,
        message: `Cash purchase of ₹${p.totalAmount} exceeds ₹10,000 limit under Income Tax Sec 40A(3).`,
      });
    }
    if (p.claimType === "BLOCKED_CREDIT_17_5") {
      flags.push({
        severity: "INFO",
        code: "BLOCKED_ITC_17_5",
        recordRef: p.invoiceNo,
        message: `Marked as Blocked Credit u/s 17(5) (${p.description}) — excluded from GSTR-3B ITC claim.`,
      });
    }
  }

  // 3. Check Cash Expenses > 10,000
  for (const e of expenses) {
    if (e.paymentMode === "CASH" && e.amount > 10000) {
      flags.push({
        severity: "HIGH",
        code: "SEC_40A3_CASH_EXPENSE",
        recordRef: e.category,
        message: `Cash expense "${e.description}" (₹${e.amount}) exceeds ₹10,000 Sec 40A(3) disallowance threshold.`,
      });
    }
  }

  return flags;
}

export function computePreAuditSummary(
  invoices: Invoice[],
  purchases: PurchaseClaim[],
  expenses: Expense[]
) {
  const totalSalesTaxable = round2(
    invoices.reduce((acc, i) => acc.plus(d(i.taxableTotal)), d(0))
  );
  const outputCgst = round2(invoices.reduce((acc, i) => acc.plus(d(i.cgstTotal)), d(0)));
  const outputSgst = round2(invoices.reduce((acc, i) => acc.plus(d(i.sgstTotal)), d(0)));
  const outputIgst = round2(invoices.reduce((acc, i) => acc.plus(d(i.igstTotal)), d(0)));
  const totalOutputGst = round2(d(outputCgst).plus(outputSgst).plus(outputIgst));
  const totalSalesGrand = round2(
    invoices.reduce((acc, i) => acc.plus(d(i.grandTotal)), d(0))
  );
  const totalCogs = round2(invoices.reduce((acc, i) => acc.plus(d(i.totalCogs)), d(0)));
  const grossProfit = round2(
    invoices.reduce((acc, i) => acc.plus(d(i.grossProfit)), d(0))
  );

  const eligibleItcPurchases = purchases.filter((p) =>
    p.claimType.startsWith("ITC_ELIGIBLE")
  );
  const inputCgst = round2(
    eligibleItcPurchases.reduce((acc, p) => acc.plus(d(p.cgst)), d(0))
  );
  const inputSgst = round2(
    eligibleItcPurchases.reduce((acc, p) => acc.plus(d(p.sgst)), d(0))
  );
  const inputIgst = round2(
    eligibleItcPurchases.reduce((acc, p) => acc.plus(d(p.igst)), d(0))
  );
  const totalEligibleItc = round2(d(inputCgst).plus(inputSgst).plus(inputIgst));

  const totalPurchasesTaxable = round2(
    purchases.reduce((acc, p) => acc.plus(d(p.taxableValue)), d(0))
  );
  const totalOperatingExpenses = round2(
    expenses.reduce((acc, e) => acc.plus(d(e.amount)), d(0))
  );
  const nonInventoryBusinessClaims = round2(
    purchases
      .filter((p) => p.source !== "INVENTORY")
      .reduce((acc, p) => acc.plus(d(p.taxableValue)), d(0))
  );

  const netProfit = round2(d(grossProfit).minus(totalOperatingExpenses));
  const netGstPayable = round2(d(totalOutputGst).minus(totalEligibleItc));

  return {
    totalSalesTaxable,
    totalSalesGrand,
    outputCgst,
    outputSgst,
    outputIgst,
    totalOutputGst,
    totalCogs,
    grossProfit,
    totalPurchasesTaxable,
    inputCgst,
    inputSgst,
    inputIgst,
    totalEligibleItc,
    totalOperatingExpenses,
    nonInventoryBusinessClaims,
    netProfit,
    netGstPayable,
  };
}

export function exportPreAuditExcel(params: {
  business: BusinessProfile;
  invoices: Invoice[];
  purchases: PurchaseClaim[];
  expenses: Expense[];
  cashBank: CashBankTxn[];
}) {
  const { business, invoices, purchases, expenses, cashBank } = params;
  const summary = computePreAuditSummary(invoices, purchases, expenses);
  const flags = runPreAuditChecks(invoices, purchases, expenses);

  const wb = XLSX.utils.book_new();

  // Sheet 1: Executive Pre-Audit & P&L + GST Summary
  const summaryRows = [
    ["TaxAI Pre-Audit Pack", ""],
    ["Business Name", business.businessName],
    ["GSTIN", business.gstin || "Unregistered"],
    ["State Code", business.stateCode],
    ["Financial Year", business.financialYear],
    ["Generated On", new Date().toLocaleString("en-IN")],
    ["", ""],
    ["PROFIT & LOSS SUMMARY (INR)", "Amount"],
    ["Total Taxable Sales (Revenue)", summary.totalSalesTaxable],
    ["Less: Cost of Goods Sold (COGS from Purchase Prices)", summary.totalCogs],
    ["Gross Profit", summary.grossProfit],
    ["Less: Operating Expenses", summary.totalOperatingExpenses],
    ["Estimated Net Profit (Before Income Tax)", summary.netProfit],
    ["", ""],
    ["GST SUMMARY (GSTR-1 & GSTR-3B DRAFT)", "Amount"],
    ["Output CGST", summary.outputCgst],
    ["Output SGST", summary.outputSgst],
    ["Output IGST", summary.outputIgst],
    ["Total Output GST Liability", summary.totalOutputGst],
    ["Eligible Input Tax Credit (CGST)", summary.inputCgst],
    ["Eligible Input Tax Credit (SGST)", summary.inputSgst],
    ["Eligible Input Tax Credit (IGST)", summary.inputIgst],
    ["Total Eligible ITC", summary.totalEligibleItc],
    ["Net GST Payable / (Credit Carried Forward)", summary.netGstPayable],
  ];
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(summaryRows), "Summary_PnL_GST");

  // Sheet 2: GSTR-1 Sales Register
  const salesRows = invoices.map((inv) => ({
    Invoice_No: inv.invoiceNo,
    Date: inv.invoiceDate,
    Type: inv.isB2B ? "B2B" : "B2C",
    Party_Name: inv.partyName,
    Buyer_GSTIN: inv.partyGstin || "",
    Place_Of_Supply_State: inv.partyStateCode,
    Payment_Mode: inv.paymentMode,
    Taxable_Value: inv.taxableTotal,
    CGST: inv.cgstTotal,
    SGST: inv.sgstTotal,
    IGST: inv.igstTotal,
    Grand_Total: inv.grandTotal,
    COGS: inv.totalCogs,
    Gross_Profit: inv.grossProfit,
  }));
  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.json_to_sheet(salesRows.length ? salesRows : [{ Note: "No sales yet" }]),
    "GSTR1_Sales"
  );

  // Sheet 3: Purchases & External Tax Claims (GSTR-2B / ITC)
  const purchaseRows = purchases.map((p) => ({
    Date: p.invoiceDate,
    Invoice_No: p.invoiceNo,
    Vendor_Name: p.vendorName,
    Vendor_GSTIN: p.vendorGstin || "",
    HSN_SAC: p.hsnSac,
    Description: p.description,
    Claim_Classification: p.claimType,
    Taxable_Value: p.taxableValue,
    GST_Rate_Pct: p.gstRate,
    CGST: p.cgst,
    SGST: p.sgst,
    IGST: p.igst,
    Total_Amount: p.totalAmount,
    Payment_Mode: p.paymentMode,
    Source: p.source,
  }));
  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.json_to_sheet(
      purchaseRows.length ? purchaseRows : [{ Note: "No purchases recorded" }]
    ),
    "Purchases_and_ITC"
  );

  // Sheet 4: Expenses Register
  const expRows = expenses.map((e) => ({
    Date: e.expenseDate,
    Category: e.category,
    Description: e.description,
    Amount: e.amount,
    Payment_Mode: e.paymentMode,
    Tax_Claim_Eligible: e.taxClaimEligible ? "YES" : "NO",
  }));
  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.json_to_sheet(expRows.length ? expRows : [{ Note: "No expenses recorded" }]),
    "Expenses_Register"
  );

  // Sheet 5: Cash & Bank Ledger
  const cbRows = cashBank.map((t) => ({
    Date: t.txnDate,
    Account: t.account,
    Direction: t.direction,
    Amount: t.amount,
    Category: t.category,
    Note: t.note,
  }));
  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.json_to_sheet(cbRows.length ? cbRows : [{ Note: "No cash/bank entries" }]),
    "Cash_Bank_Ledger"
  );

  // Sheet 6: Automated Pre-Audit Flags
  const flagRows = flags.map((f) => ({
    Severity: f.severity,
    Code: f.code,
    Reference: f.recordRef,
    Audit_Observation: f.message,
  }));
  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.json_to_sheet(
      flagRows.length
        ? flagRows
        : [{ Severity: "OK", Code: "CLEAN", Reference: "-", Audit_Observation: "No compliance flags detected." }]
    ),
    "PreAudit_Flags"
  );

  const safeName = business.businessName.replace(/[^a-zA-Z0-9]/g, "_");
  XLSX.writeFile(wb, `TaxAI_PreAudit_${safeName}_${business.financialYear.replace(/\s+/g, "")}.xlsx`);
}
