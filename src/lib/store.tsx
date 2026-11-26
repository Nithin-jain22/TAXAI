"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import {
  BusinessProfile,
  Item,
  Party,
  Invoice,
  PurchaseClaim,
  Expense,
  CashBankTxn,
  StaffMember,
  StaffRole,
} from "./types";
import {
  SEED_CATEGORIES,
  SEED_ITEMS,
  SEED_PARTIES,
  SEED_INVOICES,
  SEED_PURCHASES,
  SEED_EXPENSES,
  SEED_CASH_BANK,
  SEED_STAFF,
} from "./seed";
import { d, round2 } from "./money";

interface TaxAIState {
  phone: string | null;
  activeRole: StaffRole;
  business: BusinessProfile | null;
  categories: string[];
  items: Item[];
  parties: Party[];
  invoices: Invoice[];
  purchases: PurchaseClaim[];
  expenses: Expense[];
  cashBank: CashBankTxn[];
  staff: StaffMember[];
}

interface TaxAIContextValue extends TaxAIState {
  hydrated: boolean;
  loginWithPhone: (phone: string) => void;
  logout: () => void;
  setActiveRole: (role: StaffRole) => void;
  saveBusiness: (profile: BusinessProfile, loadDemoData: boolean) => void;
  addCategory: (cat: string) => void;
  addItem: (item: Omit<Item, "id">) => void;
  updateItem: (id: string, item: Omit<Item, "id">) => void;
  deleteItem: (id: string) => void;
  addParty: (party: Omit<Party, "id">) => void;
  recordPartyPayment: (
    partyId: string,
    amount: number,
    direction: "IN" | "OUT",
    account: "CASH" | "BANK_UPI"
  ) => void;
  createInvoice: (invoice: Omit<Invoice, "id" | "invoiceNo">) => Invoice;
  addPurchaseClaim: (purchase: Omit<PurchaseClaim, "id">) => void;
  deletePurchaseClaim: (id: string) => void;
  addExpense: (expense: Omit<Expense, "id">) => void;
  addCashBankTxn: (txn: Omit<CashBankTxn, "id">) => void;
  addStaff: (member: Omit<StaffMember, "id">) => void;
  toggleStaffActive: (id: string) => void;
  resetAllData: () => void;
}

const STORAGE_KEY = "taxai_prototype_v1";

const EMPTY_STATE: TaxAIState = {
  phone: null,
  activeRole: "OWNER",
  business: null,
  categories: SEED_CATEGORIES,
  items: [],
  parties: [],
  invoices: [],
  purchases: [],
  expenses: [],
  cashBank: [],
  staff: [],
};

const TaxAIContext = createContext<TaxAIContextValue | null>(null);

