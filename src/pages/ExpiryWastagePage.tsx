import React, { useMemo, useState } from 'react';
import { AlertTriangle, Clock, ShieldAlert, Trash2 } from 'lucide-react';
import { usePantrix } from '../context/PantrixContext';
import { Modal } from '../components/ui/Modal';
import { StockStatusBadge } from '../components/ui/StatusBadge';
import type { StockBatch, WastageReason } from '../types/pantrix';
import { formatCurrency, formatQty, getBatchStatus, getDaysUntilExpiry } from '../utils/inventory';

const REASONS: WastageReason[] = ['Expired', 'Spoiled', 'Prep Error', 'Overcooked', 'Damaged'];

export const ExpiryWastagePage: React.FC = () => {
  const { state, reportWastage, showToast } = usePantrix();
  const { batches, ingredients, wastageRecords, restaurant } = state;

  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<{
    ingredientId: string;
    batchId: string;
    qty: string;
    reason: WastageReason;
    notes: string;
  }>({
    ingredientId: ingredients[0]?.id ?? '',
    batchId: '',
    qty: '1',
    reason: 'Spoiled',
    notes: '',
  });

  const expiredBatches = useMemo(
    () => batches.filter((b) => b.remainingQty > 0 && getBatchStatus(b) === 'EXPIRED'),
    [batches]
  );

  const expiringSoonBatches = useMemo(
    () => batches.filter((b) => b.remainingQty > 0 && getBatchStatus(b) === 'EXPIRING_SOON'),
    [batches]
  );

  const openReportModal = (batch?: StockBatch) => {
    if (batch) {
      const days = getDaysUntilExpiry(batch.expiryDate);
      setForm({
        ingredientId: batch.ingredientId,
        batchId: batch.id,
        qty: String(batch.remainingQty),
        reason: days < 0 ? 'Expired' : 'Spoiled',
        notes: `Batch ${batch.batchCode}`,
      });
    } else {
      setForm({
        ingredientId: ingredients[0]?.id ?? '',
        batchId: '',
        qty: '1',
        reason: 'Spoiled',
        notes: '',
      });
    }
    setModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const qty = Number(form.qty);
    if (!form.ingredientId || !qty || qty <= 0) {
      showToast('Enter a valid wastage quantity', 'danger');
      return;
    }
    reportWastage({
      ingredientId: form.ingredientId,
      batchId: form.batchId || undefined,
      qty,
      reason: form.reason,
      notes: form.notes.trim(),
    });
    setModalOpen(false);
  };

  const totalWastageValue = useMemo(() => {
    return wastageRecords.reduce((sum, w) => {
      const ing = ingredients.find((i) => i.id === w.ingredientId);
      return sum + w.qty * (ing?.unitCost ?? 0);
    }, 0);
  }, [wastageRecords, ingredients]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-[Outfit] text-2xl font-extrabold text-[#292929]">
            Expiry & Wastage Management
          </h1>
          <p className="text-sm text-[#7A726A]">
            Monitor batches approaching expiry, discard expired items, and log wastage with automatic stock updates.
          </p>
        </div>

        <button
          type="button"
          onClick={() => openReportModal()}
          className="inline-flex items-center gap-2 self-start rounded-2xl bg-[#E05252] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#C94141]"
        >
          <Trash2 className="h-4 w-4" />
          Report Spoiled / Wastage
        </button>
      </div>

      {/* Alert Cards */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Expired Batches */}
        <div className="rounded-3xl border border-[#F5BDBD] bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#FDECEC] text-[#E05252]">
                <ShieldAlert className="h-5 w-5" />
              </div>
              <div>
                <h2 className="font-[Outfit] text-lg font-bold text-[#292929]">
                  Expired Batches ({expiredBatches.length})
                </h2>
                <p className="text-xs text-[#7A726A]">Discard immediately & log wastage</p>
              </div>
            </div>
          </div>

          <div className="mt-4 space-y-2.5">
            {expiredBatches.length === 0 ? (
              <p className="rounded-2xl bg-[#EAF7F0] p-4 text-center text-xs font-semibold text-[#287D50]">
                No expired batches currently in stock!
              </p>
            ) : (
              expiredBatches.map((b) => {
                const ing = ingredients.find((i) => i.id === b.ingredientId);
                return (
                  <div
                    key={b.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#F5BDBD] bg-[#FDECEC]/50 p-3.5"
                  >
                    <div>
                      <p className="font-semibold text-[#292929]">
                        {ing?.emoji} {ing?.name}{' '}
                        <span className="font-mono text-xs text-[#7A726A]">({b.batchCode})</span>
                      </p>
                      <p className="text-xs text-[#C43C3C]">
                        {ing ? formatQty(b.remainingQty, ing.unit) : b.remainingQty} • Expired on{' '}
                        {b.expiryDate}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => openReportModal(b)}
                      className="rounded-xl bg-[#E05252] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#C94141]"
                    >
                      Write Off Batch
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Expiring Soon */}
        <div className="rounded-3xl border border-[#FAD29B] bg-white p-5 shadow-xs">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#FFF3E0] text-[#FF8A3D]">
              <Clock className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-[Outfit] text-lg font-bold text-[#292929]">
                Approaching Expiry ({expiringSoonBatches.length})
              </h2>
              <p className="text-xs text-[#7A726A]">Use within 3 days to prevent wastage</p>
            </div>
          </div>

          <div className="mt-4 space-y-2.5">
            {expiringSoonBatches.length === 0 ? (
              <p className="rounded-2xl bg-[#FFF9F1] p-4 text-center text-xs font-semibold text-[#7A726A]">
                No batches expiring in the next 3 days.
              </p>
            ) : (
              expiringSoonBatches.map((b) => {
                const ing = ingredients.find((i) => i.id === b.ingredientId);
                const days = getDaysUntilExpiry(b.expiryDate);
                return (
                  <div
                    key={b.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#FAD29B] bg-[#FFFDF9] p-3.5"
                  >
                    <div>
                      <p className="font-semibold text-[#292929]">
                        {ing?.emoji} {ing?.name}{' '}
                        <span className="font-mono text-xs text-[#7A726A]">({b.batchCode})</span>
                      </p>
                      <p className="text-xs text-[#C8641E]">
                        {ing ? formatQty(b.remainingQty, ing.unit) : b.remainingQty} •{' '}
                        {days === 0 ? 'Expires today' : `Expires in ${days} day(s)`}
                      </p>
                    </div>
                    <StockStatusBadge status="EXPIRING_SOON" />
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* Wastage Log Table */}
      <div className="rounded-3xl border border-[#F0E3D0] bg-white p-5 shadow-xs">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-[Outfit] text-lg font-bold text-[#292929]">Wastage Ledger</h2>
            <p className="text-xs text-[#7A726A]">
              Total recorded wastage value:{' '}
              <strong className="text-[#E05252]">
                {formatCurrency(totalWastageValue, restaurant.currencySymbol)}
              </strong>
            </p>
          </div>
        </div>

        <div className="pantrix-table-wrapper" tabIndex={0} role="region" aria-label="Wastage log">
          <table className="pantrix-table min-w-[680px] text-left text-sm">
            <thead className="bg-[#FFF9F1] text-xs font-bold uppercase tracking-wider text-[#7A726A]">
              <tr>
                <th className="border-b border-[#F0E3D0] px-4 py-3">Date</th>
                <th className="border-b border-[#F0E3D0] px-4 py-3">Ingredient</th>
                <th className="border-b border-[#F0E3D0] px-4 py-3">Qty Wasted</th>
                <th className="border-b border-[#F0E3D0] px-4 py-3">Reason</th>
                <th className="border-b border-[#F0E3D0] px-4 py-3">Est. Loss</th>
                <th className="border-b border-[#F0E3D0] px-4 py-3">Reported By</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F6ECE0]">
              {wastageRecords.map((w) => {
                const ing = ingredients.find((i) => i.id === w.ingredientId);
                return (
                  <tr key={w.id} className="hover:bg-[#FFFDF9]">
                    <td className="px-4 py-3 text-xs text-[#6B6560]">
                      {w.timestamp.replace('T', ' ').slice(0, 16)}
                    </td>
                    <td className="px-4 py-3 font-semibold">
                      {ing?.emoji} {ing?.name ?? 'Unknown'}
                    </td>
                    <td className="px-4 py-3 font-bold text-[#E05252]">
                      {ing ? formatQty(w.qty, ing.unit) : w.qty}
                    </td>
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#FDECEC] px-2.5 py-0.5 text-xs font-semibold text-[#C43C3C]">
                        <AlertTriangle className="h-3 w-3" />
                        {w.reason}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-medium text-[#292929]">
                      {formatCurrency(w.qty * (ing?.unitCost ?? 0), restaurant.currencySymbol)}
                    </td>
                    <td className="px-4 py-3 text-[#5A534C]">{w.reportedBy}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Report Wastage Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Report Spoiled / Wastage"
        subtitle="Quantities reported here are automatically deducted from available stock."
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#5A534C]">Ingredient</label>
            <select
              value={form.ingredientId}
              onChange={(e) => setForm({ ...form, ingredientId: e.target.value, batchId: '' })}
              className="w-full rounded-xl border border-[#E6DACB] bg-[#FFFDF9] px-3.5 py-2 text-sm"
            >
              {ingredients.map((i) => (
                <option key={i.id} value={i.id}>
                  {i.emoji} {i.name} ({formatQty(i.currentQty, i.unit)} on hand)
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#5A534C]">
                Wastage Quantity
              </label>
              <input
                type="number"
                step="any"
                min="0.01"
                required
                value={form.qty}
                onChange={(e) => setForm({ ...form, qty: e.target.value })}
                className="w-full rounded-xl border border-[#E6DACB] bg-[#FFFDF9] px-3.5 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#5A534C]">Reason</label>
              <select
                value={form.reason}
                onChange={(e) => setForm({ ...form, reason: e.target.value as WastageReason })}
                className="w-full rounded-xl border border-[#E6DACB] bg-[#FFFDF9] px-3.5 py-2 text-sm"
              >
                {REASONS.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#5A534C]">Notes</label>
            <input
              type="text"
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              placeholder="Optional details about spoilage or prep error"
              className="w-full rounded-xl border border-[#E6DACB] bg-[#FFFDF9] px-3.5 py-2 text-sm"
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-xl border border-[#E6DACB] px-4 py-2 text-sm font-semibold text-[#5A534C]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-[#E05252] px-5 py-2 text-sm font-semibold text-white hover:bg-[#C94141]"
            >
              Record Wastage
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
