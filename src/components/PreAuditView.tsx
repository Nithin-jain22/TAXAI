"use client";

import React, { useState } from "react";
import {
  FileSpreadsheet,
  Upload,
  Plus,
  AlertTriangle,
  CheckCircle2,
  Trash2,
  Sparkles,
} from "lucide-react";
import { useTaxAI } from "@/lib/store";
import { GST_RATES } from "@/lib/gst";
import { d, formatINR, round2 } from "@/lib/money";
import {
  computePreAuditSummary,
  exportPreAuditExcel,
  runPreAuditChecks,
} from "@/lib/preaudit";
import { ClaimType, PaymentMode } from "@/lib/types";

const CLAIM_LABELS: Record<ClaimType, string> = {
  ITC_ELIGIBLE_INPUT: "ITC Eligible — Inputs / Stock",
  ITC_ELIGIBLE_CAPITAL: "ITC Eligible — Capital Goods (Laptop/Equipment)",
  ITC_ELIGIBLE_SERVICE: "ITC Eligible — Input Services (Software/CA/Ads)",
  BLOCKED_CREDIT_17_5: "Blocked Credit u/s 17(5) (Food/Personal — No ITC)",
  ITR_DEDUCTIBLE_ONLY: "Non-GST Business Purchase (ITR/P&L Deductible Only)",
};

