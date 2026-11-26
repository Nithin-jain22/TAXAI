"use client";

import React, { useState } from "react";
import { Building2, CheckCircle2 } from "lucide-react";
import { useTaxAI } from "@/lib/store";
import { INDIAN_STATES, extractStateFromGSTIN, validateGSTIN } from "@/lib/gst";
import { BusinessProfile } from "@/lib/types";

export function OnboardingScreen() {
  const { phone, saveBusiness } = useTaxAI();
  const [businessName, setBusinessName] = useState("");
  const [gstin, setGstin] = useState("");
  const [stateCode, setStateCode] = useState("29");
  const [businessType, setBusinessType] =
    useState<BusinessProfile["businessType"]>("Retail");
  const [financialYear, setFinancialYear] = useState("FY 2026-27");
  const [invoicePrefix, setInvoicePrefix] = useState("TX-2627-");
  const [upiId, setUpiId] = useState("");
  const [openingCash, setOpeningCash] = useState("15000");
  const [openingBank, setOpeningBank] = useState("85000");
  const [loadDemoData, setLoadDemoData] = useState(true);
  const [error, setError] = useState("");

  const handleGstinChange = (val: string) => {
    const up = val.toUpperCase().slice(0, 15);
    setGstin(up);
    const extracted = extractStateFromGSTIN(up);
    if (extracted) setStateCode(extracted);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (gstin.trim() && !validateGSTIN(gstin)) {
      setError("GSTIN format looks invalid (expected 15 chars like 29ABCDE1234F1Z5). Leave blank if unregistered.");
      return;
    }
    saveBusiness(
      {
        businessName: businessName.trim(),
        ownerPhone: phone || "+919876543210",
        gstin: gstin.trim().toUpperCase(),
        stateCode,
        businessType,
        financialYear,
        invoicePrefix: invoicePrefix.trim() || "INV-",
        upiId: upiId.trim(),
        openingCash: Number(openingCash) || 0,
        openingBank: Number(openingBank) || 0,
      },
      loadDemoData
    );
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <div className="w-full max-w-2xl bg-white rounded-2xl shadow-lg border border-slate-200 p-8">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center">
            <Building2 className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900">Set Up Your Business Profile</h1>
            <p className="text-sm text-slate-500">
              Logged in as <span className="font-medium text-slate-700">{phone}</span>
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Business / Shop Name *
              </label>
              <input
                required
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
                placeholder="e.g., Sri Lakshmi Electronics"
                className="w-full px-3 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                GSTIN (Optional for Unregistered)
              </label>
              <input
                value={gstin}
                onChange={(e) => handleGstinChange(e.target.value)}
                placeholder="29ABCDE1234F1Z5"
                className="w-full px-3 py-2.5 border border-slate-300 rounded-lg uppercase focus:ring-2 focus:ring-indigo-500 outline-none"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Home State (for CGST/SGST vs IGST)
              </label>
              <select
                value={stateCode}
                onChange={(e) => setStateCode(e.target.value)}
                className="w-full px-3 py-2.5 border border-slate-300 rounded-lg bg-white"
              >
                {Object.entries(INDIAN_STATES).map(([code, name]) => (
                  <option key={code} value={code}>
                    {code} — {name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Business Type
              </label>
              <select
                value={businessType}
                onChange={(e) =>
                  setBusinessType(e.target.value as BusinessProfile["businessType"])
                }
                className="w-full px-3 py-2.5 border border-slate-300 rounded-lg bg-white"
              >
                <option value="Retail">Retail</option>
                <option value="Wholesale">Wholesale</option>
                <option value="Services">Services</option>
                <option value="Manufacturing">Manufacturing</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Financial Year
              </label>
              <input
                value={financialYear}
                onChange={(e) => setFinancialYear(e.target.value)}
                className="w-full px-3 py-2.5 border border-slate-300 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Invoice Prefix
              </label>
              <input
                value={invoicePrefix}
                onChange={(e) => setInvoicePrefix(e.target.value)}
                className="w-full px-3 py-2.5 border border-slate-300 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Opening Cash Balance (₹)
              </label>
              <input
                type="number"
                value={openingCash}
                onChange={(e) => setOpeningCash(e.target.value)}
                className="w-full px-3 py-2.5 border border-slate-300 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Opening Bank / UPI Balance (₹)
              </label>
              <input
                type="number"
                value={openingBank}
                onChange={(e) => setOpeningBank(e.target.value)}
                className="w-full px-3 py-2.5 border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Business UPI ID (shown on GST Bills)
            </label>
            <input
              value={upiId}
              onChange={(e) => setUpiId(e.target.value)}
              placeholder="shopname@okicici"
              className="w-full px-3 py-2.5 border border-slate-300 rounded-lg"
            />
          </div>

          <label className="flex items-center gap-2.5 p-3 rounded-lg bg-slate-50 border border-slate-200 cursor-pointer">
            <input
              type="checkbox"
              checked={loadDemoData}
              onChange={(e) => setLoadDemoData(e.target.checked)}
              className="w-4 h-4 accent-indigo-600"
            />
            <span className="text-sm text-slate-700">
              Pre-load sample items, parties, sales, purchases & expenses so I can test POS & Pre-Audit immediately
            </span>
          </label>

          {error && <p className="text-sm text-red-600">{error}</p>}

          <button
            type="submit"
            className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-3 rounded-xl flex items-center justify-center gap-2 transition"
          >
            <CheckCircle2 className="w-5 h-5" />
            Launch TaxAI Workspace
          </button>
        </form>
      </div>
    </div>
  );
}
