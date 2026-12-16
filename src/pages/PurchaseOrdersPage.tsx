import React, { useState } from 'react';
import { CheckCircle2, PackageCheck, Plus, ShoppingCart, Trash2, XCircle } from 'lucide-react';
import { usePantrix } from '../context/PantrixContext';
import { Modal } from '../components/ui/Modal';
import { POStatusBadge } from '../components/ui/StatusBadge';
import type { POItem, POStatus } from '../types/pantrix';
import { formatCurrency, formatQty, offsetDateISO } from '../utils/inventory';

export const PurchaseOrdersPage: React.FC = () => {
  const { state, createPurchaseOrder, updatePOStatus, showToast } = usePantrix();
  const { purchaseOrders, suppliers, ingredients, restaurant } = state;

  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [modalOpen, setModalOpen] = useState(false);

  const [supplierId, setSupplierId] = useState(suppliers[0]?.id ?? '');
  const [expectedDate, setExpectedDate] = useState(offsetDateISO(2));
  const [notes, setNotes] = useState('');
  const [items, setItems] = useState<POItem[]>([
    {
      ingredientId: ingredients[0]?.id ?? '',
      qty: 10,
      unit: ingredients[0]?.unit ?? 'kg',
      unitPrice: ingredients[0]?.unitCost ?? 3,
    },
  ]);

  const filtered = purchaseOrders.filter(
    (po) => statusFilter === 'ALL' || po.status === statusFilter
  );

  const handleAddRow = () => {
    const ing = ingredients[0];
    if (!ing) return;
    setItems((prev) => [
      ...prev,
      { ingredientId: ing.id, qty: 5, unit: ing.unit, unitPrice: ing.unitCost },
    ]);
  };

  const handleRowIngChange = (index: number, ingredientId: string) => {
    const ing = ingredients.find((i) => i.id === ingredientId);
    if (!ing) return;
    setItems((prev) =>
      prev.map((row, idx) =>
        idx === index ? { ...row, ingredientId, unit: ing.unit, unitPrice: ing.unitCost } : row
      )
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!supplierId || items.length === 0) {
      showToast('Select a supplier and add at least one ingredient', 'danger');
      return;
    }
    createPurchaseOrder({
      supplierId,
      expectedDate,
      items: items.filter((i) => i.qty > 0),
      notes: notes.trim(),
    });
    setModalOpen(false);
    setNotes('');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-[Outfit] text-2xl font-extrabold text-[#292929]">
            Purchase Order Management
          </h1>
          <p className="text-sm text-[#7A726A]">
            Create supplier orders, approve deliveries, and auto-generate stock batches upon receipt.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center gap-2 self-start rounded-2xl bg-[#FF8A3D] px-4 py-2.5 text-sm font-semibold text-white shadow-[0_6px_16px_rgba(255,138,61,0.28)] transition hover:bg-[#EE782B]"
        >
          <Plus className="h-4 w-4" />
          Create Purchase Order
        </button>
      </div>

      {/* Status Filter Pills */}
      <div className="flex flex-wrap gap-2">
        {(['ALL', 'PENDING', 'APPROVED', 'RECEIVED', 'CANCELLED'] as const).map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setStatusFilter(st)}
            className={`rounded-2xl px-4 py-2 text-xs font-bold transition ${
              statusFilter === st
                ? 'bg-[#FF8A3D] text-white shadow-xs'
                : 'border border-[#EFE2D1] bg-white text-[#5A534C] hover:bg-[#FFF9F1]'
            }`}
          >
            {st === 'ALL' ? 'All Orders' : st.charAt(0) + st.slice(1).toLowerCase()}
          </button>
        ))}
      </div>

      {/* PO Cards */}
      <div className="space-y-4">
        {filtered.map((po) => {
          const sup = suppliers.find((s) => s.id === po.supplierId);
          const total = po.items.reduce((sum, item) => sum + item.qty * item.unitPrice, 0);

          return (
            <div
              key={po.id}
              className="rounded-3xl border border-[#F0E3D0] bg-white p-5 shadow-xs transition hover:shadow-md"
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#FFF3E0] text-[#FF8A3D]">
                    <ShoppingCart className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2.5">
                      <h2 className="font-[Outfit] text-lg font-bold text-[#292929]">
                        {po.poNumber}
                      </h2>
                      <POStatusBadge status={po.status} />
                    </div>
                    <p className="text-xs text-[#7A726A]">
                      Supplier: <strong className="text-[#292929]">{sup?.name ?? 'Unknown'}</strong> •
                      Created {po.createdAt} • Expected {po.expectedDate}
                      {po.receivedAt ? ` • Received ${po.receivedAt}` : ''}
                    </p>
                  </div>
                </div>

                <div className="text-right">
                  <p className="text-xs font-semibold uppercase text-[#7A726A]">Order Total</p>
                  <p className="font-[Outfit] text-xl font-extrabold text-[#292929]">
                    {formatCurrency(total, restaurant.currencySymbol)}
                  </p>
                </div>
              </div>

              {/* Items list */}
              <div className="mt-4 flex flex-wrap gap-2">
                {po.items.map((item, idx) => {
                  const ing = ingredients.find((i) => i.id === item.ingredientId);
                  return (
                    <span
                      key={idx}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-[#F3E7D7] bg-[#FFFDF9] px-3 py-1.5 text-xs font-semibold text-[#292929]"
                    >
                      <span>{ing?.emoji ?? '📦'}</span>
                      <span>{ing?.name ?? 'Ingredient'}:</span>
                      <span className="text-[#FF8A3D]">{formatQty(item.qty, item.unit)}</span>
                    </span>
                  );
                })}
              </div>

              {po.notes && (
                <p className="mt-3 text-xs italic text-[#7A726A]">Note: {po.notes}</p>
              )}

              {/* Actions */}
              {po.status !== 'RECEIVED' && po.status !== 'CANCELLED' && (
                <div className="mt-4 flex flex-wrap justify-end gap-2 border-t border-[#F5ECE0] pt-4">
                  {po.status === 'PENDING' && (
                    <button
                      type="button"
                      onClick={() => updatePOStatus(po.id, 'APPROVED' as POStatus)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-[#FAD29B] bg-[#FFF3E0] px-3.5 py-2 text-xs font-bold text-[#C8641E] transition hover:bg-[#FF8A3D] hover:text-white"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      Approve Order
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => updatePOStatus(po.id, 'RECEIVED' as POStatus)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#38A169] px-3.5 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-[#2E8555]"
                  >
                    <PackageCheck className="h-4 w-4" />
                    Mark Received & Generate Batches
                  </button>
                  <button
                    type="button"
                    onClick={() => updatePOStatus(po.id, 'CANCELLED' as POStatus)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#F5BDBD] bg-[#FDECEC] px-3.5 py-2 text-xs font-bold text-[#C43C3C] transition hover:bg-[#E05252] hover:text-white"
                  >
                    <XCircle className="h-4 w-4" />
                    Cancel
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Create PO Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Create Purchase Order"
        subtitle="Select a supplier and add ingredients to order."
        maxWidthClass="w-full max-w-2xl"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#5A534C]">Supplier</label>
              <select
                value={supplierId}
                onChange={(e) => setSupplierId(e.target.value)}
                className="w-full rounded-xl border border-[#E6DACB] bg-[#FFFDF9] px-3.5 py-2 text-sm focus:border-[#FF8A3D] focus:outline-none"
              >
                {suppliers.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#5A534C]">
                Expected Delivery Date
              </label>
              <input
                type="date"
                value={expectedDate}
                onChange={(e) => setExpectedDate(e.target.value)}
                className="w-full rounded-xl border border-[#E6DACB] bg-[#FFFDF9] px-3.5 py-2 text-sm focus:border-[#FF8A3D] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-[#7A726A]">
                Order Line Items
              </span>
              <button
                type="button"
                onClick={handleAddRow}
                className="text-xs font-bold text-[#FF8A3D] hover:underline"
              >
                + Add Ingredient
              </button>
            </div>

            <div className="space-y-2.5">
              {items.map((row, idx) => (
                <div
                  key={idx}
                  className="grid grid-cols-12 items-center gap-2 rounded-2xl border border-[#F0E3D0] bg-[#FFFDF9] p-2.5"
                >
                  <div className="col-span-12 sm:col-span-5">
                    <select
                      aria-label="Ingredient"
                      value={row.ingredientId}
                      onChange={(e) => handleRowIngChange(idx, e.target.value)}
                      className="w-full rounded-xl border border-[#E6DACB] bg-white px-2.5 py-1.5 text-xs font-medium"
                    >
                      {ingredients.map((i) => (
                        <option key={i.id} value={i.id}>
                          {i.emoji} {i.name} ({i.unit})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="col-span-5 sm:col-span-3">
                    <input
                      type="number"
                      step="any"
                      min="0.1"
                      aria-label="Quantity"
                      value={row.qty}
                      onChange={(e) =>
                        setItems((prev) =>
                          prev.map((r, i) =>
                            i === idx ? { ...r, qty: Number(e.target.value) || 0 } : r
                          )
                        )
                      }
                      className="w-full rounded-xl border border-[#E6DACB] bg-white px-2.5 py-1.5 text-xs"
                    />
                  </div>
                  <div className="col-span-5 sm:col-span-3">
                    <input
                      type="number"
                      step="any"
                      min="0"
                      aria-label="Unit price"
                      value={row.unitPrice}
                      onChange={(e) =>
                        setItems((prev) =>
                          prev.map((r, i) =>
                            i === idx ? { ...r, unitPrice: Number(e.target.value) || 0 } : r
                          )
                        )
                      }
                      className="w-full rounded-xl border border-[#E6DACB] bg-white px-2.5 py-1.5 text-xs"
                    />
                  </div>
                  <div className="col-span-2 flex justify-end sm:col-span-1">
                    {items.length > 1 && (
                      <button
                        type="button"
                        aria-label="Remove line item"
                        onClick={() => setItems((prev) => prev.filter((_, i) => i !== idx))}
                        className="rounded-lg p-1.5 text-[#E05252] hover:bg-[#FDECEC]"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#5A534C]">Notes</label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Delivery instructions or priority..."
              className="w-full rounded-xl border border-[#E6DACB] bg-[#FFFDF9] px-3.5 py-2 text-sm focus:border-[#FF8A3D] focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-between border-t border-[#F5ECE0] pt-3">
            <p className="text-sm font-bold text-[#292929]">
              Estimated Total:{' '}
              <span className="text-[#FF8A3D]">
                {formatCurrency(
                  items.reduce((s, r) => s + r.qty * r.unitPrice, 0),
                  restaurant.currencySymbol
                )}
              </span>
            </p>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-xl border border-[#E6DACB] px-4 py-2 text-sm font-semibold text-[#5A534C]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl bg-[#FF8A3D] px-5 py-2 text-sm font-semibold text-white hover:bg-[#EE782B]"
              >
                Submit Purchase Order
              </button>
            </div>
          </div>
        </form>
      </Modal>
    </div>
  );
};
