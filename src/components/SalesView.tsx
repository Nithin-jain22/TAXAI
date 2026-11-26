"use client";

import React, { useState } from "react";
import { Eye, Printer, X } from "lucide-react";
import { useTaxAI } from "@/lib/store";
import { formatINR } from "@/lib/money";
import { INDIAN_STATES } from "@/lib/gst";
import { Invoice } from "@/lib/types";

export function SalesView() {
  const { business, invoices } = useTaxAI();
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);

  return (
    <div className="space-y-6">
      <div className="no-print">
        <h2 className="text-2xl font-bold text-slate-900">Sales Register</h2>
        <p className="text-sm text-slate-500">
          All GST invoices issued via POS — click View / Print to open or reprint any bill.
        </p>
      </div>

      {/* Selected Invoice Preview & Reprint Panel */}
      {selectedInvoice && (
        <div className="bg-white border-2 border-indigo-500 rounded-xl p-6 shadow-md">
          <div className="flex justify-between items-start mb-4">
            <div>
              <h3 className="text-xl font-bold text-slate-900">
                {business?.businessName} — TAX INVOICE
              </h3>
              <p className="text-xs text-slate-600">
                GSTIN: {business?.gstin || "Unregistered"} | State: {business?.stateCode} (
                {INDIAN_STATES[business?.stateCode || "29"]})
              </p>
            </div>
            <div className="flex gap-2 no-print">
              <button
                onClick={() => window.print()}
                className="bg-slate-900 hover:bg-slate-800 text-white px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5"
              >
                <Printer className="w-4 h-4" /> Reprint / Save PDF
              </button>
              <button
                onClick={() => setSelectedInvoice(null)}
                className="border border-slate-300 hover:bg-slate-50 px-3 py-1.5 rounded-lg text-xs flex items-center gap-1"
              >
                <X className="w-3.5 h-3.5" /> Close
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 text-xs mb-4 bg-slate-50 p-3 rounded-lg">
            <div>
              <p>
                <strong>Bill To:</strong> {selectedInvoice.partyName}
              </p>
              <p>
                <strong>Buyer GSTIN:</strong>{" "}
                {selectedInvoice.partyGstin || "B2C / Unregistered"}
              </p>
              <p>
                <strong>Place of Supply:</strong> {selectedInvoice.partyStateCode} (
                {INDIAN_STATES[selectedInvoice.partyStateCode] || "—"})
              </p>
            </div>
            <div className="text-right">
              <p>
                <strong>Invoice No:</strong> {selectedInvoice.invoiceNo}
              </p>
              <p>
                <strong>Date:</strong> {selectedInvoice.invoiceDate}
              </p>
              <p>
                <strong>Payment Mode:</strong> {selectedInvoice.paymentMode}
              </p>
            </div>
          </div>

          <table className="w-full text-xs border-collapse mb-4">
            <thead>
              <tr className="border-b border-slate-300 text-left">
                <th className="py-1.5">Item</th>
                <th className="py-1.5">HSN/SAC</th>
                <th className="py-1.5">Qty</th>
                <th className="py-1.5">Rate</th>
                <th className="py-1.5">Disc</th>
                <th className="py-1.5">Taxable</th>
                <th className="py-1.5">GST</th>
                <th className="py-1.5 text-right">Total</th>
              </tr>
            </thead>
            <tbody>
              {selectedInvoice.items.map((li, idx) => (
                <tr key={idx} className="border-b border-slate-100">
                  <td className="py-1.5 font-medium">{li.name}</td>
                  <td className="py-1.5 font-mono">{li.hsnSac}</td>
                  <td className="py-1.5">
                    {li.qty} {li.unit}
                  </td>
                  <td className="py-1.5">{formatINR(li.unitSellingPrice)}</td>
                  <td className="py-1.5">{li.discountPct ? `${li.discountPct}%` : "—"}</td>
                  <td className="py-1.5">{formatINR(li.taxableValue)}</td>
                  <td className="py-1.5">{li.gstRate}%</td>
                  <td className="py-1.5 text-right font-medium">{formatINR(li.lineTotal)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="flex justify-end">
            <div className="w-64 text-xs space-y-1">
              <div className="flex justify-between">
                <span>Taxable Total:</span>
                <span>{formatINR(selectedInvoice.taxableTotal)}</span>
              </div>
              {selectedInvoice.igstTotal > 0 ? (
                <div className="flex justify-between">
                  <span>IGST:</span>
                  <span>{formatINR(selectedInvoice.igstTotal)}</span>
                </div>
              ) : (
                <>
                  <div className="flex justify-between">
                    <span>CGST:</span>
                    <span>{formatINR(selectedInvoice.cgstTotal)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>SGST:</span>
                    <span>{formatINR(selectedInvoice.sgstTotal)}</span>
                  </div>
                </>
              )}
              <div className="flex justify-between font-bold text-sm border-t border-slate-300 pt-1">
                <span>Grand Total:</span>
                <span>{formatINR(selectedInvoice.grandTotal)}</span>
              </div>
              {business?.upiId && (
                <p className="text-[11px] text-slate-500 pt-1">
                  Pay via UPI: {business.upiId}
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Sales Table */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto no-print">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 text-slate-600 text-xs uppercase border-b border-slate-200">
            <tr>
              <th className="px-4 py-3">Invoice No</th>
              <th className="px-4 py-3">Date</th>
              <th className="px-4 py-3">Party</th>
              <th className="px-4 py-3">Type</th>
              <th className="px-4 py-3">Mode</th>
              <th className="px-4 py-3">Taxable</th>
              <th className="px-4 py-3">GST</th>
              <th className="px-4 py-3">Grand Total</th>
              <th className="px-4 py-3 text-right">Bill</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {invoices.length === 0 ? (
              <tr>
                <td colSpan={9} className="px-4 py-8 text-center text-slate-400">
                  No sales invoices yet. Create one in GST POS Billing.
                </td>
              </tr>
            ) : (
              invoices.map((inv) => (
                <tr
                  key={inv.id}
                  className={`hover:bg-slate-50 ${
                    selectedInvoice?.id === inv.id ? "bg-indigo-50/60" : ""
                  }`}
                >
                  <td className="px-4 py-3 font-mono font-medium">{inv.invoiceNo}</td>
                  <td className="px-4 py-3">{inv.invoiceDate}</td>
                  <td className="px-4 py-3">
                    <p className="font-medium text-slate-900">{inv.partyName}</p>
                    {inv.partyGstin && (
                      <p className="text-xs font-mono text-slate-500">{inv.partyGstin}</p>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <span className="text-xs px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 font-medium">
                      {inv.isB2B ? "B2B" : "B2C"}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs">{inv.paymentMode}</td>
                  <td className="px-4 py-3">{formatINR(inv.taxableTotal)}</td>
                  <td className="px-4 py-3">
                    {formatINR(inv.cgstTotal + inv.sgstTotal + inv.igstTotal)}
                  </td>
                  <td className="px-4 py-3 font-semibold">{formatINR(inv.grandTotal)}</td>
                  <td className="px-4 py-3 text-right">
                    <button
                      onClick={() => {
                        setSelectedInvoice(inv);
                        window.scrollTo({ top: 0, behavior: "smooth" });
                      }}
                      className="inline-flex items-center gap-1.5 text-xs bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 px-2.5 py-1.5 rounded-lg font-medium"
                    >
                      <Eye className="w-3.5 h-3.5" /> View / Print
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
