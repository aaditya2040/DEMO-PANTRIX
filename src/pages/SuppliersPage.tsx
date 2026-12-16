import React, { useState } from 'react';
import {
  Building2,
  Edit3,
  Mail,
  MapPin,
  Package,
  Phone,
  Plus,
  ShoppingBag,
  Star,
} from 'lucide-react';
import { usePantrix } from '../context/PantrixContext';
import { Modal } from '../components/ui/Modal';
import { POStatusBadge } from '../components/ui/StatusBadge';
import type { IngredientCategory, Supplier } from '../types/pantrix';
import { formatCurrency } from '../utils/inventory';

const CATEGORIES: IngredientCategory[] = [
  'Produce',
  'Grains & Dry',
  'Dairy',
  'Spices & Oils',
  'Proteins',
  'Beverages',
];

export const SuppliersPage: React.FC = () => {
  const { state, addSupplier, updateSupplier, showToast } = usePantrix();
  const { suppliers, ingredients, purchaseOrders, restaurant } = state;

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Supplier | null>(null);
  const [detailSupplier, setDetailSupplier] = useState<Supplier | null>(null);

  const [form, setForm] = useState<{
    name: string;
    contactPerson: string;
    phone: string;
    email: string;
    address: string;
    categories: IngredientCategory[];
    rating: string;
    notes: string;
  }>({
    name: '',
    contactPerson: '',
    phone: '',
    email: '',
    address: '',
    categories: ['Produce'],
    rating: '4.8',
    notes: '',
  });

  const openAdd = () => {
    setEditing(null);
    setForm({
      name: '',
      contactPerson: '',
      phone: '',
      email: '',
      address: '',
      categories: ['Produce'],
      rating: '4.8',
      notes: '',
    });
    setModalOpen(true);
  };

  const openEdit = (sup: Supplier) => {
    setEditing(sup);
    setForm({
      name: sup.name,
      contactPerson: sup.contactPerson,
      phone: sup.phone,
      email: sup.email,
      address: sup.address,
      categories: sup.categories,
      rating: String(sup.rating),
      notes: sup.notes ?? '',
    });
    setModalOpen(true);
  };

  const toggleCat = (cat: IngredientCategory) => {
    setForm((prev) => ({
      ...prev,
      categories: prev.categories.includes(cat)
        ? prev.categories.filter((c) => c !== cat)
        : [...prev.categories, cat],
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.contactPerson.trim()) {
      showToast('Supplier name and contact person are required', 'danger');
      return;
    }
    const payload = {
      name: form.name.trim(),
      contactPerson: form.contactPerson.trim(),
      phone: form.phone.trim(),
      email: form.email.trim(),
      address: form.address.trim(),
      categories: form.categories.length > 0 ? form.categories : (['Produce'] as IngredientCategory[]),
      rating: Math.min(5, Math.max(1, Number(form.rating) || 4.5)),
      notes: form.notes.trim(),
    };
    if (editing) {
      updateSupplier({ ...editing, ...payload });
    } else {
      addSupplier(payload);
    }
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-[Outfit] text-2xl font-extrabold text-[#292929]">
            Supplier Management
          </h1>
          <p className="text-sm text-[#7A726A]">
            Manage vendor contacts, supplied ingredient lines, and outstanding purchase orders.
          </p>
        </div>
        <button
          type="button"
          onClick={openAdd}
          className="inline-flex items-center gap-2 self-start rounded-2xl bg-[#FF8A3D] px-4 py-2.5 text-sm font-semibold text-white shadow-[0_6px_16px_rgba(255,138,61,0.28)] transition hover:bg-[#EE782B]"
        >
          <Plus className="h-4 w-4" />
          Add Supplier
        </button>
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {suppliers.map((sup) => {
          const suppliedIngs = ingredients.filter((i) => i.preferredSupplierId === sup.id);
          const supPOs = purchaseOrders.filter((p) => p.supplierId === sup.id);
          const outstandingPOs = supPOs.filter(
            (p) => p.status === 'PENDING' || p.status === 'APPROVED'
          );

          return (
            <div
              key={sup.id}
              className="flex flex-col justify-between rounded-3xl border border-[#F0E3D0] bg-white p-5 shadow-xs transition hover:shadow-md"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FFF3E0] text-[#FF8A3D]">
                      <Building2 className="h-6 w-6" />
                    </div>
                    <div>
                      <h2 className="font-[Outfit] text-lg font-bold text-[#292929]">
                        {sup.name}
                      </h2>
                      <p className="text-xs font-medium text-[#7A726A]">
                        Contact: {sup.contactPerson}
                      </p>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#FFE7A3]/70 px-2.5 py-1 text-xs font-bold text-[#8E5B0E]">
                    <Star className="h-3.5 w-3.5 fill-[#E8A33A] text-[#E8A33A]" />
                    {sup.rating.toFixed(1)}
                  </span>
                </div>

                <div className="mt-4 space-y-1.5 text-xs text-[#5A534C]">
                  <p className="flex items-center gap-2">
                    <Phone className="h-3.5 w-3.5 text-[#FF8A3D]" /> {sup.phone}
                  </p>
                  <p className="flex items-center gap-2">
                    <Mail className="h-3.5 w-3.5 text-[#FF8A3D]" /> {sup.email}
                  </p>
                  <p className="flex items-center gap-2">
                    <MapPin className="h-3.5 w-3.5 text-[#FF8A3D]" /> {sup.address}
                  </p>
                </div>

                <div className="mt-4 flex flex-wrap gap-1.5">
                  {sup.categories.map((c) => (
                    <span
                      key={c}
                      className="rounded-lg bg-[#FFF9F1] px-2.5 py-1 text-[11px] font-semibold text-[#6B6560] ring-1 ring-[#EFE2D1]"
                    >
                      {c}
                    </span>
                  ))}
                </div>
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#F5ECE0] pt-4">
                <div className="flex items-center gap-4 text-xs font-semibold">
                  <span className="flex items-center gap-1 text-[#292929]">
                    <Package className="h-3.5 w-3.5 text-[#38A169]" />
                    {suppliedIngs.length} Ingredients
                  </span>
                  <span className="flex items-center gap-1 text-[#292929]">
                    <ShoppingBag className="h-3.5 w-3.5 text-[#FF8A3D]" />
                    {outstandingPOs.length} Open POs
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setDetailSupplier(sup)}
                    className="rounded-xl border border-[#EFE2D1] px-3 py-1.5 text-xs font-semibold text-[#292929] hover:bg-[#FFF9F1]"
                  >
                    History & Items
                  </button>
                  <button
                    type="button"
                    onClick={() => openEdit(sup)}
                    className="inline-flex items-center gap-1 rounded-xl bg-[#FFF3E0] px-3 py-1.5 text-xs font-semibold text-[#C8641E] hover:bg-[#FF8A3D] hover:text-white"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                    Edit
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Add/Edit Supplier Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Edit ${editing.name}` : 'Add New Supplier'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#5A534C]">
                Supplier Name *
              </label>
              <input
                type="text"
                required
                autoFocus
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full rounded-xl border border-[#E6DACB] bg-[#FFFDF9] px-3.5 py-2 text-sm focus:border-[#FF8A3D] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#5A534C]">
                Contact Person *
              </label>
              <input
                type="text"
                required
                value={form.contactPerson}
                onChange={(e) => setForm({ ...form, contactPerson: e.target.value })}
                className="w-full rounded-xl border border-[#E6DACB] bg-[#FFFDF9] px-3.5 py-2 text-sm focus:border-[#FF8A3D] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#5A534C]">Phone</label>
              <input
                type="tel"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="w-full rounded-xl border border-[#E6DACB] bg-[#FFFDF9] px-3.5 py-2 text-sm focus:border-[#FF8A3D] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#5A534C]">Email</label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full rounded-xl border border-[#E6DACB] bg-[#FFFDF9] px-3.5 py-2 text-sm focus:border-[#FF8A3D] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#5A534C]">Address</label>
            <input
              type="text"
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              className="w-full rounded-xl border border-[#E6DACB] bg-[#FFFDF9] px-3.5 py-2 text-sm focus:border-[#FF8A3D] focus:outline-none"
            />
          </div>

          <div>
            <span className="mb-1.5 block text-xs font-semibold text-[#5A534C]">
              Supplied Categories
            </span>
            <div className="flex flex-wrap gap-2">
              {CATEGORIES.map((cat) => {
                const active = form.categories.includes(cat);
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => toggleCat(cat)}
                    className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                      active
                        ? 'bg-[#FF8A3D] text-white'
                        : 'border border-[#E6DACB] bg-[#FFFDF9] text-[#5A534C]'
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#5A534C]">Notes</label>
            <textarea
              rows={2}
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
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
              {editing ? 'Save Supplier' : 'Add Supplier'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Supplier Details & PO History Modal */}
      <Modal
        open={Boolean(detailSupplier)}
        onClose={() => setDetailSupplier(null)}
        title={detailSupplier?.name ?? ''}
        subtitle="Supplied ingredients and purchase order history"
      >
        {detailSupplier && (
          <div className="space-y-5">
            <div>
              <h2 className="text-xs font-bold uppercase tracking-wider text-[#7A726A]">
                Supplied Ingredients
              </h2>
              <div className="mt-2 flex flex-wrap gap-2">
                {ingredients
                  .filter((i) => i.preferredSupplierId === detailSupplier.id)
                  .map((i) => (
                    <span
                      key={i.id}
                      className="rounded-xl border border-[#EFE2D1] bg-[#FFF9F1] px-3 py-1.5 text-xs font-semibold"
                    >
                      {i.emoji} {i.name}
                    </span>
                  ))}
              </div>
            </div>

            <div>
              <h2 className="text-xs font-bold uppercase tracking-wider text-[#7A726A]">
                Purchase Orders
              </h2>
              <div className="mt-2 space-y-2">
                {purchaseOrders
                  .filter((p) => p.supplierId === detailSupplier.id)
                  .map((po) => {
                    const total = po.items.reduce((s, it) => s + it.qty * it.unitPrice, 0);
                    return (
                      <div
                        key={po.id}
                        className="flex items-center justify-between rounded-2xl border border-[#EFE2D1] bg-[#FFFDF9] p-3"
                      >
                        <div>
                          <p className="text-sm font-bold text-[#292929]">{po.poNumber}</p>
                          <p className="text-xs text-[#7A726A]">
                            Created {po.createdAt} • {po.items.length} item(s) •{' '}
                            {formatCurrency(total, restaurant.currencySymbol)}
                          </p>
                        </div>
                        <POStatusBadge status={po.status} />
                      </div>
                    );
                  })}
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
