"use client";

import React, { useState } from "react";
import { Plus, Trash2, Tag, Pencil, Check, X } from "lucide-react";
import { useTaxAI } from "@/lib/store";
import { GST_RATES } from "@/lib/gst";
import { formatINR } from "@/lib/money";
import { Item } from "@/lib/types";

export function ItemsView() {
  const { items, categories, addItem, updateItem, deleteItem, addCategory, activeRole } =
    useTaxAI();

  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [category, setCategory] = useState(categories[0] || "Electronics");
  const [newCat, setNewCat] = useState("");
  const [hsnSac, setHsnSac] = useState("");
  const [unit, setUnit] = useState("PCS");
  const [gstRate, setGstRate] = useState(18);
  const [purchasePrice, setPurchasePrice] = useState("");
  const [sellingPrice, setSellingPrice] = useState("");
  const [stockQty, setStockQty] = useState("10");
  const [lowStockAlert, setLowStockAlert] = useState("5");

  const hideCost = activeRole === "BILLING_STAFF";

  const resetForm = () => {
    setEditingId(null);
    setName("");
    setCategory(categories[0] || "Electronics");
    setHsnSac("");
    setUnit("PCS");
    setGstRate(18);
    setPurchasePrice("");
    setSellingPrice("");
    setStockQty("10");
    setLowStockAlert("5");
  };

  const startEdit = (item: Item) => {
    setEditingId(item.id);
    setName(item.name);
    setCategory(item.category);
    setHsnSac(item.hsnSac);
    setUnit(item.unit);
    setGstRate(item.gstRate);
    setPurchasePrice(String(item.purchasePrice));
    setSellingPrice(String(item.sellingPrice));
    setStockQty(String(item.stockQty));
    setLowStockAlert(String(item.lowStockAlert));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      name: name.trim(),
      category,
      hsnSac: hsnSac.trim(),
      unit,
      gstRate,
      purchasePrice: Number(purchasePrice) || 0,
      sellingPrice: Number(sellingPrice) || 0,
      stockQty: Number(stockQty) || 0,
      lowStockAlert: Number(lowStockAlert) || 0,
    };

    if (editingId) {
      updateItem(editingId, payload);
    } else {
      addItem(payload);
    }
    resetForm();
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">Items & HSN/SAC</h2>
        <p className="text-sm text-slate-500">
          Manage your product catalog, HSN/SAC codes, GST slabs, and stock levels.
        </p>
      </div>

      {/* Add Category Quick Bar */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 flex flex-wrap items-center gap-2">
        <Tag className="w-4 h-4 text-orange-600" />
        <span className="text-xs font-semibold text-slate-600 uppercase">Categories:</span>
        {categories.map((c) => (
          <span key={c} className="text-xs bg-slate-100 text-slate-700 px-2.5 py-1 rounded-full">
            {c}
          </span>
        ))}
        <div className="flex items-center gap-1 ml-auto">
          <input
            value={newCat}
            onChange={(e) => setNewCat(e.target.value)}
            placeholder="New category..."
            className="text-xs px-2.5 py-1.5 border border-slate-300 rounded-lg"
          />
          <button
            type="button"
            onClick={() => {
              addCategory(newCat);
              setNewCat("");
            }}
            className="text-xs bg-slate-800 text-white px-3 py-1.5 rounded-lg"
          >
            Add
          </button>
        </div>
      </div>

      {/* Add / Edit Item Form */}
      {!hideCost && (
        <form
          onSubmit={handleSubmit}
          className={`bg-white p-6 rounded-xl border shadow-sm space-y-4 ${
            editingId ? "border-orange-400 ring-2 ring-orange-100" : "border-slate-200"
          }`}
        >
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-slate-900">
              {editingId ? "Edit Item / Service" : "Add New Item / Service"}
            </h3>
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="text-xs text-slate-500 hover:text-slate-800 flex items-center gap-1"
              >
                <X className="w-3.5 h-3.5" /> Cancel Edit
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <input
              required
              placeholder="Item / Service Name *"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="px-3 py-2 border border-slate-300 rounded-lg text-sm md:col-span-2"
            />
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
            >
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <input
              required
              placeholder="HSN / SAC Code (e.g. 8471)"
              value={hsnSac}
              onChange={(e) => setHsnSac(e.target.value)}
              className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
            />

            <input
              required
              type="number"
              step="0.01"
              placeholder="Purchase Price (₹) *"
              value={purchasePrice}
              onChange={(e) => setPurchasePrice(e.target.value)}
              className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
            />
            <input
              required
              type="number"
              step="0.01"
              placeholder="Selling Price (₹) *"
              value={sellingPrice}
              onChange={(e) => setSellingPrice(e.target.value)}
              className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
            />
            <select
              value={gstRate}
              onChange={(e) => setGstRate(Number(e.target.value))}
              className="px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
            >
              {GST_RATES.map((r) => (
                <option key={r} value={r}>
                  GST {r}%
                </option>
              ))}
            </select>
            <div className="flex gap-2">
              <select
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                className="px-2 py-2 border border-slate-300 rounded-lg text-sm bg-white w-1/2"
              >
                {["PCS", "KG", "BOX", "LTR", "HRS"].map((u) => (
                  <option key={u} value={u}>
                    {u}
                  </option>
                ))}
              </select>
              <input
                type="number"
                placeholder="Stock"
                value={stockQty}
                onChange={(e) => setStockQty(e.target.value)}
                className="px-2 py-2 border border-slate-300 rounded-lg text-sm w-1/2"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-3 pt-2 border-t border-slate-100">
            <label className="text-xs text-slate-500">
              Low-stock alert at:
              <input
                type="number"
                value={lowStockAlert}
                onChange={(e) => setLowStockAlert(e.target.value)}
                className="ml-2 w-16 px-2 py-1 border border-slate-300 rounded text-slate-800"
              />
            </label>
            <button
              type="submit"
              className={`text-white px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-1.5 ${
                editingId
                  ? "bg-emerald-600 hover:bg-emerald-700"
                  : "bg-orange-600 hover:bg-orange-700"
              }`}
            >
              {editingId ? (
                <>
                  <Check className="w-4 h-4" /> Update Item
                </>
              ) : (
                <>
                  <Plus className="w-4 h-4" /> Save Item
                </>
              )}
            </button>
          </div>
        </form>
      )}

      {/* Items Table */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 text-slate-600 text-xs uppercase border-b border-slate-200">
            <tr>
              <th className="px-4 py-3">Item</th>
              <th className="px-4 py-3">Category</th>
              <th className="px-4 py-3">HSN/SAC</th>
              <th className="px-4 py-3">GST</th>
              {!hideCost && <th className="px-4 py-3">Purchase</th>}
              <th className="px-4 py-3">Selling</th>
              <th className="px-4 py-3">Stock</th>
              {!hideCost && <th className="px-4 py-3 text-right">Actions</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {items.map((item) => (
              <tr
                key={item.id}
                className={`hover:bg-slate-50 ${editingId === item.id ? "bg-orange-50/60" : ""}`}
              >
                <td className="px-4 py-3 font-medium text-slate-900">{item.name}</td>
                <td className="px-4 py-3 text-slate-600">{item.category}</td>
                <td className="px-4 py-3 font-mono text-xs">{item.hsnSac}</td>
                <td className="px-4 py-3">{item.gstRate}%</td>
                {!hideCost && <td className="px-4 py-3">{formatINR(item.purchasePrice)}</td>}
                <td className="px-4 py-3 font-medium">{formatINR(item.sellingPrice)}</td>
                <td className="px-4 py-3">
                  <span
                    className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                      item.lowStockAlert > 0 && item.stockQty <= item.lowStockAlert
                        ? "bg-amber-100 text-amber-800"
                        : "bg-slate-100 text-slate-700"
                    }`}
                  >
                    {item.stockQty} {item.unit}
                  </span>
                </td>
                {!hideCost && (
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-3">
                      <button
                        onClick={() => startEdit(item)}
                        title="Edit item"
                        className="text-slate-400 hover:text-orange-600"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => {
                          if (editingId === item.id) resetForm();
                          deleteItem(item.id);
                        }}
                        title="Delete item"
                        className="text-slate-400 hover:text-red-600"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
