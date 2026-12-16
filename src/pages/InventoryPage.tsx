import React, { useMemo, useState } from 'react';
import { Boxes, History, PlusCircle } from 'lucide-react';
import { usePantrix } from '../context/PantrixContext';
import { Modal } from '../components/ui/Modal';
import { StockStatusBadge, TransactionBadge } from '../components/ui/StatusBadge';
import type { TransactionType } from '../types/pantrix';
import { formatQty, getBatchStatus, getDaysUntilExpiry, offsetDateISO } from '../utils/inventory';

export const InventoryPage: React.FC = () => {
  const { state, recordStockMovement, showToast } = usePantrix();
  const { ingredients, batches, suppliers, transactions, currentRole } = state;

  const [tab, setTab] = useState<'batches' | 'history'>('batches');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [modalOpen, setModalOpen] = useState(false);

  const [txForm, setTxForm] = useState<{
    ingredientId: string;
    type: TransactionType;
    qty: string;
    reason: string;
    expiryDate: string;
  }>({
    ingredientId: ingredients[0]?.id ?? '',
    type: 'STOCK_IN',
    qty: '5',
    reason: '',
    expiryDate: offsetDateISO(14),
  });

  const filteredBatches = useMemo(() => {
    return batches.filter((b) => {
      if (b.remainingQty <= 0 && b.spoiledQty <= 0) return false;
      if (statusFilter === 'ALL') return true;
      return getBatchStatus(b) === statusFilter;
    });
  }, [batches, statusFilter]);

  const handleRecordTx = (e: React.FormEvent) => {
    e.preventDefault();
    const qty = Number(txForm.qty);
    if (!txForm.ingredientId || Number.isNaN(qty) || (qty <= 0 && txForm.type !== 'ADJUSTMENT')) {
      showToast('Please enter a valid quantity', 'danger');
      return;
    }
    recordStockMovement({
      ingredientId: txForm.ingredientId,
      type: txForm.type,
      qty,
      reason: txForm.reason.trim() || `${txForm.type.replace('_', ' ')} entry`,
      expiryDate: txForm.type === 'STOCK_IN' ? txForm.expiryDate : undefined,
    });
    setModalOpen(false);
    setTxForm((prev) => ({ ...prev, reason: '' }));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-[Outfit] text-2xl font-extrabold text-[#292929]">
            Inventory & Stock Batches
          </h1>
          <p className="text-sm text-[#7A726A]">
            Batch-wise expiry tracking, stock movements, adjustments, and full audit history.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setTxForm((prev) => ({
              ...prev,
              type: currentRole === 'KITCHEN_STAFF' ? 'STOCK_OUT' : 'STOCK_IN',
              ingredientId: ingredients[0]?.id ?? '',
            }));
            setModalOpen(true);
          }}
          className="inline-flex items-center gap-2 self-start rounded-2xl bg-[#FF8A3D] px-4 py-2.5 text-sm font-semibold text-white shadow-[0_6px_16px_rgba(255,138,61,0.28)] transition hover:bg-[#EE782B]"
        >
          <PlusCircle className="h-4 w-4" />
          Record Stock Movement
        </button>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-2xl border border-[#F0E3D0] bg-white p-1">
          <button
            type="button"
            onClick={() => setTab('batches')}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${
              tab === 'batches' ? 'bg-[#FF8A3D] text-white' : 'text-[#6B6560] hover:text-[#292929]'
            }`}
          >
            <Boxes className="h-4 w-4" />
            Batch Inventory ({filteredBatches.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('history')}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${
              tab === 'history' ? 'bg-[#FF8A3D] text-white' : 'text-[#6B6560] hover:text-[#292929]'
            }`}
          >
            <History className="h-4 w-4" />
            Stock History ({transactions.length})
          </button>
        </div>

        {tab === 'batches' && (
          <select
            aria-label="Filter batches by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-2xl border border-[#EFE2D1] bg-white px-3.5 py-2 text-sm font-medium text-[#292929]"
          >
            <option value="ALL">All Batch Statuses</option>
            <option value="IN_STOCK">In Stock</option>
            <option value="EXPIRING_SOON">Expiring Soon</option>
            <option value="EXPIRED">Expired</option>
            <option value="SPOILED">Spoiled</option>
          </select>
        )}
      </div>

      {tab === 'batches' ? (
        <div className="overflow-hidden rounded-3xl border border-[#F0E3D0] bg-white shadow-xs">
          <div className="pantrix-table-wrapper max-h-[600px]" tabIndex={0} role="region" aria-label="Stock batches">
            <table className="pantrix-table min-w-[780px] text-left text-sm">
              <thead className="bg-[#FFF9F1] text-xs font-bold uppercase tracking-wider text-[#7A726A]">
                <tr>
                  <th className="border-b border-[#F0E3D0] px-5 py-3.5">Batch Code</th>
                  <th className="border-b border-[#F0E3D0] px-4 py-3.5">Ingredient</th>
                  <th className="border-b border-[#F0E3D0] px-4 py-3.5">Remaining / Initial</th>
                  <th className="border-b border-[#F0E3D0] px-4 py-3.5">Purchase Date</th>
                  <th className="border-b border-[#F0E3D0] px-4 py-3.5">Expiry Date</th>
                  <th className="border-b border-[#F0E3D0] px-4 py-3.5">Supplier</th>
                  <th className="border-b border-[#F0E3D0] px-5 py-3.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F6ECE0]">
                {filteredBatches.map((batch) => {
                  const ing = ingredients.find((i) => i.id === batch.ingredientId);
                  const sup = suppliers.find((s) => s.id === batch.supplierId);
                  const status = getBatchStatus(batch);
                  const days = getDaysUntilExpiry(batch.expiryDate);

                  return (
                    <tr key={batch.id} className="hover:bg-[#FFFDF9]">
                      <td className="px-5 py-3.5 font-mono text-xs font-bold text-[#292929]">
                        {batch.batchCode}
                      </td>
                      <td className="px-4 py-3.5 font-semibold">
                        {ing?.emoji} {ing?.name ?? 'Unknown'}
                      </td>
                      <td className="px-4 py-3.5">
                        <span className="font-bold text-[#292929]">
                          {ing ? formatQty(batch.remainingQty, ing.unit) : batch.remainingQty}
                        </span>
                        <span className="text-xs text-[#7A726A]">
                          {' '}
                          / {ing ? formatQty(batch.initialQty, ing.unit) : batch.initialQty}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-[#5A534C]">{batch.purchaseDate}</td>
                      <td className="px-4 py-3.5">
                        <p className="font-medium text-[#292929]">{batch.expiryDate}</p>
                        <p className="text-xs text-[#7A726A]">
                          {days < 0
                            ? `${Math.abs(days)}d overdue`
                            : days === 0
                              ? 'Expires today'
                              : `${days}d remaining`}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 text-[#5A534C]">{sup?.name ?? '—'}</td>
                      <td className="px-5 py-3.5">
                        <StockStatusBadge status={status} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="overflow-hidden rounded-3xl border border-[#F0E3D0] bg-white shadow-xs">
          <div className="pantrix-table-wrapper max-h-[600px]" tabIndex={0} role="region" aria-label="Stock history">
            <table className="pantrix-table min-w-[760px] text-left text-sm">
              <thead className="bg-[#FFF9F1] text-xs font-bold uppercase tracking-wider text-[#7A726A]">
                <tr>
                  <th className="border-b border-[#F0E3D0] px-5 py-3.5">Timestamp</th>
                  <th className="border-b border-[#F0E3D0] px-4 py-3.5">Ingredient</th>
                  <th className="border-b border-[#F0E3D0] px-4 py-3.5">Type</th>
                  <th className="border-b border-[#F0E3D0] px-4 py-3.5">Quantity</th>
                  <th className="border-b border-[#F0E3D0] px-4 py-3.5">Reason</th>
                  <th className="border-b border-[#F0E3D0] px-5 py-3.5">Performed By</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F6ECE0]">
                {transactions.map((tx) => {
                  const ing = ingredients.find((i) => i.id === tx.ingredientId);
                  return (
                    <tr key={tx.id} className="hover:bg-[#FFFDF9]">
                      <td className="px-5 py-3.5 text-xs text-[#6B6560]">
                        {tx.timestamp.replace('T', ' ').slice(0, 16)}
                      </td>
                      <td className="px-4 py-3.5 font-semibold">
                        {ing?.emoji} {ing?.name ?? 'Unknown'}
                      </td>
                      <td className="px-4 py-3.5">
                        <TransactionBadge type={tx.type} />
                      </td>
                      <td className="px-4 py-3.5 font-bold text-[#292929]">
                        {ing ? formatQty(tx.qty, ing.unit) : tx.qty}
                      </td>
                      <td className="px-4 py-3.5 text-[#5A534C]">{tx.reason}</td>
                      <td className="px-5 py-3.5 text-[#5A534C]">{tx.performedBy}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Record Stock Movement Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Record Stock Movement"
        subtitle="Log stock in, kitchen consumption, physical count adjustment, or wastage."
      >
        <form onSubmit={handleRecordTx} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#5A534C]">Movement Type</label>
            <select
              value={txForm.type}
              onChange={(e) => setTxForm({ ...txForm, type: e.target.value as TransactionType })}
              className="w-full rounded-xl border border-[#E6DACB] bg-[#FFFDF9] px-3.5 py-2 text-sm focus:border-[#FF8A3D] focus:outline-none"
            >
              {currentRole !== 'KITCHEN_STAFF' && <option value="STOCK_IN">Stock In (Restock)</option>}
              <option value="STOCK_OUT">Stock Out (Consumption)</option>
              {currentRole !== 'KITCHEN_STAFF' && (
                <option value="ADJUSTMENT">Stock Adjustment (Set Exact Qty)</option>
              )}
              <option value="WASTAGE">Stock Wastage</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#5A534C]">Ingredient</label>
            <select
              value={txForm.ingredientId}
              onChange={(e) => setTxForm({ ...txForm, ingredientId: e.target.value })}
              className="w-full rounded-xl border border-[#E6DACB] bg-[#FFFDF9] px-3.5 py-2 text-sm focus:border-[#FF8A3D] focus:outline-none"
            >
              {ingredients.map((i) => (
                <option key={i.id} value={i.id}>
                  {i.emoji} {i.name} ({formatQty(i.currentQty, i.unit)})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#5A534C]">
                {txForm.type === 'ADJUSTMENT' ? 'New Exact Quantity' : 'Quantity'}
              </label>
              <input
                type="number"
                step="any"
                min="0"
                required
                value={txForm.qty}
                onChange={(e) => setTxForm({ ...txForm, qty: e.target.value })}
                className="w-full rounded-xl border border-[#E6DACB] bg-[#FFFDF9] px-3.5 py-2 text-sm focus:border-[#FF8A3D] focus:outline-none"
              />
            </div>
            {txForm.type === 'STOCK_IN' && (
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#5A534C]">
                  Batch Expiry Date
                </label>
                <input
                  type="date"
                  value={txForm.expiryDate}
                  onChange={(e) => setTxForm({ ...txForm, expiryDate: e.target.value })}
                  className="w-full rounded-xl border border-[#E6DACB] bg-[#FFFDF9] px-3.5 py-2 text-sm focus:border-[#FF8A3D] focus:outline-none"
                />
              </div>
            )}
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#5A534C]">Reason / Notes</label>
            <input
              type="text"
              value={txForm.reason}
              onChange={(e) => setTxForm({ ...txForm, reason: e.target.value })}
              placeholder="e.g., Afternoon prep, Vendor drop-off, Audit recount"
              className="w-full rounded-xl border border-[#E6DACB] bg-[#FFFDF9] px-3.5 py-2 text-sm focus:border-[#FF8A3D] focus:outline-none"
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
              className="rounded-xl bg-[#FF8A3D] px-5 py-2 text-sm font-semibold text-white hover:bg-[#EE782B]"
            >
              Save Movement
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
