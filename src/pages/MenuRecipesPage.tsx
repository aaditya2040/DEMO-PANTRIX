import React, { useState } from 'react';
import { Clock, Edit3, FolderPlus, ImagePlus, Plus, Trash2 } from 'lucide-react';
import { usePantrix } from '../context/PantrixContext';
import { Modal } from '../components/ui/Modal';
import { DishAvailabilityBadge } from '../components/ui/StatusBadge';
import type { MenuItem, RecipeIngredient } from '../types/pantrix';
import { computeDishAvailability, formatCurrency, formatQty } from '../utils/inventory';

export const MenuRecipesPage: React.FC = () => {
  const {
    state,
    addMenuCategory,
    addMenuItem,
    updateMenuItem,
    deleteMenuItem,
    showToast,
  } = usePantrix();
  const { menuCategories, menuItems, ingredients, currentRole, restaurant } = state;
  const canEdit = currentRole !== 'KITCHEN_STAFF';

  const [selectedCat, setSelectedCat] = useState<string>('ALL');
  const [catModalOpen, setCatModalOpen] = useState(false);
  const [catForm, setCatForm] = useState({ name: '', description: '', emoji: '🍽️' });

  const [dishModalOpen, setDishModalOpen] = useState(false);
  const [editingDish, setEditingDish] = useState<MenuItem | null>(null);
  const [dishForm, setDishForm] = useState<{
    name: string;
    categoryId: string;
    description: string;
    price: string;
    prepTimeMins: string;
    emoji: string;
    imageUrl: string;
    recipe: RecipeIngredient[];
  }>({
    name: '',
    categoryId: menuCategories[0]?.id ?? '',
    description: '',
    price: '14.00',
    prepTimeMins: '20',
    emoji: '🍲',
    imageUrl: '',
    recipe: [],
  });

  const visibleDishes = menuItems.filter(
    (d) => selectedCat === 'ALL' || d.categoryId === selectedCat
  );

  const openAddDish = () => {
    setEditingDish(null);
    setDishForm({
      name: '',
      categoryId: menuCategories[0]?.id ?? '',
      description: '',
      price: '15.00',
      prepTimeMins: '20',
      emoji: '🍛',
      imageUrl: '',
      recipe: ingredients[0] ? [{ ingredientId: ingredients[0].id, qtyPerServing: 0.2 }] : [],
    });
    setDishModalOpen(true);
  };

  const openEditDish = (dish: MenuItem) => {
    setEditingDish(dish);
    setDishForm({
      name: dish.name,
      categoryId: dish.categoryId,
      description: dish.description,
      price: String(dish.price),
      prepTimeMins: String(dish.prepTimeMins),
      emoji: dish.emoji,
      imageUrl: dish.imageUrl ?? '',
      recipe: dish.recipe,
    });
    setDishModalOpen(true);
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setDishForm((prev) => ({ ...prev, imageUrl: reader.result as string }));
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveCategory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!catForm.name.trim()) return;
    addMenuCategory({
      name: catForm.name.trim(),
      description: catForm.description.trim(),
      emoji: catForm.emoji || '🍽️',
    });
    setCatModalOpen(false);
    setCatForm({ name: '', description: '', emoji: '🍽️' });
  };

  const handleSaveDish = (e: React.FormEvent) => {
    e.preventDefault();
    if (!dishForm.name.trim()) {
      showToast('Dish name is required', 'danger');
      return;
    }
    const payload = {
      name: dishForm.name.trim(),
      categoryId: dishForm.categoryId,
      description: dishForm.description.trim(),
      price: Math.max(0, Number(dishForm.price) || 0),
      prepTimeMins: Math.max(1, Number(dishForm.prepTimeMins) || 15),
      emoji: dishForm.emoji || '🍽️',
      imageUrl: dishForm.imageUrl || undefined,
      recipe: dishForm.recipe.filter((r) => r.qtyPerServing > 0),
      isActive: true,
    };
    if (editingDish) {
      updateMenuItem({ ...editingDish, ...payload });
    } else {
      addMenuItem(payload);
    }
    setDishModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-[Outfit] text-2xl font-extrabold text-[#292929]">
            Menu & Recipe Management
          </h1>
          <p className="text-sm text-[#7A726A]">
            Build recipes per serving and see real-time dish availability from current stock.
          </p>
        </div>

        {canEdit && (
          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => setCatModalOpen(true)}
              className="inline-flex items-center gap-2 rounded-2xl border border-[#E6D5BE] bg-white px-4 py-2.5 text-sm font-semibold text-[#292929] hover:bg-[#FFFDF9]"
            >
              <FolderPlus className="h-4 w-4 text-[#FF8A3D]" />
              Add Category
            </button>
            <button
              type="button"
              onClick={openAddDish}
              className="inline-flex items-center gap-2 rounded-2xl bg-[#FF8A3D] px-4 py-2.5 text-sm font-semibold text-white shadow-[0_6px_16px_rgba(255,138,61,0.28)] transition hover:bg-[#EE782B]"
            >
              <Plus className="h-4 w-4" />
              Add Dish & Recipe
            </button>
          </div>
        )}
      </div>

      {/* Category Tabs */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setSelectedCat('ALL')}
          className={`rounded-2xl px-4 py-2 text-xs font-bold transition ${
            selectedCat === 'ALL'
              ? 'bg-[#FF8A3D] text-white'
              : 'border border-[#EFE2D1] bg-white text-[#5A534C] hover:bg-[#FFF9F1]'
          }`}
        >
          All Dishes ({menuItems.length})
        </button>
        {menuCategories.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => setSelectedCat(cat.id)}
            className={`rounded-2xl px-4 py-2 text-xs font-bold transition ${
              selectedCat === cat.id
                ? 'bg-[#FF8A3D] text-white'
                : 'border border-[#EFE2D1] bg-white text-[#5A534C] hover:bg-[#FFF9F1]'
            }`}
          >
            {cat.emoji} {cat.name}
          </button>
        ))}
      </div>

      {/* Dish Cards Grid */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
        {visibleDishes.map((dish) => {
          const cat = menuCategories.find((c) => c.id === dish.categoryId);
          const avail = computeDishAvailability(dish, ingredients);

          return (
            <div
              key={dish.id}
              className="flex flex-col justify-between overflow-hidden rounded-3xl border border-[#F0E3D0] bg-white shadow-xs transition hover:-translate-y-0.5 hover:shadow-md"
            >
              <div>
                {/* Visual Header */}
                <div className="relative flex h-36 items-center justify-center bg-gradient-to-br from-[#FFF3E0] via-[#FFF9F1] to-[#FFE7A3]/60">
                  {dish.imageUrl ? (
                    <img
                      src={dish.imageUrl}
                      alt={dish.name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <span className="text-6xl">{dish.emoji}</span>
                  )}
                  <div className="absolute top-3 right-3">
                    <DishAvailabilityBadge status={avail.status} />
                  </div>
                  <div className="absolute bottom-3 left-3 rounded-xl bg-white/90 px-2.5 py-1 text-xs font-bold text-[#292929] backdrop-blur-xs">
                    {cat?.name ?? 'Menu'}
                  </div>
                </div>

                <div className="p-5">
                  <div className="flex items-start justify-between gap-2">
                    <h2 className="font-[Outfit] text-lg font-bold text-[#292929]">{dish.name}</h2>
                    <span className="font-[Outfit] text-lg font-extrabold text-[#FF8A3D]">
                      {formatCurrency(dish.price, restaurant.currencySymbol)}
                    </span>
                  </div>
                  <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[#6B6560]">
                    {dish.description}
                  </p>

                  <div className="mt-3 flex items-center gap-4 text-xs font-medium text-[#7A726A]">
                    <span className="flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5 text-[#FF8A3D]" /> {dish.prepTimeMins} mins
                    </span>
                    <span>
                      Max cookable: <strong className="text-[#292929]">{avail.maxServings}</strong>{' '}
                      servings
                    </span>
                  </div>

                  {/* Recipe Ingredients */}
                  <div className="mt-4 rounded-2xl border border-[#F5ECE0] bg-[#FFFDF9] p-3">
                    <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-[#7A726A]">
                      Recipe / Serving (Est. cost:{' '}
                      {formatCurrency(avail.estimatedCostPerServing, restaurant.currencySymbol)})
                    </p>
                    <div className="space-y-1">
                      {dish.recipe.map((rec) => {
                        const ing = ingredients.find((i) => i.id === rec.ingredientId);
                        if (!ing) return null;
                        const enough = ing.currentQty >= rec.qtyPerServing;
                        return (
                          <div
                            key={rec.ingredientId}
                            className="flex items-center justify-between text-xs"
                          >
                            <span className="text-[#5A534C]">
                              {ing.emoji} {ing.name}
                            </span>
                            <span
                              className={`font-semibold ${
                                enough ? 'text-[#292929]' : 'text-[#E05252]'
                              }`}
                            >
                              {formatQty(rec.qtyPerServing, ing.unit)}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>

              {canEdit && (
                <div className="flex items-center justify-end gap-2 border-t border-[#F5ECE0] px-5 py-3">
                  <button
                    type="button"
                    onClick={() => openEditDish(dish)}
                    className="inline-flex items-center gap-1 rounded-xl bg-[#FFF3E0] px-3 py-1.5 text-xs font-semibold text-[#C8641E] hover:bg-[#FF8A3D] hover:text-white"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                    Edit Recipe
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteMenuItem(dish.id)}
                    aria-label={`Delete ${dish.name}`}
                    className="rounded-xl border border-[#F7D7D7] p-1.5 text-[#E05252] hover:bg-[#FDECEC]"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Add Category Modal */}
      <Modal open={catModalOpen} onClose={() => setCatModalOpen(false)} title="Add Menu Category">
        <form onSubmit={handleSaveCategory} className="space-y-4">
          <div className="grid grid-cols-4 gap-3">
            <div className="col-span-3">
              <label className="mb-1 block text-xs font-semibold text-[#5A534C]">
                Category Name *
              </label>
              <input
                type="text"
                required
                autoFocus
                value={catForm.name}
                onChange={(e) => setCatForm({ ...catForm, name: e.target.value })}
                placeholder="e.g., Desserts"
                className="w-full rounded-xl border border-[#E6DACB] bg-[#FFFDF9] px-3.5 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#5A534C]">Emoji</label>
              <input
                type="text"
                value={catForm.emoji}
                onChange={(e) => setCatForm({ ...catForm, emoji: e.target.value })}
                className="w-full rounded-xl border border-[#E6DACB] bg-[#FFFDF9] px-3.5 py-2 text-center text-lg"
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#5A534C]">Description</label>
            <input
              type="text"
              value={catForm.description}
              onChange={(e) => setCatForm({ ...catForm, description: e.target.value })}
              className="w-full rounded-xl border border-[#E6DACB] bg-[#FFFDF9] px-3.5 py-2 text-sm"
            />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setCatModalOpen(false)}
              className="rounded-xl border border-[#E6DACB] px-4 py-2 text-sm font-semibold text-[#5A534C]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-[#FF8A3D] px-5 py-2 text-sm font-semibold text-white"
            >
              Create Category
            </button>
          </div>
        </form>
      </Modal>

      {/* Add/Edit Dish Modal */}
      <Modal
        open={dishModalOpen}
        onClose={() => setDishModalOpen(false)}
        title={editingDish ? `Edit ${editingDish.name}` : 'Add Dish & Recipe'}
        subtitle="Specify dish details, optional image, and exact ingredient quantities per serving."
        maxWidthClass="w-full max-w-2xl"
      >
        <form onSubmit={handleSaveDish} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
            <div className="sm:col-span-3">
              <label className="mb-1 block text-xs font-semibold text-[#5A534C]">Dish Name *</label>
              <input
                type="text"
                required
                autoFocus
                value={dishForm.name}
                onChange={(e) => setDishForm({ ...dishForm, name: e.target.value })}
                className="w-full rounded-xl border border-[#E6DACB] bg-[#FFFDF9] px-3.5 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#5A534C]">Emoji</label>
              <input
                type="text"
                value={dishForm.emoji}
                onChange={(e) => setDishForm({ ...dishForm, emoji: e.target.value })}
                className="w-full rounded-xl border border-[#E6DACB] bg-[#FFFDF9] px-3.5 py-2 text-center text-lg"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#5A534C]">Category</label>
              <select
                value={dishForm.categoryId}
                onChange={(e) => setDishForm({ ...dishForm, categoryId: e.target.value })}
                className="w-full rounded-xl border border-[#E6DACB] bg-[#FFFDF9] px-3.5 py-2 text-sm"
              >
                {menuCategories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#5A534C]">
                Menu Price ({restaurant.currencySymbol})
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={dishForm.price}
                onChange={(e) => setDishForm({ ...dishForm, price: e.target.value })}
                className="w-full rounded-xl border border-[#E6DACB] bg-[#FFFDF9] px-3.5 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#5A534C]">
                Prep Time (mins)
              </label>
              <input
                type="number"
                min="1"
                value={dishForm.prepTimeMins}
                onChange={(e) => setDishForm({ ...dishForm, prepTimeMins: e.target.value })}
                className="w-full rounded-xl border border-[#E6DACB] bg-[#FFFDF9] px-3.5 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#5A534C]">Description</label>
            <textarea
              rows={2}
              value={dishForm.description}
              onChange={(e) => setDishForm({ ...dishForm, description: e.target.value })}
              className="w-full rounded-xl border border-[#E6DACB] bg-[#FFFDF9] px-3.5 py-2 text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#5A534C]">
              Dish Image (Optional Upload)
            </label>
            <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-[#D8C5AF] bg-[#FFFDF9] px-4 py-2.5 text-xs font-semibold text-[#6B6560] hover:border-[#FF8A3D]">
              <ImagePlus className="h-4 w-4 text-[#FF8A3D]" />
              {dishForm.imageUrl ? 'Image uploaded (click to replace)' : 'Choose food photo...'}
              <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
            </label>
          </div>

          <div>
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-[#7A726A]">
                Recipe Ingredients (Per Serving)
              </span>
              <button
                type="button"
                onClick={() => {
                  const ing = ingredients[0];
                  if (!ing) return;
                  setDishForm((prev) => ({
                    ...prev,
                    recipe: [...prev.recipe, { ingredientId: ing.id, qtyPerServing: 0.1 }],
                  }));
                }}
                className="text-xs font-bold text-[#FF8A3D] hover:underline"
              >
                + Add Ingredient
              </button>
            </div>
            <div className="space-y-2">
              {dishForm.recipe.map((rec, idx) => {
                const selectedIng = ingredients.find((i) => i.id === rec.ingredientId);
                return (
                  <div key={idx} className="flex items-center gap-2">
                    <select
                      value={rec.ingredientId}
                      onChange={(e) =>
                        setDishForm((prev) => ({
                          ...prev,
                          recipe: prev.recipe.map((r, i) =>
                            i === idx ? { ...r, ingredientId: e.target.value } : r
                          ),
                        }))
                      }
                      className="flex-1 rounded-xl border border-[#E6DACB] bg-[#FFFDF9] px-3 py-1.5 text-xs"
                    >
                      {ingredients.map((i) => (
                        <option key={i.id} value={i.id}>
                          {i.emoji} {i.name} ({i.unit})
                        </option>
                      ))}
                    </select>
                    <input
                      type="number"
                      step="any"
                      min="0.001"
                      value={rec.qtyPerServing}
                      onChange={(e) =>
                        setDishForm((prev) => ({
                          ...prev,
                          recipe: prev.recipe.map((r, i) =>
                            i === idx
                              ? { ...r, qtyPerServing: Number(e.target.value) || 0 }
                              : r
                          ),
                        }))
                      }
                      className="w-24 rounded-xl border border-[#E6DACB] bg-[#FFFDF9] px-2.5 py-1.5 text-xs"
                    />
                    <span className="w-12 text-xs font-semibold text-[#7A726A]">
                      {selectedIng?.unit}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setDishForm((prev) => ({
                          ...prev,
                          recipe: prev.recipe.filter((_, i) => i !== idx),
                        }))
                      }
                      className="rounded-lg p-1.5 text-[#E05252] hover:bg-[#FDECEC]"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setDishModalOpen(false)}
              className="rounded-xl border border-[#E6DACB] px-4 py-2 text-sm font-semibold text-[#5A534C]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-[#FF8A3D] px-5 py-2 text-sm font-semibold text-white"
            >
              {editingDish ? 'Save Recipe' : 'Add Dish'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
