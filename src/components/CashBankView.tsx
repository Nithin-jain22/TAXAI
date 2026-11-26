"use client";

import React, { useState } from "react";
import { ArrowDownLeft, ArrowUpRight, Plus } from "lucide-react";
import { useTaxAI } from "@/lib/store";
import { d, formatINR, round2 } from "@/lib/money";

export function CashBankView() {
  const { business, cashBank, addCashBankTxn } = useTaxAI();
  const [account, setAccount] = useState<"CASH" | "BANK_UPI">("CASH");
  const [direction, setDirection] = useState<"IN" | "OUT">("IN");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("Owner Capital / Contra");
  const [note, setNote] = useState("");

  const cashBal = round2(
    cashBank
      .filter((t) => t.account === "CASH")
      .reduce(
        (acc, t) => (t.direction === "IN" ? acc.plus(d(t.amount)) : acc.minus(d(t.amount))),
        d(business?.openingCash || 0)
      )
  );
  const bankBal = round2(
    cashBank
      .filter((t) => t.account === "BANK_UPI")
      .reduce(
        (acc, t) => (t.direction === "IN" ? acc.plus(d(t.amount)) : acc.minus(d(t.amount))),
        d(business?.openingBank || 0)
      )
  );

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    addCashBankTxn({
      txnDate: new Date().toISOString().slice(0, 10),
      account,
      direction,
      amount: Number(amount) || 0,
      category,
      note: note.trim() || category,
    });
    setAmount("");
    setNote("");
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">Cash & Bank Ledger</h2>
        <p className="text-sm text-slate-500">
          Auto-updated from POS sales, purchases, expenses, and party settlements.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-white p-5 rounded-xl border border-slate-200">
          <p className="text-xs font-semibold text-slate-500 uppercase">Cash-in-Hand</p>
          <p className="text-2xl font-bold text-slate-900 mt-1">{formatINR(cashBal)}</p>
          <p className="text-xs text-slate-400 mt-1">
            Opening: {formatINR(business?.openingCash || 0)}
          </p>
        </div>
        <div className="bg-white p-5 rounded-xl border border-slate-200">
          <p className="text-xs font-semibold text-slate-500 uppercase">Bank & UPI Account</p>
          <p className="text-2xl font-bold text-slate-900 mt-1">{formatINR(bankBal)}</p>
          <p className="text-xs text-slate-400 mt-1">
            Opening: {formatINR(business?.openingBank || 0)}
          </p>
        </div>
      </div>

      <form
        onSubmit={handleAdd}
        className="bg-white p-5 rounded-xl border border-slate-200 grid grid-cols-1 md:grid-cols-6 gap-3"
      >
        <select
          value={account}
          onChange={(e) => setAccount(e.target.value as "CASH" | "BANK_UPI")}
          className="px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
        >
          <option value="CASH">Cash</option>
          <option value="BANK_UPI">Bank / UPI</option>
        </select>
        <select
          value={direction}
          onChange={(e) => setDirection(e.target.value as "IN" | "OUT")}
          className="px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
        >
          <option value="IN">Money IN (+)</option>
          <option value="OUT">Money OUT (−)</option>
        </select>
        <input
          required
          type="number"
          step="0.01"
          placeholder="Amount (₹)"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
        />
        <input
          placeholder="Category"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
        />
        <input
          placeholder="Note"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
        />
        <button
          type="submit"
          className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg text-sm font-medium flex items-center justify-center gap-1"
        >
          <Plus className="w-4 h-4" /> Add Entry
        </button>
      </form>

      <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 text-slate-600 text-xs uppercase border-b border-slate-200">
            <tr>
              <th className="px-4 py-3">Date</th>
              <th className="px-4 py-3">Account</th>
              <th className="px-4 py-3">Category</th>
              <th className="px-4 py-3">Note</th>
              <th className="px-4 py-3 text-right">Amount</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {cashBank.map((t) => (
              <tr key={t.id}>
                <td className="px-4 py-3">{t.txnDate}</td>
                <td className="px-4 py-3 text-xs font-medium">{t.account}</td>
                <td className="px-4 py-3">{t.category}</td>
                <td className="px-4 py-3 text-slate-600">{t.note}</td>
                <td
                  className={`px-4 py-3 text-right font-semibold flex items-center justify-end gap-1 ${
                    t.direction === "IN" ? "text-emerald-700" : "text-rose-700"
                  }`}
                >
                  {t.direction === "IN" ? (
                    <ArrowDownLeft className="w-4 h-4" />
                  ) : (
                    <ArrowUpRight className="w-4 h-4" />
                  )}
                  {formatINR(t.amount)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
