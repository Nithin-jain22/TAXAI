"use client";

import React, { useState } from "react";
import { Plus } from "lucide-react";
import { useTaxAI } from "@/lib/store";
import { formatINR } from "@/lib/money";

const EXPENSE_CATEGORIES = [
  "Shop Rent",
  "Electricity & Internet",
  "Staff Salaries",
  "Packaging & Supplies",
  "Freight & Delivery",
  "Marketing",
  "Repairs & Maintenance",
  "Misc Business Expense",
];

export function ExpensesView() {
  const { expenses, addExpense } = useTaxAI();
  const [expenseDate, setExpenseDate] = useState(new Date().toISOString().slice(0, 10));
  const [category, setCategory] = useState(EXPENSE_CATEGORIES[0]);
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [paymentMode, setPaymentMode] = useState<"CASH" | "BANK_UPI">("BANK_UPI");
  const [taxClaimEligible, setTaxClaimEligible] = useState(true);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    addExpense({
      expenseDate,
      category,
      description: description.trim(),
      amount: Number(amount) || 0,
      paymentMode,
      taxClaimEligible,
    });
    setDescription("");
    setAmount("");
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">Business Expenses</h2>
        <p className="text-sm text-slate-500">
          Track operating costs. Cash expenses above ₹10,000 are automatically flagged in Pre-Audit (Sec 40A(3)).
        </p>
      </div>

      <form
        onSubmit={handleAdd}
        className="bg-white p-5 rounded-xl border border-slate-200 grid grid-cols-1 md:grid-cols-6 gap-3"
      >
        <input
          type="date"
          value={expenseDate}
          onChange={(e) => setExpenseDate(e.target.value)}
          className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
        />
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
        >
          {EXPENSE_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <input
          required
          placeholder="Description *"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className="px-3 py-2 border border-slate-300 rounded-lg text-sm md:col-span-2"
        />
        <input
          required
          type="number"
          step="0.01"
          placeholder="Amount (₹) *"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
        />
        <select
          value={paymentMode}
          onChange={(e) => setPaymentMode(e.target.value as "CASH" | "BANK_UPI")}
          className="px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
        >
          <option value="BANK_UPI">Bank / UPI</option>
          <option value="CASH">Cash</option>
        </select>

        <label className="flex items-center gap-2 text-xs text-slate-700 md:col-span-4">
          <input
            type="checkbox"
            checked={taxClaimEligible}
            onChange={(e) => setTaxClaimEligible(e.target.checked)}
            className="accent-indigo-600"
          />
          Deductible business expense for Income Tax (P&L / ITR)
        </label>

        <button
          type="submit"
          className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg text-sm font-medium flex items-center justify-center gap-1.5 md:col-span-2"
        >
          <Plus className="w-4 h-4" /> Record Expense
        </button>
      </form>

      <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 text-slate-600 text-xs uppercase border-b border-slate-200">
            <tr>
              <th className="px-4 py-3">Date</th>
              <th className="px-4 py-3">Category</th>
              <th className="px-4 py-3">Description</th>
              <th className="px-4 py-3">Mode</th>
              <th className="px-4 py-3">Tax Claim</th>
              <th className="px-4 py-3 text-right">Amount</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {expenses.map((exp) => (
              <tr key={exp.id}>
                <td className="px-4 py-3">{exp.expenseDate}</td>
                <td className="px-4 py-3 font-medium">{exp.category}</td>
                <td className="px-4 py-3 text-slate-600">{exp.description}</td>
                <td className="px-4 py-3 text-xs">{exp.paymentMode}</td>
                <td className="px-4 py-3 text-xs">
                  {exp.taxClaimEligible ? (
                    <span className="bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded">Yes</span>
                  ) : (
                    <span className="bg-slate-100 text-slate-500 px-2 py-0.5 rounded">No</span>
                  )}
                </td>
                <td className="px-4 py-3 text-right font-semibold text-rose-700">
                  {formatINR(exp.amount)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
