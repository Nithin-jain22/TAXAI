"use client";

import React, { useState } from "react";
import { UserPlus, Shield } from "lucide-react";
import { useTaxAI } from "@/lib/store";
import { StaffRole } from "@/lib/types";

export function StaffView() {
  const { staff, addStaff, toggleStaffActive, activeRole, setActiveRole } = useTaxAI();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [role, setRole] = useState<StaffRole>("BILLING_STAFF");

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    addStaff({ name: name.trim(), phone: phone.trim(), role, active: true });
    setName("");
    setPhone("");
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">Staff & Role-Based Access</h2>
        <p className="text-sm text-slate-500">
          Billing Staff can issue GST bills while Purchase Prices & Profit margins stay hidden.
        </p>
      </div>

      {/* Role Preview Switcher */}
      <div className="bg-orange-50 border border-orange-200 p-4 rounded-xl flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-sm text-orange-900">
          <Shield className="w-4 h-4 text-orange-600" />
          <span>
            <strong>Prototype Role Preview:</strong> Currently viewing as{" "}
            <span className="font-bold">{activeRole}</span>
          </span>
        </div>
        <div className="flex gap-2">
          {(["OWNER", "BILLING_STAFF", "CA_AUDITOR"] as StaffRole[]).map((r) => (
            <button
              key={r}
              onClick={() => setActiveRole(r)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition ${
                activeRole === r
                  ? "bg-orange-600 text-white"
                  : "bg-white text-slate-700 border border-slate-300"
              }`}
            >
              {r.replace("_", " ")}
            </button>
          ))}
        </div>
      </div>

      <form
        onSubmit={handleAdd}
        className="bg-white p-5 rounded-xl border border-slate-200 grid grid-cols-1 md:grid-cols-4 gap-3"
      >
        <input
          required
          placeholder="Staff / CA Name *"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
        />
        <input
          required
          placeholder="10-Digit Mobile *"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
        />
        <select
          value={role}
          onChange={(e) => setRole(e.target.value as StaffRole)}
          className="px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
        >
          <option value="BILLING_STAFF">Billing Staff (POS Only)</option>
          <option value="CA_AUDITOR">CA / Auditor (Pre-Audit)</option>
          <option value="OWNER">Co-Owner (Full Access)</option>
        </select>
        <button
          type="submit"
          className="bg-orange-600 hover:bg-orange-700 text-white px-4 py-2 rounded-lg text-sm font-medium flex items-center justify-center gap-1.5"
        >
          <UserPlus className="w-4 h-4" /> Invite Staff
        </button>
      </form>

      <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 text-slate-600 text-xs uppercase border-b border-slate-200">
            <tr>
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3">Mobile</th>
              <th className="px-4 py-3">Role</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {staff.map((s) => (
              <tr key={s.id}>
                <td className="px-4 py-3 font-medium">{s.name}</td>
                <td className="px-4 py-3 font-mono text-xs">{s.phone}</td>
                <td className="px-4 py-3 text-xs font-semibold">{s.role}</td>
                <td className="px-4 py-3">
                  <span
                    className={`text-xs px-2 py-0.5 rounded-full ${
                      s.active
                        ? "bg-emerald-100 text-emerald-700"
                        : "bg-slate-200 text-slate-600"
                    }`}
                  >
                    {s.active ? "Active" : "Disabled"}
                  </span>
                </td>
                <td className="px-4 py-3 text-right">
                  {s.role !== "OWNER" && (
                    <button
                      onClick={() => toggleStaffActive(s.id)}
                      className="text-xs text-orange-600 hover:underline"
                    >
                      {s.active ? "Disable" : "Enable"}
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
