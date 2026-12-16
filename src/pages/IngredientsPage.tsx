import React, { useMemo, useState } from 'react';
import {
  ArrowDownUp,
  Edit3,
  Plus,
  Search,
  Trash2,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { usePantrix } from '../context/PantrixContext';
import { Modal } from '../components/ui/Modal';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { StockStatusBadge } from '../components/ui/StatusBadge';
import type { Ingredient, IngredientCategory, StockStatus, Unit } from '../types/pantrix';
import { formatCurrency, formatQty, getIngredientStockStatus } from '../utils/inventory';

const CATEGORIES: IngredientCategory[] = [
  'Produce',
  'Grains & Dry',
  'Dairy',
  'Spices & Oils',
  'Proteins',
  'Beverages',
];

const UNITS: Unit[] = ['kg', 'gm', 'litre', 'ml', 'pieces'];

type SortKey = 'name' | 'category' | 'currentQty' | 'minStockLevel' | 'unitCost';

export const IngredientsPage: React.FC = () => {
  const {
    state,
    addIngredient,
    updateIngredient,
    deleteIngredient,
    recordStockMovement,
    showToast,
  } = usePantrix();
  const { ingredients, batches, suppliers, currentRole, restaurant } = state;
  const canEdit = currentRole !== 'KITCHEN_STAFF';

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [sortKey, setSortKey] = useState<SortKey>('name');
  const [sortDir, setSortDir] = useState<'ascending' | 'descending'>('ascending');
  const [sortAnnouncement, setSortAnnouncement] = useState('');

  // Add/Edit Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Ingredient | null>(null);
  const [form, setForm] = useState<{
    name: string;
    category: IngredientCategory;
    unit: Unit;
    currentQty: string;
    minStockLevel: string;
    unitCost: string;
    preferredSupplierId: string;
    storageLocation: string;
    emoji: string;
  }>({
    name: '',
    category: 'Produce',
    unit: 'kg',
    currentQty: '0',
    minStockLevel: '5',
    unitCost: '2.50',
    preferredSupplierId: suppliers[0]?.id ?? '',
    storageLocation: 'Dry Pantry A',
    emoji: '🥬',
  });

  // Quick Stock Modal
  const [quickStock, setQuickStock] = useState<{
    ingredient: Ingredient;
    type: 'STOCK_IN' | 'STOCK_OUT';
  } | null>(null);
  const [quickQty, setQuickQty] = useState('1');
  const [quickReason, setQuickReason] = useState('');

  // Confirm Delete
  const [deleteTarget, setDeleteTarget] = useState<Ingredient | null>(null);

  const collator = useMemo(
    () => new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' }),
    []
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return ingredients
      .filter((ing) => {
        if (q && !ing.name.toLowerCase().includes(q) && !ing.storageLocation.toLowerCase().includes(q)) {
          return false;
        }
        if (categoryFilter !== 'ALL' && ing.category !== categoryFilter) return false;
        if (statusFilter !== 'ALL') {
          const st: StockStatus = getIngredientStockStatus(ing, batches);
          if (st !== statusFilter) return false;
        }
        return true;
      })
      .sort((a, b) => {
        const factor = sortDir === 'ascending' ? 1 : -1;
        if (sortKey === 'currentQty' || sortKey === 'minStockLevel' || sortKey === 'unitCost') {
          return factor * (a[sortKey] - b[sortKey]);
        }
        return factor * collator.compare(a[sortKey], b[sortKey]);
      });
  }, [ingredients, batches, search, categoryFilter, statusFilter, sortKey, sortDir, collator]);

  const handleSort = (key: SortKey, label: string) => {
    const nextDir = sortKey === key && sortDir === 'ascending' ? 'descending' : 'ascending';
    setSortKey(key);
    setSortDir(nextDir);
    setSortAnnouncement(`Sorted by ${label}, ${nextDir}, ${filtered.length} rows`);
  };

  const openAddModal = () => {
    setEditing(null);
    setForm({
      name: '',
      category: 'Produce',
      unit: 'kg',
      currentQty: '10',
      minStockLevel: '5',
      unitCost: '3.00',
      preferredSupplierId: suppliers[0]?.id ?? '',
      storageLocation: 'Walk-in Cooler',
      emoji: '🥗',
    });
    setModalOpen(true);
  };

  const openEditModal = (ing: Ingredient) => {
    setEditing(ing);
    setForm({
      name: ing.name,
      category: ing.category,
      unit: ing.unit,
      currentQty: String(ing.currentQty),
      minStockLevel: String(ing.minStockLevel),
      unitCost: String(ing.unitCost),
      preferredSupplierId: ing.preferredSupplierId,
      storageLocation: ing.storageLocation,
      emoji: ing.emoji,
    });
    setModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) {
      showToast('Please enter an ingredient name', 'danger');
      return;
    }
    const payload = {
      name: form.name.trim(),
      category: form.category,
      unit: form.unit,
      currentQty: Math.max(0, Number(form.currentQty) || 0),
      minStockLevel: Math.max(0, Number(form.minStockLevel) || 0),
      unitCost: Math.max(0, Number(form.unitCost) || 0),
      preferredSupplierId: form.preferredSupplierId,
      storageLocation: form.storageLocation.trim() || 'Main Pantry',
      emoji: form.emoji || '📦',
    };
    if (editing) {
      updateIngredient({ ...editing, ...payload });
    } else {
      addIngredient(payload);
    }
    setModalOpen(false);
  };

  const handleQuickStockSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickStock) return;
    const qty = Number(quickQty);
    if (!qty || qty <= 0) {
      showToast('Enter a valid positive quantity', 'danger');
      return;
    }
    recordStockMovement({
      ingredientId: quickStock.ingredient.id,
      type: quickStock.type,
      qty,
      reason:
        quickReason.trim() ||
        (quickStock.type === 'STOCK_IN' ? 'Manual Restock' : 'Kitchen Usage'),
    });
    setQuickStock(null);
    setQuickQty('1');
    setQuickReason('');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-[Outfit] text-2xl font-extrabold text-[#292929]">
            Ingredient Management
          </h1>
          <p className="text-sm text-[#7A726A]">
            Track pantry items, minimum thresholds, storage zones, and preferred suppliers.
          </p>
        </div>
        {canEdit && (
          <button
            type="button"
            onClick={openAddModal}
            className="inline-flex items-center gap-2 self-start rounded-2xl bg-[#FF8A3D] px-4 py-2.5 text-sm font-semibold text-white shadow-[0_6px_16px_rgba(255,138,61,0.28)] transition hover:bg-[#EE782B]"
          >
            <Plus className="h-4 w-4" />
            Add Ingredient
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3 rounded-3xl border border-[#F0E3D0] bg-white p-4 shadow-xs">
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#8C7B6B]" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by ingredient or storage location..."
            className="w-full rounded-2xl border border-[#EFE2D1] bg-[#FFF9F1] py-2 pr-4 pl-10 text-sm focus:border-[#FF8A3D] focus:bg-white focus:outline-none"
          />
        </div>

        <select
          aria-label="Filter by category"
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="rounded-2xl border border-[#EFE2D1] bg-[#FFF9F1] px-3.5 py-2 text-sm font-medium text-[#292929] focus:border-[#FF8A3D] focus:outline-none"
        >
          <option value="ALL">All Categories</option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by stock status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-2xl border border-[#EFE2D1] bg-[#FFF9F1] px-3.5 py-2 text-sm font-medium text-[#292929] focus:border-[#FF8A3D] focus:outline-none"
        >
          <option value="ALL">All Statuses</option>
          <option value="IN_STOCK">In Stock</option>
          <option value="LOW_STOCK">Low Stock</option>
          <option value="CRITICAL_STOCK">Critical Stock</option>
          <option value="EXPIRING_SOON">Expiring Soon</option>
          <option value="EXPIRED">Expired</option>
        </select>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-3xl border border-[#F0E3D0] bg-white shadow-xs">
        <div role="status" className="sr-only-live">
          {sortAnnouncement}
        </div>
        <div
          tabIndex={0}
          role="region"
          aria-labelledby="ingredients-table-caption"
          className="pantrix-table-wrapper max-h-[620px]"
        >
          <table className="pantrix-table min-w-[820px] text-left text-sm">
            <caption id="ingredients-table-caption" className="sr-only">
              Kitchen ingredients inventory list
            </caption>
            <thead className="bg-[#FFF9F1] text-xs font-bold uppercase tracking-wider text-[#7A726A]">
              <tr>
                <th
                  scope="col"
                  aria-sort={sortKey === 'name' ? sortDir : undefined}
                  className="border-b border-[#F0E3D0]"
                >
                  <button
                    type="button"
                    aria-description="Sortable"
                    onClick={() => handleSort('name', 'Ingredient')}
                    className="flex w-full items-center gap-1.5 px-5 py-3.5 text-left font-bold hover:text-[#FF8A3D]"
                  >
                    Ingredient
                    <ArrowDownUp className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </th>
                <th
                  scope="col"
                  aria-sort={sortKey === 'category' ? sortDir : undefined}
                  className="border-b border-[#F0E3D0]"
                >
                  <button
                    type="button"
                    aria-description="Sortable"
                    onClick={() => handleSort('category', 'Category')}
                    className="flex w-full items-center gap-1.5 px-4 py-3.5 text-left font-bold hover:text-[#FF8A3D]"
                  >
                    Category
                    <ArrowDownUp className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </th>
                <th
                  scope="col"
                  aria-sort={sortKey === 'currentQty' ? sortDir : undefined}
                  className="border-b border-[#F0E3D0]"
                >
                  <button
                    type="button"
                    aria-description="Sortable"
                    onClick={() => handleSort('currentQty', 'Available')}
                    className="flex w-full items-center gap-1.5 px-4 py-3.5 text-left font-bold hover:text-[#FF8A3D]"
                  >
                    Available
                    <ArrowDownUp className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </th>
                <th
                  scope="col"
                  aria-sort={sortKey === 'minStockLevel' ? sortDir : undefined}
                  className="border-b border-[#F0E3D0]"
                >
                  <button
                    type="button"
                    aria-description="Sortable"
                    onClick={() => handleSort('minStockLevel', 'Min Level')}
                    className="flex w-full items-center gap-1.5 px-4 py-3.5 text-left font-bold hover:text-[#FF8A3D]"
                  >
                    Min Level
                    <ArrowDownUp className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </th>
                <th scope="col" className="border-b border-[#F0E3D0] px-4 py-3.5">
                  Storage & Supplier
                </th>
                <th scope="col" className="border-b border-[#F0E3D0] px-4 py-3.5">
                  Status
                </th>
                <th scope="col" className="border-b border-[#F0E3D0] px-5 py-3.5 text-right">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F6ECE0]">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center text-sm text-[#7A726A]">
                    No ingredients match your filters.
                  </td>
                </tr>
              ) : (
                filtered.map((ing) => {
                  const status = getIngredientStockStatus(ing, batches);
                  const supplier = suppliers.find((s) => s.id === ing.preferredSupplierId);
                  return (
                    <tr key={ing.id} className="transition hover:bg-[#FFFDF9]">
                      <th scope="row" className="px-5 py-3.5 font-semibold text-[#292929]">
                        <div className="flex items-center gap-3">
                          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FFF3E0] text-lg">
                            {ing.emoji}
                          </span>
                          <div>
                            <p className="font-semibold">{ing.name}</p>
                            <p className="text-xs font-normal text-[#7A726A]">
                              {formatCurrency(ing.unitCost, restaurant.currencySymbol)} / {ing.unit}
                            </p>
                          </div>
                        </div>
                      </th>
                      <td className="px-4 py-3.5 text-[#5A534C]">{ing.category}</td>
                      <td className="px-4 py-3.5 font-bold text-[#292929]">
                        {formatQty(ing.currentQty, ing.unit)}
                      </td>
                      <td className="px-4 py-3.5 text-[#6B6560]">
                        {formatQty(ing.minStockLevel, ing.unit)}
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="text-xs font-medium text-[#292929]">{ing.storageLocation}</p>
                        <p className="text-xs text-[#7A726A]">{supplier?.name ?? '—'}</p>
                      </td>
                      <td className="px-4 py-3.5">
                        <StockStatusBadge status={status} />
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          {canEdit && (
                            <button
                              type="button"
                              title="Stock In"
                              onClick={() => {
                                setQuickStock({ ingredient: ing, type: 'STOCK_IN' });
                                setQuickQty('5');
                              }}
                              className="rounded-xl bg-[#EAF7F0] p-2 text-[#287D50] transition hover:bg-[#38A169] hover:text-white"
                            >
                              <TrendingUp className="h-4 w-4" />
                            </button>
                          )}
                          <button
                            type="button"
                            title="Stock Out / Use"
                            onClick={() => {
                              setQuickStock({ ingredient: ing, type: 'STOCK_OUT' });
                              setQuickQty(ing.unit === 'gm' ? '100' : '1');
                            }}
                            className="rounded-xl bg-[#FFF3E0] p-2 text-[#C8641E] transition hover:bg-[#FF8A3D] hover:text-white"
                          >
                            <TrendingDown className="h-4 w-4" />
                          </button>
                          {canEdit && (
                            <>
                              <button
                                type="button"
                                title="Edit ingredient"
                                onClick={() => openEditModal(ing)}
                                className="rounded-xl border border-[#EFE2D1] p-2 text-[#5A534C] transition hover:bg-[#FFF9F1] hover:text-[#292929]"
                              >
                                <Edit3 className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                title="Delete ingredient"
                                onClick={() => setDeleteTarget(ing)}
                                className="rounded-xl border border-[#F7D7D7] p-2 text-[#E05252] transition hover:bg-[#FDECEC]"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add/Edit Ingredient Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Edit ${editing.name}` : 'Add New Ingredient'}
        subtitle="Configure unit, minimum threshold, storage zone, and supplier."
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
            <div className="sm:col-span-3">
              <label className="mb-1 block text-xs font-semibold text-[#5A534C]">
                Ingredient Name *
              </label>
              <input
                type="text"
                required
                autoFocus
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g., Kashmiri Saffron"
                className="w-full rounded-xl border border-[#E6DACB] bg-[#FFFDF9] px-3.5 py-2 text-sm focus:border-[#FF8A3D] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#5A534C]">Icon</label>
              <input
                type="text"
                value={form.emoji}
                onChange={(e) => setForm({ ...form, emoji: e.target.value })}
                className="w-full rounded-xl border border-[#E6DACB] bg-[#FFFDF9] px-3.5 py-2 text-center text-lg focus:border-[#FF8A3D] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#5A534C]">Category</label>
              <select
                value={form.category}
                onChange={(e) =>
                  setForm({ ...form, category: e.target.value as IngredientCategory })
                }
                className="w-full rounded-xl border border-[#E6DACB] bg-[#FFFDF9] px-3.5 py-2 text-sm focus:border-[#FF8A3D] focus:outline-none"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#5A534C]">
                Measurement Unit
              </label>
              <select
                value={form.unit}
                onChange={(e) => setForm({ ...form, unit: e.target.value as Unit })}
                className="w-full rounded-xl border border-[#E6DACB] bg-[#FFFDF9] px-3.5 py-2 text-sm focus:border-[#FF8A3D] focus:outline-none"
              >
                {UNITS.map((u) => (
                  <option key={u} value={u}>
                    {u}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#5A534C]">
                Current Quantity
              </label>
              <input
                type="number"
                step="any"
                min="0"
                value={form.currentQty}
                onChange={(e) => setForm({ ...form, currentQty: e.target.value })}
                className="w-full rounded-xl border border-[#E6DACB] bg-[#FFFDF9] px-3.5 py-2 text-sm focus:border-[#FF8A3D] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#5A534C]">
                Min Stock Level
              </label>
              <input
                type="number"
                step="any"
                min="0"
                value={form.minStockLevel}
                onChange={(e) => setForm({ ...form, minStockLevel: e.target.value })}
                className="w-full rounded-xl border border-[#E6DACB] bg-[#FFFDF9] px-3.5 py-2 text-sm focus:border-[#FF8A3D] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#5A534C]">
                Unit Cost ({restaurant.currencySymbol})
              </label>
              <input
                type="number"
                step="any"
                min="0"
                value={form.unitCost}
                onChange={(e) => setForm({ ...form, unitCost: e.target.value })}
                className="w-full rounded-xl border border-[#E6DACB] bg-[#FFFDF9] px-3.5 py-2 text-sm focus:border-[#FF8A3D] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#5A534C]">
                Preferred Supplier
              </label>
              <select
                value={form.preferredSupplierId}
                onChange={(e) => setForm({ ...form, preferredSupplierId: e.target.value })}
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
                Storage Location
              </label>
              <input
                type="text"
                value={form.storageLocation}
                onChange={(e) => setForm({ ...form, storageLocation: e.target.value })}
                placeholder="e.g., Walk-in Cooler - Rack 2"
                className="w-full rounded-xl border border-[#E6DACB] bg-[#FFFDF9] px-3.5 py-2 text-sm focus:border-[#FF8A3D] focus:outline-none"
              />
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-3">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-xl border border-[#E6DACB] px-4 py-2 text-sm font-semibold text-[#5A534C] hover:bg-[#FFF9F1]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-[#FF8A3D] px-5 py-2 text-sm font-semibold text-white shadow-sm hover:bg-[#EE782B]"
            >
              {editing ? 'Save Changes' : 'Add Ingredient'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Quick Stock In/Out Modal */}
      <Modal
        open={Boolean(quickStock)}
        onClose={() => setQuickStock(null)}
        title={
          quickStock
            ? `${quickStock.type === 'STOCK_IN' ? 'Stock In' : 'Stock Out'}: ${quickStock.ingredient.name}`
            : ''
        }
        subtitle={
          quickStock
            ? `Current balance: ${formatQty(quickStock.ingredient.currentQty, quickStock.ingredient.unit)}`
            : undefined
        }
      >
        {quickStock && (
          <form onSubmit={handleQuickStockSubmit} className="space-y-4">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#5A534C]">
                Quantity ({quickStock.ingredient.unit})
              </label>
              <input
                type="number"
                step="any"
                min="0.01"
                required
                autoFocus
                value={quickQty}
                onChange={(e) => setQuickQty(e.target.value)}
                className="w-full rounded-xl border border-[#E6DACB] bg-[#FFFDF9] px-3.5 py-2 text-sm focus:border-[#FF8A3D] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#5A534C]">Reason / Note</label>
              <input
                type="text"
                value={quickReason}
                onChange={(e) => setQuickReason(e.target.value)}
                placeholder={
                  quickStock.type === 'STOCK_IN' ? 'e.g., Morning delivery' : 'e.g., Lunch service prep'
                }
                className="w-full rounded-xl border border-[#E6DACB] bg-[#FFFDF9] px-3.5 py-2 text-sm focus:border-[#FF8A3D] focus:outline-none"
              />
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setQuickStock(null)}
                className="rounded-xl border border-[#E6DACB] px-4 py-2 text-sm font-semibold text-[#5A534C]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className={`rounded-xl px-5 py-2 text-sm font-semibold text-white ${
                  quickStock.type === 'STOCK_IN' ? 'bg-[#38A169]' : 'bg-[#FF8A3D]'
                }`}
              >
                Confirm {quickStock.type === 'STOCK_IN' ? 'Stock In' : 'Stock Out'}
              </button>
            </div>
          </form>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) deleteIngredient(deleteTarget.id);
        }}
        title="Delete Ingredient?"
        message={`Are you sure you want to remove "${deleteTarget?.name}" and its associated batches from Pantrix?`}
        confirmLabel="Delete Ingredient"
      />
    </div>
  );
};