export function TaxAIProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<TaxAIState>(EMPTY_STATE);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        setState(JSON.parse(raw));
      }
    } catch {
      // ignore storage errors
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore storage quota errors
    }
  }, [state, hydrated]);

  const uid = (prefix: string) =>
    `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;

  const loginWithPhone = (phone: string) => {
    setState((prev) => ({ ...prev, phone }));
  };

  const logout = () => {
    setState((prev) => ({ ...prev, phone: null }));
  };

  const setActiveRole = (activeRole: StaffRole) => {
    setState((prev) => ({ ...prev, activeRole }));
  };

  const saveBusiness = (profile: BusinessProfile, loadDemoData: boolean) => {
    setState((prev) => ({
      ...prev,
      business: profile,
      categories: SEED_CATEGORIES,
      items: loadDemoData ? SEED_ITEMS : prev.items,
      parties: loadDemoData ? SEED_PARTIES : prev.parties,
      invoices: loadDemoData ? SEED_INVOICES : prev.invoices,
      purchases: loadDemoData ? SEED_PURCHASES : prev.purchases,
      expenses: loadDemoData ? SEED_EXPENSES : prev.expenses,
      cashBank: loadDemoData ? SEED_CASH_BANK : prev.cashBank,
      staff: SEED_STAFF(profile.ownerPhone),
    }));
  };

  const addCategory = (cat: string) => {
    const clean = cat.trim();
    if (!clean) return;
    setState((prev) =>
      prev.categories.includes(clean)
        ? prev
        : { ...prev, categories: [...prev.categories, clean] }
    );
  };

  const addItem = (item: Omit<Item, "id">) => {
    setState((prev) => ({
      ...prev,
      items: [{ ...item, id: uid("itm") }, ...prev.items],
    }));
  };

  const updateItem = (id: string, item: Omit<Item, "id">) => {
    setState((prev) => ({
      ...prev,
      items: prev.items.map((i) => (i.id === id ? { ...item, id } : i)),
    }));
  };

  const deleteItem = (id: string) => {
    setState((prev) => ({
      ...prev,
      items: prev.items.filter((i) => i.id !== id),
    }));
  };

  const addParty = (party: Omit<Party, "id">) => {
    setState((prev) => ({
      ...prev,
      parties: [{ ...party, id: uid("pty") }, ...prev.parties],
    }));
  };

  const recordPartyPayment = (
    partyId: string,
    amount: number,
    direction: "IN" | "OUT",
    account: "CASH" | "BANK_UPI"
  ) => {
    const today = new Date().toISOString().slice(0, 10);
    setState((prev) => {
      const target = prev.parties.find((p) => p.id === partyId);
      if (!target) return prev;
      const delta = direction === "IN" ? -amount : amount;
      const updatedParties = prev.parties.map((p) =>
        p.id === partyId ? { ...p, balance: round2(d(p.balance).plus(delta)) } : p
      );
      const txn: CashBankTxn = {
        id: uid("cb"),
        txnDate: today,
        account,
        direction,
        amount: round2(amount),
        category: direction === "IN" ? "Party Receipt" : "Supplier Payment",
        note: `${direction === "IN" ? "Received from" : "Paid to"} ${target.name}`,
      };
      return {
        ...prev,
        parties: updatedParties,
        cashBank: [txn, ...prev.cashBank],
      };
    });
  };

  const createInvoice = (invData: Omit<Invoice, "id" | "invoiceNo">): Invoice => {
    const prefix = state.business?.invoicePrefix || "TX-2627-";
    const nextNum = String(state.invoices.length + 1).padStart(3, "0");
    const newInvoice: Invoice = {
      ...invData,
      id: uid("inv"),
      invoiceNo: `${prefix}${nextNum}`,
    };

    setState((prev) => {
      const updatedItems = prev.items.map((item) => {
        const sold = newInvoice.items.find((li) => li.itemId === item.id);
        if (!sold) return item;
        return { ...item, stockQty: Math.max(0, round2(d(item.stockQty).minus(sold.qty))) };
      });

      let updatedCashBank = prev.cashBank;
      let updatedParties = prev.parties;

      if (newInvoice.paymentMode === "CASH" || newInvoice.paymentMode === "BANK_UPI") {
        updatedCashBank = [
          {
            id: uid("cb"),
            txnDate: newInvoice.invoiceDate,
            account: newInvoice.paymentMode,
            direction: "IN",
            amount: newInvoice.grandTotal,
            category: "POS Sale",
            note: `Invoice ${newInvoice.invoiceNo} (${newInvoice.partyName})`,
          },
          ...prev.cashBank,
        ];
      } else if (newInvoice.paymentMode === "CREDIT" && newInvoice.partyId) {
        updatedParties = prev.parties.map((p) =>
          p.id === newInvoice.partyId
            ? { ...p, balance: round2(d(p.balance).plus(newInvoice.grandTotal)) }
            : p
        );
      }

      return {
        ...prev,
        items: updatedItems,
        parties: updatedParties,
        cashBank: updatedCashBank,
        invoices: [newInvoice, ...prev.invoices],
      };
    });

    return newInvoice;
  };

  const addPurchaseClaim = (purchase: Omit<PurchaseClaim, "id">) => {
    const newPurchase: PurchaseClaim = { ...purchase, id: uid("pur") };
    setState((prev) => {
      let updatedCashBank = prev.cashBank;
      if (purchase.paymentMode === "CASH" || purchase.paymentMode === "BANK_UPI") {
        updatedCashBank = [
          {
            id: uid("cb"),
            txnDate: purchase.invoiceDate,
            account: purchase.paymentMode,
            direction: "OUT",
            amount: purchase.totalAmount,
            category: "Business Purchase / Claim",
            note: `${purchase.vendorName} — ${purchase.invoiceNo}`,
          },
          ...prev.cashBank,
        ];
      }
      return {
        ...prev,
        purchases: [newPurchase, ...prev.purchases],
        cashBank: updatedCashBank,
      };
    });
  };

  const deletePurchaseClaim = (id: string) => {
    setState((prev) => ({
      ...prev,
      purchases: prev.purchases.filter((p) => p.id !== id),
    }));
  };

  const addExpense = (expense: Omit<Expense, "id">) => {
    const newExp: Expense = { ...expense, id: uid("exp") };
    setState((prev) => ({
      ...prev,
      expenses: [newExp, ...prev.expenses],
      cashBank: [
        {
          id: uid("cb"),
          txnDate: expense.expenseDate,
          account: expense.paymentMode,
          direction: "OUT",
          amount: expense.amount,
          category: `Expense: ${expense.category}`,
          note: expense.description,
        },
        ...prev.cashBank,
      ],
    }));
  };

  const addCashBankTxn = (txn: Omit<CashBankTxn, "id">) => {
    setState((prev) => ({
      ...prev,
      cashBank: [{ ...txn, id: uid("cb") }, ...prev.cashBank],
    }));
  };

  const addStaff = (member: Omit<StaffMember, "id">) => {
    setState((prev) => ({
      ...prev,
      staff: [...prev.staff, { ...member, id: uid("stf") }],
    }));
  };

  const toggleStaffActive = (id: string) => {
    setState((prev) => ({
      ...prev,
      staff: prev.staff.map((s) => (s.id === id ? { ...s, active: !s.active } : s)),
    }));
  };

  const resetAllData = () => {
    localStorage.removeItem(STORAGE_KEY);
    setState(EMPTY_STATE);
  };

  return (
    <TaxAIContext.Provider
      value={{
        ...state,
        hydrated,
        loginWithPhone,
        logout,
        setActiveRole,
        saveBusiness,
        addCategory,
        addItem,
        updateItem,
        deleteItem,
        addParty,
        recordPartyPayment,
        createInvoice,
        addPurchaseClaim,
        deletePurchaseClaim,
        addExpense,
        addCashBankTxn,
        addStaff,
        toggleStaffActive,
        resetAllData,
      }}
    >
      {children}
    </TaxAIContext.Provider>
  );
}

export function useTaxAI() {
  const ctx = useContext(TaxAIContext);
  if (!ctx) throw new Error("useTaxAI must be used within TaxAIProvider");
  return ctx;
}
