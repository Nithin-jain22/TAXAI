"use client";

import React, { useState } from "react";
import { Plus, Trash2, Printer, CheckCircle2 } from "lucide-react";
import { useTaxAI } from "@/lib/store";
import { calcLineTotals, d, formatINR, round2 } from "@/lib/money";
import { INDIAN_STATES } from "@/lib/gst";
import { Invoice, InvoiceLineItem, PaymentMode } from "@/lib/types";

interface CartRow {
  itemId: string;
  qty: number;
  discountPct: number;
}

export function PosBillingView() {
  const { business, items, parties, createInvoice, activeRole } = useTaxAI();
  const [selectedPartyId, setSelectedPartyId] = useState<string>("WALKIN");
  const [walkinName, setWalkinName] = useState("Walk-in Customer");
  const [paymentMode, setPaymentMode] = useState<PaymentMode>("BANK_UPI");
  const [cart, setCart] = useState<CartRow[]>([]);
  const [search, setSearch] = useState("");
  const [lastInvoice, setLastInvoice] = useState<Invoice | null>(null);

  const selectedParty =
    selectedPartyId !== "WALKIN"
      ? parties.find((p) => p.id === selectedPartyId) || null
      : null;

  const partyStateCode = selectedParty?.stateCode || business?.stateCode || "29";
  const isInterState = partyStateCode !== (business?.stateCode || "29");

  const addToCart = (itemId: string) => {
    setCart((prev) => {
      const exists = prev.find((c) => c.itemId === itemId);
      if (exists) {
        return prev.map((c) => (c.itemId === itemId ? { ...c, qty: c.qty + 1 } : c));
      }
      return [...prev, { itemId, qty: 1, discountPct: 0 }];
    });
  };

  const computedLines: InvoiceLineItem[] = cart
    .map((row) => {
      const item = items.find((i) => i.id === row.itemId);
      if (!item) return null;
      const calc = calcLineTotals({
        qty: row.qty,
        unitPurchasePrice: item.purchasePrice,
        unitSellingPrice: item.sellingPrice,
        discountPct: row.discountPct,
        gstRate: item.gstRate,
        isInterState,
      });
      return {
        itemId: item.id,
        name: item.name,
        hsnSac: item.hsnSac,
        qty: row.qty,
        unit: item.unit,
        unitPurchasePrice: item.purchasePrice,
        unitSellingPrice: item.sellingPrice,
        discountPct: row.discountPct,
        gstRate: item.gstRate,
        ...calc,
      };
    })
    .filter((x): x is InvoiceLineItem => x !== null);

  const taxableTotal = round2(
    computedLines.reduce((a, l) => a.plus(d(l.taxableValue)), d(0))
  );
  const cgstTotal = round2(computedLines.reduce((a, l) => a.plus(d(l.cgst)), d(0)));
  const sgstTotal = round2(computedLines.reduce((a, l) => a.plus(d(l.sgst)), d(0)));
  const igstTotal = round2(computedLines.reduce((a, l) => a.plus(d(l.igst)), d(0)));
  const grandTotal = round2(computedLines.reduce((a, l) => a.plus(d(l.lineTotal)), d(0)));
  const totalCogs = round2(computedLines.reduce((a, l) => a.plus(d(l.lineCogs)), d(0)));
  const grossProfit = round2(computedLines.reduce((a, l) => a.plus(d(l.lineProfit)), d(0)));

  const handleCheckout = () => {
    if (computedLines.length === 0) return;
    const inv = createInvoice({
      invoiceDate: new Date().toISOString().slice(0, 10),
      partyId: selectedParty?.id || null,
      partyName: selectedParty?.name || walkinName || "Walk-in Customer",
      partyGstin: selectedParty?.gstin || "",
      partyStateCode,
      isB2B: Boolean(selectedParty?.gstin),
      paymentMode,
      taxableTotal,
      cgstTotal,
      sgstTotal,
      igstTotal,
      grandTotal,
      totalCogs,
      grossProfit,
      items: computedLines,
    });
    setLastInvoice(inv);
    setCart([]);
  };

  const filteredItems = items.filter(
    (i) =>
      i.name.toLowerCase().includes(search.toLowerCase()) ||
      i.hsnSac.includes(search) ||
      i.category.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="no-print">
        <h2 className="text-2xl font-bold text-slate-900">GST POS Billing</h2>
        <p className="text-sm text-slate-500">
          Automatic {isInterState ? "Inter-State (IGST)" : "Intra-State (CGST + SGST)"} tax split & real-time profit tracking.
        </p>
      </div>

      {/* Printable Last Invoice Modal/Banner */}
      {lastInvoice && (
        <div className="bg-white border-2 border-emerald-500 rounded-xl p-6 shadow-md">
          <div className="flex justify-between items-start mb-4">
            <div>
              <div className="flex items-center gap-2 text-emerald-700 font-bold text-lg no-print">
                <CheckCircle2 className="w-5 h-5" /> Invoice {lastInvoice.invoiceNo} Generated!
              </div>
              <h3 className="text-xl font-bold text-slate-900 mt-1">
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
                className="bg-slate-900 text-white px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5"
              >
                <Printer className="w-4 h-4" /> Print / Save PDF
              </button>
              <button
                onClick={() => setLastInvoice(null)}
                className="border border-slate-300 px-3 py-1.5 rounded-lg text-xs"
              >
                Close
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 text-xs mb-4 bg-slate-50 p-3 rounded-lg">
            <div>
              <p><strong>Bill To:</strong> {lastInvoice.partyName}</p>
              <p><strong>Buyer GSTIN:</strong> {lastInvoice.partyGstin || "B2C / Unregistered"}</p>
            </div>
            <div className="text-right">
              <p><strong>Invoice No:</strong> {lastInvoice.invoiceNo}</p>
              <p><strong>Date:</strong> {lastInvoice.invoiceDate} | <strong>Mode:</strong> {lastInvoice.paymentMode}</p>
            </div>
          </div>

          <table className="w-full text-xs border-collapse mb-4">
            <thead>
              <tr className="border-b border-slate-300 text-left">
                <th className="py-1.5">Item</th>
                <th className="py-1.5">HSN/SAC</th>
                <th className="py-1.5">Qty</th>
                <th className="py-1.5">Rate</th>
                <th className="py-1.5">Taxable</th>
                <th className="py-1.5">GST</th>
                <th className="py-1.5 text-right">Total</th>
              </tr>
            </thead>
            <tbody>
              {lastInvoice.items.map((li, idx) => (
                <tr key={idx} className="border-b border-slate-100">
                  <td className="py-1.5">{li.name}</td>
                  <td className="py-1.5">{li.hsnSac}</td>
                  <td className="py-1.5">{li.qty} {li.unit}</td>
                  <td className="py-1.5">{formatINR(li.unitSellingPrice)}</td>
                  <td className="py-1.5">{formatINR(li.taxableValue)}</td>
                  <td className="py-1.5">{li.gstRate}%</td>
                  <td className="py-1.5 text-right font-medium">{formatINR(li.lineTotal)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="flex justify-end">
            <div className="w-64 text-xs space-y-1">
              <div className="flex justify-between"><span>Taxable Total:</span><span>{formatINR(lastInvoice.taxableTotal)}</span></div>
              {lastInvoice.igstTotal > 0 ? (
                <div className="flex justify-between"><span>IGST:</span><span>{formatINR(lastInvoice.igstTotal)}</span></div>
              ) : (
                <>
                  <div className="flex justify-between"><span>CGST:</span><span>{formatINR(lastInvoice.cgstTotal)}</span></div>
                  <div className="flex justify-between"><span>SGST:</span><span>{formatINR(lastInvoice.sgstTotal)}</span></div>
                </>
              )}
              <div className="flex justify-between font-bold text-sm border-t border-slate-300 pt-1">
                <span>Grand Total:</span><span>{formatINR(lastInvoice.grandTotal)}</span>
              </div>
              {business?.upiId && (
                <p className="text-[11px] text-slate-500 pt-1">Pay via UPI: {business.upiId}</p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Main POS Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 no-print">
        {/* Left: Product Picker */}
        <div className="lg:col-span-5 bg-white p-5 rounded-xl border border-slate-200 space-y-4">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search item name, category or HSN/SAC..."
            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
          />
          <div className="space-y-2 max-h-[460px] overflow-y-auto">
            {filteredItems.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between p-3 rounded-lg border border-slate-200 hover:border-indigo-400 transition"
              >
                <div>
                  <p className="font-medium text-sm text-slate-900">{item.name}</p>
                  <p className="text-xs text-slate-500">
                    HSN: {item.hsnSac} • GST {item.gstRate}% • Stock: {item.stockQty} {item.unit}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-semibold text-sm">{formatINR(item.sellingPrice)}</span>
                  <button
                    onClick={() => addToCart(item.id)}
                    className="bg-indigo-600 hover:bg-indigo-700 text-white p-1.5 rounded-lg"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right: Invoice Builder */}
        <div className="lg:col-span-7 bg-white p-5 rounded-xl border border-slate-200 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div>
              <label className="text-xs font-medium text-slate-600">Customer / Party</label>
              <select
                value={selectedPartyId}
                onChange={(e) => setSelectedPartyId(e.target.value)}
                className="w-full mt-1 px-2.5 py-2 border border-slate-300 rounded-lg text-sm bg-white"
              >
                <option value="WALKIN">Walk-in (B2C)</option>
                {parties
                  .filter((p) => p.partyType !== "SUPPLIER")
                  .map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} {p.gstin ? "(B2B)" : ""}
                    </option>
                  ))}
              </select>
            </div>

            {selectedPartyId === "WALKIN" && (
              <div>
                <label className="text-xs font-medium text-slate-600">Customer Name</label>
                <input
                  value={walkinName}
                  onChange={(e) => setWalkinName(e.target.value)}
                  className="w-full mt-1 px-2.5 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
            )}

            <div>
              <label className="text-xs font-medium text-slate-600">Payment Mode</label>
              <select
                value={paymentMode}
                onChange={(e) => setPaymentMode(e.target.value as PaymentMode)}
                className="w-full mt-1 px-2.5 py-2 border border-slate-300 rounded-lg text-sm bg-white"
              >
                <option value="BANK_UPI">UPI / Bank</option>
                <option value="CASH">Cash</option>
                <option value="CREDIT" disabled={selectedPartyId === "WALKIN"}>
                  Credit (Udhaar)
                </option>
              </select>
            </div>
          </div>

          {/* Cart Table */}
          <div className="border border-slate-200 rounded-lg overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 text-slate-600 uppercase">
                <tr>
                  <th className="p-2.5">Item</th>
                  <th className="p-2.5 w-20">Qty</th>
                  <th className="p-2.5 w-20">Disc %</th>
                  <th className="p-2.5">Taxable</th>
                  <th className="p-2.5">GST</th>
                  <th className="p-2.5">Total</th>
                  <th className="p-2.5"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {computedLines.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="p-6 text-center text-slate-400">
                      Click + on items from the left to build a GST bill
                    </td>
                  </tr>
                ) : (
                  computedLines.map((line) => (
                    <tr key={line.itemId}>
                      <td className="p-2.5 font-medium">{line.name}</td>
                      <td className="p-2.5">
                        <input
                          type="number"
                          min={1}
                          value={line.qty}
                          onChange={(e) =>
                            setCart((prev) =>
                              prev.map((c) =>
                                c.itemId === line.itemId
                                  ? { ...c, qty: Math.max(1, Number(e.target.value) || 1) }
                                  : c
                              )
                            )
                          }
                          className="w-16 px-1.5 py-1 border border-slate-300 rounded"
                        />
                      </td>
                      <td className="p-2.5">
                        <input
                          type="number"
                          min={0}
                          max={100}
                          value={line.discountPct}
                          onChange={(e) =>
                            setCart((prev) =>
                              prev.map((c) =>
                                c.itemId === line.itemId
                                  ? { ...c, discountPct: Number(e.target.value) || 0 }
                                  : c
                              )
                            )
                          }
                          className="w-16 px-1.5 py-1 border border-slate-300 rounded"
                        />
                      </td>
                      <td className="p-2.5">{formatINR(line.taxableValue)}</td>
                      <td className="p-2.5">{line.gstRate}%</td>
                      <td className="p-2.5 font-semibold">{formatINR(line.lineTotal)}</td>
                      <td className="p-2.5">
                        <button
                          onClick={() =>
                            setCart((prev) => prev.filter((c) => c.itemId !== line.itemId))
                          }
                          className="text-slate-400 hover:text-red-600"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Totals & Profit Preview */}
          <div className="bg-slate-50 rounded-xl p-4 space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-slate-600">Taxable Subtotal</span>
              <span>{formatINR(taxableTotal)}</span>
            </div>
            {isInterState ? (
              <div className="flex justify-between">
                <span className="text-slate-600">IGST (Inter-State)</span>
                <span>{formatINR(igstTotal)}</span>
              </div>
            ) : (
              <>
                <div className="flex justify-between">
                  <span className="text-slate-600">CGST</span>
                  <span>{formatINR(cgstTotal)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">SGST</span>
                  <span>{formatINR(sgstTotal)}</span>
                </div>
              </>
            )}
            <div className="flex justify-between text-lg font-bold text-slate-900 border-t border-slate-200 pt-2">
              <span>Grand Total</span>
              <span>{formatINR(grandTotal)}</span>
            </div>
          </div>

          <button
            disabled={computedLines.length === 0}
            onClick={handleCheckout}
            className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 text-white font-semibold py-3 rounded-xl transition"
          >
            Generate GST Invoice & Post to Ledger
          </button>
        </div>
      </div>
    </div>
  );
}
