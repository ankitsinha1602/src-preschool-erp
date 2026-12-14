'use client';

import React, { useState } from 'react';
import { AlertTriangle, Package, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import { useSaaS } from '@/lib/store';
import { formatINR, studentLabel } from '@/lib/format';
import { getAcademicYearMonths } from '@/lib/permissions';
import { InventoryItem } from '@/types/saas';

export function InventoryView() {
  const {
    batches,
    students,
    inventory,
    inventoryIssues,
    addInventoryItem,
    deleteInventoryItem,
    issueInventoryToStudent,
    hasPermission,
  } = useSaaS();

  const canAdd = hasPermission('inventory', 'add');
  const canDelete = hasPermission('inventory', 'delete');

  const [name, setName] = useState('');
  const [category, setCategory] = useState<InventoryItem['category']>('Uniform');
  const [unitPrice, setUnitPrice] = useState('');
  const [stockQty, setStockQty] = useState('');
  const [lowStockAt, setLowStockAt] = useState('5');

  // Issue to student
  const [issueItemId, setIssueItemId] = useState('');
  const [issueStudentId, setIssueStudentId] = useState('');
  const [issueQty, setIssueQty] = useState('1');
  const [issueMonth, setIssueMonth] = useState(
    getAcademicYearMonths('2026-2027')[0].monthKey
  );
  const [addToLedger, setAddToLedger] = useState(true);
  const [banner, setBanner] = useState('');

  const months = getAcademicYearMonths('2026-2027');

  const handleAddItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !Number(unitPrice)) return;
    await addInventoryItem({
      name: name.trim(),
      category,
      unitPrice: Number(unitPrice),
      stockQty: Number(stockQty || 0),
      lowStockAt: Number(lowStockAt || 5),
    });
    setName('');
    setUnitPrice('');
    setStockQty('');
    setBanner('Inventory item added.');
  };

  const handleIssue = async (e: React.FormEvent) => {
    e.preventDefault();
    const itemId = issueItemId || inventory[0]?.id;
    const stuId = issueStudentId || students[0]?.id;
    if (!itemId || !stuId) return;
    await issueInventoryToStudent({
      itemId,
      quantity: Number(issueQty || 1),
      studentId: stuId,
      monthKey: issueMonth,
      addToLedger,
    });
    setBanner(
      addToLedger
        ? 'Item issued, stock updated, and charge added to student fee ledger!'
        : 'Item issued and stock updated.'
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900">
            School Store & Inventory
          </h2>
          <p className="text-sm text-slate-500">
            Manage belts, ties, school bags, uniforms & book kits — issue directly to any student&apos;s Fee Ledger.
          </p>
        </div>
      </div>

      {banner && (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-medium text-emerald-700 flex justify-between">
          <span>{banner}</span>
          <button onClick={() => setBanner('')} className="text-xs underline">
            Dismiss
          </button>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Add Inventory Item */}
        {canAdd && (
          <form
            onSubmit={handleAddItem}
            className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm space-y-3"
          >
            <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
              <Plus className="h-4 w-4 text-[#ff9b24]" /> Add Store Item
            </h3>
            <div className="grid gap-3 sm:grid-cols-2">
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Item Name (e.g. Belt & Tie Set, School Bag)"
                className="sm:col-span-2 rounded-xl border border-slate-200 px-3 py-2 text-sm"
                required
              />
              <select
                value={category}
                onChange={(e) =>
                  setCategory(e.target.value as InventoryItem['category'])
                }
                className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
              >
                <option value="Uniform">Uniform</option>
                <option value="Accessories">Accessories (Belt/Tie/Bag)</option>
                <option value="Books & Kit">Books & Activity Kit</option>
                <option value="Other">Other</option>
              </select>
              <input
                type="number"
                value={unitPrice}
                onChange={(e) => setUnitPrice(e.target.value)}
                placeholder="Unit Price (₹)"
                className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
                required
              />
              <input
                type="number"
                value={stockQty}
                onChange={(e) => setStockQty(e.target.value)}
                placeholder="Initial Stock Qty"
                className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
              <input
                type="number"
                value={lowStockAt}
                onChange={(e) => setLowStockAt(e.target.value)}
                placeholder="Low Stock Alert At"
                className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <button
              type="submit"
              className="rounded-xl bg-[#ff9b24] px-5 py-2 text-xs font-bold text-white"
            >
              Add to Inventory
            </button>
          </form>
        )}

        {/* Issue to Student */}
        {canAdd && (
          <form
            onSubmit={handleIssue}
            className="rounded-3xl border border-teal-200 bg-teal-50/40 p-5 shadow-sm space-y-3"
          >
            <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
              <ShoppingBag className="h-4 w-4 text-[#00bbae]" /> Issue Item to Student
            </h3>
            <div className="grid gap-3 sm:grid-cols-2">
              <select
                value={issueItemId || inventory[0]?.id || ''}
                onChange={(e) => setIssueItemId(e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
              >
                {inventory.length === 0 && <option value="">No items yet</option>}
                {inventory.map((i) => (
                  <option key={i.id} value={i.id}>
                    {i.name} — {formatINR(i.unitPrice)} (Stock: {i.stockQty})
                  </option>
                ))}
              </select>
              <select
                value={issueStudentId || students[0]?.id || ''}
                onChange={(e) => setIssueStudentId(e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
              >
                {students.map((s) => (
                  <option key={s.id} value={s.id}>
                    {studentLabel(s, batches)}
                  </option>
                ))}
              </select>
              <input
                type="number"
                min={1}
                value={issueQty}
                onChange={(e) => setIssueQty(e.target.value)}
                placeholder="Quantity"
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
              />
              <select
                value={issueMonth}
                onChange={(e) => setIssueMonth(e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
              >
                {months.map((m) => (
                  <option key={m.monthKey} value={m.monthKey}>
                    Ledger Month: {m.monthLabel}
                  </option>
                ))}
              </select>
            </div>
            <label className="flex items-center gap-2 text-xs font-bold text-slate-700">
              <input
                type="checkbox"
                checked={addToLedger}
                onChange={(e) => setAddToLedger(e.target.checked)}
              />
              Automatically add charge to student&apos;s 12-Month Fee Ledger
            </label>
            <button
              type="submit"
              disabled={inventory.length === 0 || students.length === 0}
              className="rounded-xl bg-[#00bbae] px-5 py-2 text-xs font-bold text-white disabled:opacity-50"
            >
              Issue Item
            </button>
          </form>
        )}
      </div>

      {/* Inventory Stock Grid */}
      <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
        <h3 className="text-sm font-extrabold text-slate-900 mb-3 flex items-center gap-2">
          <Package className="h-4 w-4 text-slate-500" /> Current Stock ({inventory.length})
        </h3>
        {inventory.length === 0 ? (
          <p className="text-sm text-slate-400">
            No store items added yet. Add School Bag, Belt & Tie Set, or Uniforms above.
          </p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {inventory.map((item) => {
              const isLow = item.stockQty <= item.lowStockAt;
              return (
                <div
                  key={item.id}
                  className="rounded-2xl border border-slate-200 p-4 flex items-start justify-between"
                >
                  <div>
                    <span className="text-[10px] font-bold uppercase text-[#008f84]">
                      {item.category}
                    </span>
                    <h4 className="font-extrabold text-slate-900 text-sm">{item.name}</h4>
                    <p className="text-xs font-bold text-[#ff9b24] mt-1">
                      {formatINR(item.unitPrice)} / unit
                    </p>
                    <div className="mt-2 flex items-center gap-1.5">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                          isLow
                            ? 'bg-rose-50 text-rose-700'
                            : 'bg-emerald-50 text-emerald-700'
                        }`}
                      >
                        Stock: {item.stockQty}
                      </span>
                      {isLow && (
                        <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-rose-600">
                          <AlertTriangle className="h-3 w-3" /> Low
                        </span>
                      )}
                    </div>
                  </div>
                  {canDelete && (
                    <button
                      onClick={() => deleteInventoryItem(item.id)}
                      className="text-slate-400 hover:text-rose-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Recent Issues */}
      {inventoryIssues.length > 0 && (
        <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
          <h3 className="text-sm font-extrabold text-slate-900 mb-3">
            Recent Store Issues ({inventoryIssues.length})
          </h3>
          <div className="divide-y divide-slate-100 text-xs">
            {inventoryIssues.slice(0, 10).map((iss) => (
              <div key={iss.id} className="py-2.5 flex justify-between items-center">
                <div>
                  <span className="font-bold text-slate-800">{iss.studentName}</span> —{' '}
                  {iss.itemName} ×{iss.quantity}
                  <span className="text-slate-400 ml-2">({iss.issuedAt})</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-extrabold text-slate-900">
                    {formatINR(iss.totalAmount)}
                  </span>
                  {iss.addedToLedger && (
                    <span className="rounded-full bg-teal-50 px-2 py-0.5 text-[10px] font-bold text-[#008f84]">
                      In Ledger
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
