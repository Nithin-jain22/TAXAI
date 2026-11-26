"use client";

import React, { useEffect, useState } from "react";
import {
  TrendingUp,
  Wallet,
  Building,
  ReceiptIndianRupee,
  AlertTriangle,
  FileCheck2,
  ShoppingCart,
  Lock,
  KeyRound,
} from "lucide-react";
import { useTaxAI } from "@/lib/store";
import { formatINR, d, round2 } from "@/lib/money";
import { computePreAuditSummary, runPreAuditChecks } from "@/lib/preaudit";

const PIN_STORAGE_KEY = "taxai_dashboard_pin";

export function DashboardView({ onNavigate }: { onNavigate: (tab: string) => void }) {
  const { business, items, parties, invoices, purchases, expenses, cashBank } = useTaxAI();

  const [savedPin, setSavedPin] = useState("1234");
  const [pinInput, setPinInput] = useState("");
  const [unlocked, setUnlocked] = useState(false);
  const [pinError, setPinError] = useState("");

  const [showChangePin, setShowChangePin] = useState(false);
  const [newPin, setNewPin] = useState("");
  const [pinSavedMsg, setPinSavedMsg] = useState("");

  useEffect(() => {
    const stored = localStorage.getItem(PIN_STORAGE_KEY);
    if (stored) setSavedPin(stored);
  }, []);

  const handleUnlock = (e: React.FormEvent) => {
    e.preventDefault();
    if (pinInput.trim() === savedPin) {
      setUnlocked(true);
      setPinInput("");
      setPinError("");
    } else {
      setPinError("Incorrect PIN. Please try again.");
    }
  };

  const handleSaveNewPin = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newPin.replace(/\D/g, "");
    if (cleaned.length !== 4) {
      setPinSavedMsg("PIN must be exactly 4 digits.");
      return;
    }
    localStorage.setItem(PIN_STORAGE_KEY, cleaned);
    setSavedPin(cleaned);
    setNewPin("");
    setShowChangePin(false);
    setPinSavedMsg("Dashboard PIN updated!");
    setTimeout(() => setPinSavedMsg(""), 3000);
  };

  if (!unlocked) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center">
        <div className="w-full max-w-sm bg-white p-7 rounded-2xl border border-slate-200 shadow-sm text-center space-y-4">
          <div className="w-12 h-12 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto">
            <Lock className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-900">Business Dashboard Locked</h2>
            <p className="text-xs text-slate-500 mt-1">
              Enter your 4-digit Owner PIN to view profit & financial summary.
            </p>
          </div>

          <form onSubmit={handleUnlock} className="space-y-3">
            <input
              type="password"
              inputMode="numeric"
              maxLength={4}
              value={pinInput}
              onChange={(e) => {
                setPinInput(e.target.value.replace(/\D/g, ""));
                setPinError("");
              }}
              placeholder="••••"
              className="w-full px-4 py-3 border border-slate-300 rounded-xl text-center text-2xl tracking-[0.6em] font-bold outline-none focus:ring-2 focus:ring-indigo-500"
              autoFocus
              required
            />
            {pinError && <p className="text-xs text-rose-600">{pinError}</p>}
            <button
              type="submit"
              className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-2.5 rounded-xl text-sm transition"
            >
              Unlock Dashboard
            </button>
          </form>

          {savedPin === "1234" && (
            <p className="text-[11px] text-slate-400">
              Default PIN is <span className="font-mono font-semibold">1234</span> (you can change it once unlocked).
            </p>
          )}
        </div>
      </div>
    );
  }

  const summary = computePreAuditSummary(invoices, purchases, expenses);
  const flags = runPreAuditChecks(invoices, purchases, expenses);

  const cashBalance = round2(
    cashBank
      .filter((t) => t.account === "CASH")
      .reduce(
        (acc, t) => (t.direction === "IN" ? acc.plus(d(t.amount)) : acc.minus(d(t.amount))),
        d(business?.openingCash || 0)
      )
  );

  const bankBalance = round2(
    cashBank
      .filter((t) => t.account === "BANK_UPI")
      .reduce(
        (acc, t) => (t.direction === "IN" ? acc.plus(d(t.amount)) : acc.minus(d(t.amount))),
        d(business?.openingBank || 0)
      )
  );

  const totalReceivable = round2(
    parties.filter((p) => p.balance > 0).reduce((acc, p) => acc.plus(d(p.balance)), d(0))
  );
  const totalPayable = round2(
    parties
      .filter((p) => p.balance < 0)
      .reduce((acc, p) => acc.plus(d(Math.abs(p.balance))), d(0))
  );

  const lowStockItems = items.filter((i) => i.lowStockAlert > 0 && i.stockQty <= i.lowStockAlert);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Business Dashboard</h2>
          <p className="text-sm text-slate-500">
            {business?.businessName} • {business?.financialYear} •{" "}
            {business?.gstin || "Unregistered"}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setShowChangePin((v) => !v)}
            className="border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 px-3 py-2 rounded-lg text-xs font-medium flex items-center gap-1.5"
          >
            <KeyRound className="w-3.5 h-3.5" /> Change PIN
          </button>
          <button
            onClick={() => setUnlocked(false)}
            className="border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 px-3 py-2 rounded-lg text-xs font-medium flex items-center gap-1.5"
          >
            <Lock className="w-3.5 h-3.5" /> Lock
          </button>
          <button
            onClick={() => onNavigate("pos")}
            className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-2"
          >
            <ShoppingCart className="w-4 h-4" /> New GST Bill
          </button>
          <button
            onClick={() => onNavigate("preaudit")}
            className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-2"
          >
            <FileCheck2 className="w-4 h-4" /> Open Pre-Audit
          </button>
        </div>
      </div>

      {showChangePin && (
        <form
          onSubmit={handleSaveNewPin}
          className="bg-indigo-50 border border-indigo-200 p-4 rounded-xl flex flex-wrap items-center gap-3"
        >
          <span className="text-xs font-semibold text-indigo-900">Set New 4-Digit PIN:</span>
          <input
            type="password"
            inputMode="numeric"
            maxLength={4}
            value={newPin}
            onChange={(e) => setNewPin(e.target.value.replace(/\D/g, ""))}
            placeholder="4 digits"
            className="w-28 px-3 py-1.5 border border-indigo-300 rounded-lg text-sm bg-white text-center tracking-widest"
            required
          />
          <button
            type="submit"
            className="bg-indigo-600 text-white px-3.5 py-1.5 rounded-lg text-xs font-medium"
          >
            Save PIN
          </button>
        </form>
      )}

      {pinSavedMsg && (
        <p className="text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-2 rounded-lg">
          {pinSavedMsg}
        </p>
      )}

      {/* Primary KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium uppercase">
            Total Sales (Incl. GST)
            <ReceiptIndianRupee className="w-4 h-4 text-indigo-600" />
          </div>
          <p className="text-2xl font-bold text-slate-900 mt-2">
            {formatINR(summary.totalSalesGrand)}
          </p>
          <p className="text-xs text-slate-500 mt-1">{invoices.length} invoice(s) issued</p>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium uppercase">
            Auto-Calculated Net Profit
            <TrendingUp className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-2xl font-bold text-emerald-700 mt-2">
            {formatINR(summary.netProfit)}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            Gross Profit: {formatINR(summary.grossProfit)}
          </p>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium uppercase">
            Cash-in-Hand
            <Wallet className="w-4 h-4 text-amber-600" />
          </div>
          <p className="text-2xl font-bold text-slate-900 mt-2">{formatINR(cashBalance)}</p>
          <p className="text-xs text-slate-500 mt-1">Receivables: {formatINR(totalReceivable)}</p>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium uppercase">
            Bank & UPI Balance
            <Building className="w-4 h-4 text-sky-600" />
          </div>
          <p className="text-2xl font-bold text-slate-900 mt-2">{formatINR(bankBalance)}</p>
          <p className="text-xs text-slate-500 mt-1">Payables: {formatINR(totalPayable)}</p>
        </div>
      </div>

      {/* GST Position & Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
          <h3 className="font-semibold text-slate-900 mb-4">Live GST Position (GSTR-3B Preview)</h3>
          <div className="space-y-3 text-sm">
            <div className="flex justify-between py-2 border-b border-slate-100">
              <span className="text-slate-600">Output GST Collected (Sales)</span>
              <span className="font-semibold text-slate-900">
                {formatINR(summary.totalOutputGst)}
              </span>
            </div>
            <div className="flex justify-between py-2 border-b border-slate-100">
              <span className="text-slate-600">Eligible Input Tax Credit (ITC)</span>
              <span className="font-semibold text-emerald-700">
                − {formatINR(summary.totalEligibleItc)}
              </span>
            </div>
            <div className="flex justify-between py-2 text-base font-bold">
              <span>Net GST Payable / (Credit)</span>
              <span className={summary.netGstPayable >= 0 ? "text-indigo-700" : "text-emerald-700"}>
                {formatINR(summary.netGstPayable)}
              </span>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm space-y-4">
          <h3 className="font-semibold text-slate-900 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-500" />
            Action Alerts ({lowStockItems.length + flags.length})
          </h3>

          {lowStockItems.length === 0 && flags.length === 0 ? (
            <p className="text-sm text-emerald-700 bg-emerald-50 p-3 rounded-lg">
              All inventory levels and pre-audit compliance checks look clean!
            </p>
          ) : (
            <div className="space-y-2 max-h-48 overflow-y-auto">
              {lowStockItems.map((i) => (
                <div
                  key={i.id}
                  className="text-xs bg-amber-50 border border-amber-200 text-amber-900 p-2.5 rounded-lg"
                >
                  <strong>Low Stock:</strong> {i.name} — only {i.stockQty} {i.unit} left.
                </div>
              ))}
              {flags.map((f, idx) => (
                <div
                  key={idx}
                  className="text-xs bg-rose-50 border border-rose-200 text-rose-900 p-2.5 rounded-lg"
                >
                  <strong>[{f.severity}]</strong> {f.message}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
