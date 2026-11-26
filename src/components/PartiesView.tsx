"use client";

import React, { useState } from "react";
import { UserPlus } from "lucide-react";
import { useTaxAI } from "@/lib/store";
import { INDIAN_STATES, extractStateFromGSTIN } from "@/lib/gst";
import { formatINR } from "@/lib/money";
import { Party } from "@/lib/types";

export function PartiesView() {
  const { parties, addParty, recordPartyPayment } = useTaxAI();
  const [name, setName] = useState("");
  const [partyType, setPartyType] = useState<Party["partyType"]>("CUSTOMER");
  const [phone, setPhone] = useState("");
  const [gstin, setGstin] = useState("");
  const [stateCode, setStateCode] = useState("29");
  const [balance, setBalance] = useState("0");

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    addParty({
      name: name.trim(),
      partyType,
      phone: phone.trim(),
      gstin: gstin.trim().toUpperCase(),
      stateCode,
      balance: Number(balance) || 0,
    });
    setName("");
    setPhone("");
    setGstin("");
    setBalance("0");
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">Parties (Customers & Suppliers)</h2>
        <p className="text-sm text-slate-500">
          Track B2B GSTINs, Receivables (To Collect), and Payables (To Pay).
        </p>
      </div>

      <form
        onSubmit={handleAdd}
        className="bg-white p-5 rounded-xl border border-slate-200 grid grid-cols-1 md:grid-cols-6 gap-3"
      >
        <input
          required
          placeholder="Party Name *"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="px-3 py-2 border border-slate-300 rounded-lg text-sm md:col-span-2"
        />
        <select
          value={partyType}
          onChange={(e) => setPartyType(e.target.value as Party["partyType"])}
          className="px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
        >
          <option value="CUSTOMER">Customer</option>
          <option value="SUPPLIER">Supplier</option>
          <option value="BOTH">Both</option>
        </select>
        <input
          placeholder="Phone"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
        />
        <input
          placeholder="GSTIN (Optional)"
          value={gstin}
          onChange={(e) => {
            const v = e.target.value.toUpperCase().slice(0, 15);
            setGstin(v);
            const st = extractStateFromGSTIN(v);
            if (st) setStateCode(st);
          }}
          className="px-3 py-2 border border-slate-300 rounded-lg text-sm uppercase"
        />
        <select
          value={stateCode}
          onChange={(e) => setStateCode(e.target.value)}
          className="px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
        >
          {Object.entries(INDIAN_STATES).map(([code, st]) => (
            <option key={code} value={code}>
              {code} — {st}
            </option>
          ))}
        </select>
        <input
          type="number"
          placeholder="Opening Bal (+ Rec / - Pay)"
          value={balance}
          onChange={(e) => setBalance(e.target.value)}
          className="px-3 py-2 border border-slate-300 rounded-lg text-sm md:col-span-2"
        />
        <button
          type="submit"
          className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg text-sm font-medium flex items-center justify-center gap-1.5 md:col-span-2"
        >
          <UserPlus className="w-4 h-4" /> Add Party
        </button>
      </form>

      <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 text-slate-600 text-xs uppercase border-b border-slate-200">
            <tr>
              <th className="px-4 py-3">Party</th>
              <th className="px-4 py-3">Type</th>
              <th className="px-4 py-3">GSTIN / State</th>
              <th className="px-4 py-3">Balance</th>
              <th className="px-4 py-3 text-right">Quick Settle (UPI)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {parties.map((p) => (
              <tr key={p.id}>
                <td className="px-4 py-3">
                  <p className="font-medium text-slate-900">{p.name}</p>
                  <p className="text-xs text-slate-500">{p.phone || "—"}</p>
                </td>
                <td className="px-4 py-3 text-xs font-medium">{p.partyType}</td>
                <td className="px-4 py-3 text-xs">
                  <span className="font-mono">{p.gstin || "Unregistered"}</span> ({p.stateCode})
                </td>
                <td className="px-4 py-3 font-semibold">
                  {p.balance > 0 ? (
                    <span className="text-emerald-700">To Collect: {formatINR(p.balance)}</span>
                  ) : p.balance < 0 ? (
                    <span className="text-rose-700">
                      To Pay: {formatINR(Math.abs(p.balance))}
                    </span>
                  ) : (
                    <span className="text-slate-400">Settled</span>
                  )}
                </td>
                <td className="px-4 py-3 text-right space-x-2">
                  {p.balance > 0 && (
                    <button
                      onClick={() => recordPartyPayment(p.id, p.balance, "IN", "BANK_UPI")}
                      className="text-xs bg-emerald-50 text-emerald-700 border border-emerald-200 px-2.5 py-1 rounded-lg hover:bg-emerald-100"
                    >
                      Mark Received
                    </button>
                  )}
                  {p.balance < 0 && (
                    <button
                      onClick={() =>
                        recordPartyPayment(p.id, Math.abs(p.balance), "OUT", "BANK_UPI")
                      }
                      className="text-xs bg-rose-50 text-rose-700 border border-rose-200 px-2.5 py-1 rounded-lg hover:bg-rose-100"
                    >
                      Mark Paid
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