export function PreAuditView() {
  const {
    business,
    invoices,
    purchases,
    expenses,
    cashBank,
    addPurchaseClaim,
    deletePurchaseClaim,
  } = useTaxAI();

  const [vendorName, setVendorName] = useState("");
  const [vendorGstin, setVendorGstin] = useState("");
  const [invoiceNo, setInvoiceNo] = useState("");
  const [invoiceDate, setInvoiceDate] = useState(new Date().toISOString().slice(0, 10));
  const [hsnSac, setHsnSac] = useState("");
  const [description, setDescription] = useState("");
  const [claimType, setClaimType] = useState<ClaimType>("ITC_ELIGIBLE_INPUT");
  const [taxableValue, setTaxableValue] = useState("");
  const [gstRate, setGstRate] = useState(18);
  const [isInterState, setIsInterState] = useState(false);
  const [paymentMode, setPaymentMode] = useState<PaymentMode>("BANK_UPI");
  const [ocrStatus, setOcrStatus] = useState("");
  const [ocrLoading, setOcrLoading] = useState(false);

  const summary = computePreAuditSummary(invoices, purchases, expenses);
  const flags = runPreAuditChecks(invoices, purchases, expenses);

  const handleOcrUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setOcrLoading(true);
    setOcrStatus("Scanning bill with AI OCR...");
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/ocr", { method: "POST", body: fd });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "OCR failed");

      const data = json.data;
      setVendorName(data.vendorName || "");
      setVendorGstin(data.vendorGstin || "");
      setInvoiceNo(data.invoiceNo || "");
      setInvoiceDate(data.invoiceDate || new Date().toISOString().slice(0, 10));
      setHsnSac(data.hsnSac || "");
      setDescription(data.description || "");
      setTaxableValue(String(data.taxableValue || ""));
      setGstRate(Number(data.gstRate) || 18);
      setIsInterState(Boolean(data.isInterState));
      if (data.suggestedClaimType) setClaimType(data.suggestedClaimType);

      setOcrStatus(
        json.mode === "GEMINI_LIVE"
          ? "Extracted live using Gemini Free Tier! Verify fields and save."
          : "Demo OCR filled sample fields (add GEMINI_API_KEY in .env.local for live bill scanning)."
      );
    } catch (err: unknown) {
      setOcrStatus(err instanceof Error ? err.message : "OCR error");
    } finally {
      setOcrLoading(false);
    }
  };

  const handleAddPurchase = (e: React.FormEvent) => {
    e.preventDefault();
    const taxBase = d(Number(taxableValue) || 0);
    const effectiveRate = claimType === "ITR_DEDUCTIBLE_ONLY" ? 0 : gstRate;
    const totalGst = taxBase.mul(effectiveRate).div(100);
    const cgst = isInterState ? 0 : round2(totalGst.div(2));
    const sgst = isInterState ? 0 : round2(totalGst.div(2));
    const igst = isInterState ? round2(totalGst) : 0;
    const totalAmount = round2(taxBase.plus(totalGst));

    addPurchaseClaim({
      vendorName: vendorName.trim(),
      vendorGstin: vendorGstin.trim().toUpperCase(),
      invoiceNo: invoiceNo.trim(),
      invoiceDate,
      hsnSac: hsnSac.trim(),
      description: description.trim(),
      claimType,
      taxableValue: round2(taxBase),
      gstRate: effectiveRate,
      cgst,
      sgst,
      igst,
      totalAmount,
      paymentMode,
      source: ocrStatus ? "OCR" : "MANUAL",
    });

    setVendorName("");
    setVendorGstin("");
    setInvoiceNo("");
    setHsnSac("");
    setDescription("");
    setTaxableValue("");
    setOcrStatus("");
  };

  const handleExport = () => {
    if (!business) return;
    exportPreAuditExcel({ business, invoices, purchases, expenses, cashBank });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">
            Part 2: Pre-Auditing & Tax Claim Engine
          </h2>
          <p className="text-sm text-slate-500">
            Consolidate all POS sales, stock purchases, and external business tax claims into a CA-ready Pre-Audit file.
          </p>
        </div>

        <button
          onClick={handleExport}
          className="bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-2.5 rounded-xl font-semibold text-sm flex items-center gap-2 shadow-sm"
        >
          <FileSpreadsheet className="w-4 h-4" />
          Download CA Pre-Audit Excel (.xlsx)
        </button>
      </div>

      {/* Executive Pre-Audit Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200">
          <p className="text-xs text-slate-500 uppercase font-medium">Sales (GSTR-1 Taxable)</p>
          <p className="text-xl font-bold text-slate-900 mt-1">
            {formatINR(summary.totalSalesTaxable)}
          </p>
          <p className="text-xs text-slate-500 mt-0.5">
            Output GST: {formatINR(summary.totalOutputGst)}
          </p>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200">
          <p className="text-xs text-slate-500 uppercase font-medium">Purchases & Claims</p>
          <p className="text-xl font-bold text-slate-900 mt-1">
            {formatINR(summary.totalPurchasesTaxable)}
          </p>
          <p className="text-xs text-emerald-700 mt-0.5 font-medium">
            Eligible ITC: {formatINR(summary.totalEligibleItc)}
          </p>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200">
          <p className="text-xs text-slate-500 uppercase font-medium">Net GST Payable</p>
          <p className="text-xl font-bold text-orange-700 mt-1">
            {formatINR(summary.netGstPayable)}
          </p>
          <p className="text-xs text-slate-500 mt-0.5">Output GST − Eligible ITC</p>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200">
          <p className="text-xs text-slate-500 uppercase font-medium">Pre-Audit Health</p>
          <p className="text-xl font-bold text-slate-900 mt-1">
            {flags.filter((f) => f.severity === "HIGH").length} High Flag(s)
          </p>
          <p className="text-xs text-slate-500 mt-0.5">
            {flags.length === 0 ? "Ready for CA Sign-off" : "Review flags below"}
          </p>
        </div>
      </div>

      {/* Add External Business Purchase / Tax Claim Form + AI OCR */}
      <form
        onSubmit={handleAddPurchase}
        className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-semibold text-slate-900">
              Add Business Purchase / External Tax Claim
            </h3>
            <p className="text-xs text-slate-500">
              Add stock restocks, laptops, furniture, software, or any other business bill eligible for ITC / ITR claim.
            </p>
          </div>
          <label className="cursor-pointer bg-orange-50 hover:bg-orange-100 border border-orange-200 text-orange-700 px-3.5 py-2 rounded-lg text-xs font-semibold flex items-center gap-2">
            <Upload className="w-4 h-4" />
            {ocrLoading ? "Scanning..." : "Scan Bill Image (AI OCR)"}
            <input
              type="file"
              accept="image/*"
              onChange={handleOcrUpload}
              className="hidden"
            />
          </label>
        </div>

        {ocrStatus && (
          <div className="text-xs bg-orange-50 text-orange-800 px-3 py-2 rounded-lg flex items-center gap-2">
            <Sparkles className="w-4 h-4 shrink-0" />
            {ocrStatus}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <input
            required
            placeholder="Vendor / Supplier Name *"
            value={vendorName}
            onChange={(e) => setVendorName(e.target.value)}
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
          />
          <input
            placeholder="Vendor GSTIN (15 chars)"
            value={vendorGstin}
            onChange={(e) => setVendorGstin(e.target.value.toUpperCase().slice(0, 15))}
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm uppercase"
          />
          <input
            required
            placeholder="Bill / Invoice No *"
            value={invoiceNo}
            onChange={(e) => setInvoiceNo(e.target.value)}
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
          />
          <input
            type="date"
            value={invoiceDate}
            onChange={(e) => setInvoiceDate(e.target.value)}
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
          />

          <input
            required
            placeholder="Item / Purchase Description *"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm md:col-span-2"
          />
          <input
            placeholder="HSN / SAC Code"
            value={hsnSac}
            onChange={(e) => setHsnSac(e.target.value)}
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
          />
          <select
            value={claimType}
            onChange={(e) => setClaimType(e.target.value as ClaimType)}
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
          >
            {Object.entries(CLAIM_LABELS).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>

          <input
            required
            type="number"
            step="0.01"
            placeholder="Taxable Amount (₹) *"
            value={taxableValue}
            onChange={(e) => setTaxableValue(e.target.value)}
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
          />
          <select
            value={gstRate}
            onChange={(e) => setGstRate(Number(e.target.value))}
            disabled={claimType === "ITR_DEDUCTIBLE_ONLY"}
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
          >
            {GST_RATES.map((r) => (
              <option key={r} value={r}>
                GST {r}%
              </option>
            ))}
          </select>
          <select
            value={paymentMode}
            onChange={(e) => setPaymentMode(e.target.value as PaymentMode)}
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
          >
            <option value="BANK_UPI">Bank / UPI</option>
            <option value="CASH">Cash</option>
            <option value="CREDIT">Credit</option>
          </select>
          <label className="flex items-center gap-2 text-xs text-slate-700 px-2">
            <input
              type="checkbox"
              checked={isInterState}
              onChange={(e) => setIsInterState(e.target.checked)}
              className="accent-orange-600"
            />
            Inter-State Bill (IGST)
          </label>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            className="bg-orange-600 hover:bg-orange-700 text-white px-5 py-2 rounded-lg text-sm font-medium flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" /> Add to Pre-Audit Purchase Register
          </button>
        </div>
      </form>

      {/* Automated Pre-Audit Compliance Flags */}
      <div className="bg-white p-5 rounded-xl border border-slate-200 space-y-3">
        <h3 className="font-semibold text-slate-900 flex items-center gap-2">
          {flags.length === 0 ? (
            <CheckCircle2 className="w-5 h-5 text-emerald-600" />
          ) : (
            <AlertTriangle className="w-5 h-5 text-amber-500" />
          )}
          Automated Pre-Audit Health Checks ({flags.length})
        </h3>
        {flags.length === 0 ? (
          <p className="text-sm text-emerald-700 bg-emerald-50 p-3 rounded-lg">
            Zero issues detected across sales, purchases, GSTINs, HSN codes, and Sec 40A(3) cash limits. Ready for CA export!
          </p>
        ) : (
          <div className="space-y-2">
            {flags.map((f, idx) => (
              <div
                key={idx}
                className={`text-xs p-3 rounded-lg border ${
                  f.severity === "HIGH"
                    ? "bg-rose-50 border-rose-200 text-rose-900"
                    : f.severity === "MEDIUM"
                    ? "bg-amber-50 border-amber-200 text-amber-900"
                    : "bg-sky-50 border-sky-200 text-sky-900"
                }`}
              >
                <strong>
                  [{f.severity} • {f.code}]
                </strong>{" "}
                {f.message}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Purchase & Tax Claims Table */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
        <div className="p-4 border-b border-slate-200 font-semibold text-slate-900">
          All Purchases & Business Tax Claims ({purchases.length})
        </div>
        <table className="w-full text-xs text-left">
          <thead className="bg-slate-50 text-slate-600 uppercase border-b border-slate-200">
            <tr>
              <th className="px-4 py-3">Date / Inv</th>
              <th className="px-4 py-3">Vendor & GSTIN</th>
              <th className="px-4 py-3">Description & Claim Type</th>
              <th className="px-4 py-3">Taxable</th>
              <th className="px-4 py-3">GST (ITC)</th>
              <th className="px-4 py-3">Total</th>
              <th className="px-4 py-3"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {purchases.map((p) => (
              <tr key={p.id}>
                <td className="px-4 py-3">
                  <p className="font-mono font-medium">{p.invoiceNo}</p>
                  <p className="text-slate-500">{p.invoiceDate}</p>
                </td>
                <td className="px-4 py-3">
                  <p className="font-medium text-slate-900">{p.vendorName}</p>
                  <p className="font-mono text-slate-500">{p.vendorGstin || "No GSTIN"}</p>
                </td>
                <td className="px-4 py-3">
                  <p className="text-slate-900">{p.description}</p>
                  <span
                    className={`inline-block mt-1 px-2 py-0.5 rounded text-[11px] font-medium ${
                      p.claimType.startsWith("ITC_ELIGIBLE")
                        ? "bg-emerald-50 text-emerald-700"
                        : p.claimType === "BLOCKED_CREDIT_17_5"
                        ? "bg-rose-50 text-rose-700"
                        : "bg-slate-100 text-slate-700"
                    }`}
                  >
                    {p.claimType}
                  </span>
                </td>
                <td className="px-4 py-3">{formatINR(p.taxableValue)}</td>
                <td className="px-4 py-3 font-medium text-emerald-700">
                  {formatINR(p.cgst + p.sgst + p.igst)}
                </td>
                <td className="px-4 py-3 font-semibold">{formatINR(p.totalAmount)}</td>
                <td className="px-4 py-3 text-right">
                  <button
                    onClick={() => deletePurchaseClaim(p.id)}
                    className="text-slate-400 hover:text-red-600"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
