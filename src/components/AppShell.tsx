"use client";

import React, { useState } from "react";
import {
  LayoutDashboard,
  ShoppingCart,
  Package,
  Users,
  Receipt,
  Wallet,
  CreditCard,
  UserCog,
  FileCheck2,
  LogOut,
  RotateCcw,
} from "lucide-react";
import { useTaxAI } from "@/lib/store";
import { DashboardView } from "./DashboardView";
import { PosBillingView } from "./PosBillingView";
import { ItemsView } from "./ItemsView";
import { PartiesView } from "./PartiesView";
import { SalesView } from "./SalesView";
import { ExpensesView } from "./ExpensesView";
import { CashBankView } from "./CashBankView";
import { StaffView } from "./StaffView";
import { PreAuditView } from "./PreAuditView";

const NAV_ITEMS = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard, section: "POS & Operations" },
  { id: "pos", label: "GST POS Billing", icon: ShoppingCart, section: "POS & Operations" },
  { id: "items", label: "Items & HSN/SAC", icon: Package, section: "POS & Operations" },
  { id: "parties", label: "Parties", icon: Users, section: "POS & Operations" },
  { id: "sales", label: "Sales Register", icon: Receipt, section: "POS & Operations" },
  { id: "expenses", label: "Expenses", icon: CreditCard, section: "POS & Operations" },
  { id: "cashbank", label: "Cash & Bank", icon: Wallet, section: "POS & Operations" },
  { id: "staff", label: "Staff & Roles", icon: UserCog, section: "POS & Operations" },
  { id: "preaudit", label: "Pre-Auditing & Claims", icon: FileCheck2, section: "Compliance & CA" },
];

export function AppShell() {
  const { business, activeRole, logout, resetAllData } = useTaxAI();
  const [tab, setTab] = useState("dashboard");

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-slate-50">
      {/* Sidebar */}
      <aside className="w-full md:w-64 bg-slate-900 text-slate-200 flex flex-col shrink-0 no-print">
        <div className="p-5 border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-orange-500 text-white flex items-center justify-center font-bold">
              T
            </div>
            <div className="min-w-0">
              <p className="font-bold text-white truncate">TaxAI</p>
              <p className="text-xs text-slate-400 truncate">{business?.businessName}</p>
            </div>
          </div>
          <div className="mt-3 text-[11px] bg-slate-800 text-orange-300 px-2.5 py-1 rounded-md inline-block">
            Role: {activeRole.replace("_", " ")}
          </div>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          <p className="px-3 pt-2 pb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
            Part 1 • POS & Ledger
          </p>
          {NAV_ITEMS.filter((n) => n.section === "POS & Operations").map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                onClick={() => setTab(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition ${
                  tab === item.id
                    ? "bg-orange-600 text-white"
                    : "text-slate-300 hover:bg-slate-800"
                }`}
              >
                <Icon className="w-4 h-4" />
                {item.label}
              </button>
            );
          })}

          <p className="px-3 pt-4 pb-1 text-[10px] font-semibold uppercase tracking-wider text-emerald-400">
            Part 2 • Pre-Audit
          </p>
          {NAV_ITEMS.filter((n) => n.section === "Compliance & CA").map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                onClick={() => setTab(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition ${
                  tab === item.id
                    ? "bg-emerald-600 text-white"
                    : "text-emerald-200 hover:bg-slate-800"
                }`}
              >
                <Icon className="w-4 h-4" />
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-slate-800 space-y-1">
          <button
            onClick={() => {
              if (confirm("Reset all prototype data and return to onboarding?")) {
                resetAllData();
              }
            }}
            className="w-full flex items-center gap-2 px-3 py-2 text-xs text-slate-400 hover:text-amber-300 rounded-lg hover:bg-slate-800"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset Demo Data
          </button>
          <button
            onClick={logout}
            className="w-full flex items-center gap-2 px-3 py-2 text-xs text-slate-400 hover:text-rose-300 rounded-lg hover:bg-slate-800"
          >
            <LogOut className="w-3.5 h-3.5" /> Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-5 md:p-8 overflow-y-auto">
        {tab === "dashboard" && <DashboardView onNavigate={setTab} />}
        {tab === "pos" && <PosBillingView />}
        {tab === "items" && <ItemsView />}
        {tab === "parties" && <PartiesView />}
        {tab === "sales" && <SalesView />}
        {tab === "expenses" && <ExpensesView />}
        {tab === "cashbank" && <CashBankView />}
        {tab === "staff" && <StaffView />}
        {tab === "preaudit" && <PreAuditView />}
      </main>
    </div>
  );
}
