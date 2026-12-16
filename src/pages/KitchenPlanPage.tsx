import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  ChefHat,
  Plus,
  ShoppingCart,
  Trash2,
} from 'lucide-react';
import { usePantrix } from '../context/PantrixContext';
import { Modal } from '../components/ui/Modal';
import { PrepStatusBadge } from '../components/ui/StatusBadge';
import {
  computePlanRequirements,
  formatQty,
  getTodayISO,
  offsetDateISO,
} from '../utils/inventory';

export const KitchenPlanPage: React.FC = () => {
  const {
    state,
    addPlanItem,
    updatePlanItem,
    removePlanItem,
    updatePlanStatus,
    createPurchaseOrder,
    setActivePage,
    showToast,
  } = usePantrix();
  const { dailyPlan, menuItems, ingredients, users, currentRole } = state;
  const canPlan = currentRole !== 'KITCHEN_STAFF';

  const [selectedDate, setSelectedDate] = useState(getTodayISO());
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    menuItemId: menuItems[0]?.id ?? '',
    plannedServings: '30',
    assignedTo: users.find((u) => u.role === 'KITCHEN_STAFF')?.name ?? 'Priya Nair',
    notes: '',
  });

  const dayPlans = useMemo(
    () => dailyPlan.filter((p) => p.date === selectedDate),
    [dailyPlan, selectedDate]
  );

  const requirements = useMemo(
    () => computePlanRequirements(dayPlans, menuItems, ingredients),
    [dayPlans, menuItems, ingredients]
  );

  const shortages = useMemo(
    () => requirements.filter((r) => r.shortfallQty > 0),
    [requirements]
  );

  const totalServings = dayPlans.reduce((s, p) => s + p.plannedServings, 0);

  const handleAddPlan = (e: React.FormEvent) => {
    e.preventDefault();
    const servings = Math.max(1, Number(form.plannedServings) || 1);
    addPlanItem({
      date: selectedDate,
      menuItemId: form.menuItemId,
      plannedServings: servings,
      status: 'PLANNED',
      assignedTo: form.assignedTo,
      notes: form.notes.trim(),
    });
    setModalOpen(false);
    setForm((prev) => ({ ...prev, notes: '' }));
  };

  const handleCreateShortagePO = () => {
    if (shortages.length === 0) return;
    // Group by preferred supplier of the first shortage or create a consolidated PO
    const first = shortages[0];
    const supplierId = first.ingredient.preferredSupplierId;
    createPurchaseOrder({
      supplierId,
      expectedDate: offsetDateISO(1),
      items: shortages.map((s) => ({
        ingredientId: s.ingredient.id,
        qty: Math.ceil(s.shortfallQty * 1.1 * 10) / 10,
        unit: s.ingredient.unit,
        unitPrice: s.ingredient.unitCost,
      })),
      notes: `Auto-generated for ${selectedDate} Kitchen Plan shortages.`,
    });
    showToast('Purchase Order created for missing ingredients!');
    setActivePage('purchase-orders');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-[Outfit] text-2xl font-extrabold text-[#292929]">
            Daily Kitchen Planning
          </h1>
          <p className="text-sm text-[#7A726A]">
            Plan servings per dish, calculate total recipe requirements, and detect stock shortages automatically.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 rounded-2xl border border-[#EFE2D1] bg-white px-3.5 py-2">
            <Calendar className="h-4 w-4 text-[#FF8A3D]" />
            <input
              type="date"
              aria-label="Plan date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="bg-transparent text-sm font-semibold text-[#292929] focus:outline-none"
            />
          </div>

          {canPlan && (
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="inline-flex items-center gap-2 rounded-2xl bg-[#FF8A3D] px-4 py-2.5 text-sm font-semibold text-white shadow-[0_6px_16px_rgba(255,138,61,0.28)] transition hover:bg-[#EE782B]"
            >
              <Plus className="h-4 w-4" />
              Add Planned Dish
            </button>
          )}
        </div>
      </div>

      {/* Summary Banner */}
      <div
        className={`flex flex-wrap items-center justify-between gap-4 rounded-3xl border p-5 ${
          shortages.length > 0
            ? 'border-[#F5BDBD] bg-[#FDECEC]/60'
            : 'border-[#BCE5CE] bg-[#EAF7F0]/70'
        }`}
      >
        <div className="flex items-center gap-3.5">
          <div
            className={`flex h-12 w-12 items-center justify-center rounded-2xl ${
              shortages.length > 0 ? 'bg-[#E05252] text-white' : 'bg-[#38A169] text-white'
            }`}
          >
            {shortages.length > 0 ? (
              <AlertTriangle className="h-6 w-6" />
            ) : (
              <CheckCircle2 className="h-6 w-6" />
            )}
          </div>
          <div>
            <h2 className="font-[Outfit] text-lg font-bold text-[#292929]">
              {dayPlans.length} Dishes Planned ({totalServings} Total Servings)
            </h2>
            <p className="text-sm text-[#5A534C]">
              {shortages.length > 0
                ? `${shortages.length} ingredient(s) are short of required quantity for this plan.`
                : 'All required ingredients are available in current inventory.'}
            </p>
          </div>
        </div>

        {canPlan && shortages.length > 0 && (
          <button
            type="button"
            onClick={handleCreateShortagePO}
            className="inline-flex items-center gap-2 rounded-2xl bg-[#E05252] px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-[#C94141]"
          >
            <ShoppingCart className="h-4 w-4" />
            Order Shortages ({shortages.length})
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
        {/* Planned Dishes List */}
        <div className="space-y-4 lg:col-span-2">
          <h2 className="font-[Outfit] text-lg font-bold text-[#292929]">Planned Dishes</h2>
          {dayPlans.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-[#E0D2BE] bg-white p-8 text-center text-sm text-[#7A726A]">
              No dishes scheduled for {selectedDate}. Click “Add Planned Dish” to begin.
            </div>
          ) : (
            dayPlans.map((plan) => {
              const dish = menuItems.find((m) => m.id === plan.menuItemId);
              if (!dish) return null;
              return (
                <div
                  key={plan.id}
                  className="rounded-3xl border border-[#F0E3D0] bg-white p-4 shadow-xs"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#FFF3E0] text-2xl">
                        {dish.emoji}
                      </span>
                      <div>
                        <p className="font-[Outfit] text-base font-bold text-[#292929]">
                          {dish.name}
                        </p>
                        <p className="text-xs text-[#7A726A]">
                          <ChefHat className="mr-1 inline h-3.5 w-3.5 text-[#FF8A3D]" />
                          {plan.assignedTo || 'Kitchen Team'}
                        </p>
                      </div>
                    </div>
                    <PrepStatusBadge status={plan.status} />
                  </div>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <label className="text-xs font-semibold text-[#6B6560]">Servings:</label>
                      <input
                        type="number"
                        min="1"
                        disabled={!canPlan || plan.stockDeducted}
                        value={plan.plannedServings}
                        onChange={(e) =>
                          updatePlanItem({
                            ...plan,
                            plannedServings: Math.max(1, Number(e.target.value) || 1),
                          })
                        }
                        className="w-20 rounded-xl border border-[#E6DACB] bg-[#FFFDF9] px-2.5 py-1 text-sm font-bold text-[#292929] disabled:opacity-60"
                      />
                    </div>

                    <div className="flex items-center gap-2">
                      {plan.status === 'PLANNED' && (
                        <button
                          type="button"
                          onClick={() => updatePlanStatus(plan.id, 'IN_PREP')}
                          className="rounded-xl bg-[#FFF3E0] px-3 py-1.5 text-xs font-bold text-[#C8641E] hover:bg-[#FF8A3D] hover:text-white"
                        >
                          Start Prep
                        </button>
                      )}
                      {plan.status === 'IN_PREP' && (
                        <button
                          type="button"
                          onClick={() => updatePlanStatus(plan.id, 'COMPLETED', true)}
                          className="rounded-xl bg-[#38A169] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#2E8555]"
                        >
                          Complete & Deduct Stock
                        </button>
                      )}
                      {plan.stockDeducted && (
                        <span className="text-[11px] font-semibold text-[#38A169]">
                          Stock deducted ✓
                        </span>
                      )}
                      {canPlan && !plan.stockDeducted && (
                        <button
                          type="button"
                          aria-label={`Remove ${dish.name} from plan`}
                          onClick={() => removePlanItem(plan.id)}
                          className="rounded-xl p-1.5 text-[#E05252] hover:bg-[#FDECEC]"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Aggregated Ingredient Requirements vs Available Stock */}
        <div className="lg:col-span-3">
          <h2 className="mb-4 font-[Outfit] text-lg font-bold text-[#292929]">
            Calculated Ingredient Requirements vs. Stock
          </h2>
          <div className="overflow-hidden rounded-3xl border border-[#F0E3D0] bg-white shadow-xs">
            <div className="pantrix-table-wrapper max-h-[540px]" tabIndex={0} role="region" aria-label="Ingredient requirements">
              <table className="pantrix-table min-w-[540px] text-left text-sm">
                <thead className="bg-[#FFF9F1] text-xs font-bold uppercase tracking-wider text-[#7A726A]">
                  <tr>
                    <th className="border-b border-[#F0E3D0] px-4 py-3.5">Ingredient</th>
                    <th className="border-b border-[#F0E3D0] px-4 py-3.5">Required</th>
                    <th className="border-b border-[#F0E3D0] px-4 py-3.5">In Stock</th>
                    <th className="border-b border-[#F0E3D0] px-4 py-3.5">Status / Shortage</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F6ECE0]">
                  {requirements.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="px-4 py-10 text-center text-sm text-[#7A726A]">
                        Add un-deducted dishes to calculate required ingredients.
                      </td>
                    </tr>
                  ) : (
                    requirements.map((row) => {
                      const isShort = row.shortfallQty > 0;
                      return (
                        <tr
                          key={row.ingredient.id}
                          className={isShort ? 'bg-[#FDECEC]/45' : 'hover:bg-[#FFFDF9]'}
                        >
                          <td className="px-4 py-3">
                            <p className="font-semibold text-[#292929]">
                              {row.ingredient.emoji} {row.ingredient.name}
                            </p>
                            <p className="text-[11px] text-[#7A726A]">
                              {row.dishesUsing
                                .map((d) => `${d.servings}× ${d.dishName}`)
                                .join(', ')}
                            </p>
                          </td>
                          <td className="px-4 py-3 font-bold text-[#292929]">
                            {formatQty(row.totalRequired, row.ingredient.unit)}
                          </td>
                          <td className="px-4 py-3 text-[#5A534C]">
                            {formatQty(row.availableQty, row.ingredient.unit)}
                          </td>
                          <td className="px-4 py-3">
                            {isShort ? (
                              <span className="inline-flex items-center gap-1 rounded-full bg-[#FDECEC] px-2.5 py-1 text-xs font-bold text-[#C43C3C] ring-1 ring-[#F5BDBD]">
                                Short by {formatQty(row.shortfallQty, row.ingredient.unit)}
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 rounded-full bg-[#EAF7F0] px-2.5 py-1 text-xs font-bold text-[#287D50] ring-1 ring-[#BCE5CE]">
                                Sufficient
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      {/* Add Planned Dish Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Add Dish to Daily Kitchen Plan"
        subtitle={`Scheduling for ${selectedDate}`}
      >
        <form onSubmit={handleAddPlan} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#5A534C]">Select Dish</label>
            <select
              value={form.menuItemId}
              onChange={(e) => setForm({ ...form, menuItemId: e.target.value })}
              className="w-full rounded-xl border border-[#E6DACB] bg-[#FFFDF9] px-3.5 py-2 text-sm"
            >
              {menuItems.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.emoji} {m.name}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#5A534C]">
                Planned Servings (Plates)
              </label>
              <input
                type="number"
                min="1"
                required
                value={form.plannedServings}
                onChange={(e) => setForm({ ...form, plannedServings: e.target.value })}
                className="w-full rounded-xl border border-[#E6DACB] bg-[#FFFDF9] px-3.5 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#5A534C]">
                Assign Kitchen Lead
              </label>
              <select
                value={form.assignedTo}
                onChange={(e) => setForm({ ...form, assignedTo: e.target.value })}
                className="w-full rounded-xl border border-[#E6DACB] bg-[#FFFDF9] px-3.5 py-2 text-sm"
              >
                {users
                  .filter((u) => u.status === 'ACTIVE')
                  .map((u) => (
                    <option key={u.id} value={u.name}>
                      {u.name} ({u.role.replace('_', ' ')})
                    </option>
                  ))}
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#5A534C]">Prep Notes</label>
            <input
              type="text"
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              placeholder="e.g., Extra spicy batch for catering"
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
              className="rounded-xl bg-[#FF8A3D] px-5 py-2 text-sm font-semibold text-white"
            >
              Add to Plan
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
