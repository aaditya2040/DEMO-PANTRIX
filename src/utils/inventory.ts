import type {
  AppNotification,
  DailyPlanItem,
  DishAvailability,
  Ingredient,
  MenuItem,
  PurchaseOrder,
  StockBatch,
  StockStatus,
  Unit,
} from '../types/pantrix';

export function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function offsetDateISO(daysFromToday: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysFromToday);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function getDaysUntilExpiry(expiryDate: string): number {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const exp = new Date(expiryDate + 'T00:00:00');
  const diffMs = exp.getTime() - today.getTime();
  return Math.ceil(diffMs / (1000 * 60 * 60 * 24));
}

export function formatQty(qty: number, unit: Unit): string {
  const rounded = Math.round(qty * 100) / 100;
  return `${rounded.toLocaleString(undefined, { maximumFractionDigits: 2 })} ${unit}`;
}

export function formatCurrency(amount: number, symbol = '$'): string {
  return `${symbol}${amount.toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function getBatchStatus(batch: StockBatch): StockStatus {
  if (batch.spoiledQty > 0 && batch.remainingQty <= 0) {
    return 'SPOILED';
  }
  const days = getDaysUntilExpiry(batch.expiryDate);
  if (days < 0 && batch.remainingQty > 0) {
    return 'EXPIRED';
  }
  if (days >= 0 && days <= 3 && batch.remainingQty > 0) {
    return 'EXPIRING_SOON';
  }
  if (batch.spoiledQty > 0) {
    return 'SPOILED';
  }
  return 'IN_STOCK';
}

export function getIngredientStockStatus(
  ingredient: Ingredient,
  batches: StockBatch[]
): StockStatus {
  const activeBatches = batches.filter(
    (b) => b.ingredientId === ingredient.id && b.remainingQty > 0
  );

  // Check quantity thresholds first for critical/low stock
  if (ingredient.currentQty <= 0 || ingredient.currentQty <= ingredient.minStockLevel * 0.4) {
    return 'CRITICAL_STOCK';
  }

  // Check if any active batch is expired
  if (activeBatches.some((b) => getDaysUntilExpiry(b.expiryDate) < 0)) {
    return 'EXPIRED';
  }

  // Check if any active batch is expiring soon (0..3 days)
  if (activeBatches.some((b) => {
    const d = getDaysUntilExpiry(b.expiryDate);
    return d >= 0 && d <= 3;
  })) {
    return 'EXPIRING_SOON';
  }

  if (ingredient.currentQty <= ingredient.minStockLevel) {
    return 'LOW_STOCK';
  }

  return 'IN_STOCK';
}

export interface DishAvailabilityResult {
  status: DishAvailability;
  maxServings: number;
  missingIngredients: {
    ingredientId: string;
    name: string;
    requiredPerServing: number;
    available: number;
    unit: Unit;
  }[];
  estimatedCostPerServing: number;
}

export function computeDishAvailability(
  dish: MenuItem,
  ingredients: Ingredient[]
): DishAvailabilityResult {
  if (dish.recipe.length === 0) {
    return {
      status: 'AVAILABLE',
      maxServings: 999,
      missingIngredients: [],
      estimatedCostPerServing: 0,
    };
  }

  let maxServings = Infinity;
  let cost = 0;
  const missing: DishAvailabilityResult['missingIngredients'] = [];

  for (const item of dish.recipe) {
    const ing = ingredients.find((i) => i.id === item.ingredientId);
    if (!ing) continue;
    cost += item.qtyPerServing * ing.unitCost;
    const possible = item.qtyPerServing > 0 ? Math.floor(ing.currentQty / item.qtyPerServing) : 999;
    if (possible < maxServings) {
      maxServings = possible;
    }
    if (possible < 1) {
      missing.push({
        ingredientId: ing.id,
        name: ing.name,
        requiredPerServing: item.qtyPerServing,
        available: ing.currentQty,
        unit: ing.unit,
      });
    }
  }

  if (maxServings === Infinity) maxServings = 0;

  let status: DishAvailability = 'AVAILABLE';
  if (maxServings === 0) {
    status = 'INSUFFICIENT_STOCK';
  } else if (maxServings < 10) {
    status = 'PARTIALLY_AVAILABLE';
  }

  return {
    status,
    maxServings,
    missingIngredients: missing,
    estimatedCostPerServing: cost,
  };
}

export interface PlanRequirementRow {
  ingredient: Ingredient;
  totalRequired: number;
  availableQty: number;
  shortfallQty: number;
  dishesUsing: { dishName: string; servings: number; qty: number }[];
}

export function computePlanRequirements(
  planItems: DailyPlanItem[],
  menuItems: MenuItem[],
  ingredients: Ingredient[]
): PlanRequirementRow[] {
  const map = new Map<
    string,
    { totalRequired: number; dishesUsing: { dishName: string; servings: number; qty: number }[] }
  >();

  for (const plan of planItems) {
    if (plan.stockDeducted) continue; // already deducted from inventory
    const dish = menuItems.find((m) => m.id === plan.menuItemId);
    if (!dish) continue;
    for (const rec of dish.recipe) {
      const qtyNeeded = rec.qtyPerServing * plan.plannedServings;
      const existing = map.get(rec.ingredientId) ?? { totalRequired: 0, dishesUsing: [] };
      existing.totalRequired += qtyNeeded;
      existing.dishesUsing.push({
        dishName: dish.name,
        servings: plan.plannedServings,
        qty: qtyNeeded,
      });
      map.set(rec.ingredientId, existing);
    }
  }

  const rows: PlanRequirementRow[] = [];
  for (const [ingredientId, data] of map.entries()) {
    const ingredient = ingredients.find((i) => i.id === ingredientId);
    if (!ingredient) continue;
    const shortfallQty = Math.max(0, data.totalRequired - ingredient.currentQty);
    rows.push({
      ingredient,
      totalRequired: Math.round(data.totalRequired * 100) / 100,
      availableQty: ingredient.currentQty,
      shortfallQty: Math.round(shortfallQty * 100) / 100,
      dishesUsing: data.dishesUsing,
    });
  }

  return rows.sort((a, b) => b.shortfallQty - a.shortfallQty);
}

export function generateSystemNotifications(
  ingredients: Ingredient[],
  batches: StockBatch[],
  _purchaseOrders: PurchaseOrder[],
  planItems: DailyPlanItem[],
  menuItems: MenuItem[],
  readAlertIds: string[]
): AppNotification[] {
  const alerts: AppNotification[] = [];
  const nowIso = new Date().toISOString();

  for (const ing of ingredients) {
    if (ing.currentQty <= 0 || ing.currentQty <= ing.minStockLevel * 0.4) {
      const id = `alert-crit-${ing.id}`;
      alerts.push({
        id,
        type: 'CRITICAL_STOCK',
        title: `Critical Stock: ${ing.name}`,
        message: `Only ${formatQty(ing.currentQty, ing.unit)} left (min ${formatQty(ing.minStockLevel, ing.unit)}). Immediate reorder needed.`,
        timestamp: nowIso,
        read: readAlertIds.includes(id),
        targetPage: 'purchase-orders',
      });
    } else if (ing.currentQty <= ing.minStockLevel) {
      const id = `alert-low-${ing.id}`;
      alerts.push({
        id,
        type: 'LOW_STOCK',
        title: `Low Stock: ${ing.name}`,
        message: `${formatQty(ing.currentQty, ing.unit)} remaining (below min ${formatQty(ing.minStockLevel, ing.unit)}).`,
        timestamp: nowIso,
        read: readAlertIds.includes(id),
        targetPage: 'ingredients',
      });
    }
  }

  for (const batch of batches) {
    if (batch.remainingQty <= 0) continue;
    const ing = ingredients.find((i) => i.id === batch.ingredientId);
    if (!ing) continue;
    const days = getDaysUntilExpiry(batch.expiryDate);
    if (days < 0) {
      const id = `alert-exp-${batch.id}`;
      alerts.push({
        id,
        type: 'EXPIRED',
        title: `Expired Batch: ${ing.name}`,
        message: `Batch ${batch.batchCode} (${formatQty(batch.remainingQty, ing.unit)}) expired ${Math.abs(days)} day(s) ago.`,
        timestamp: nowIso,
        read: readAlertIds.includes(id),
        targetPage: 'expiry-wastage',
      });
    } else if (days <= 3) {
      const id = `alert-expsoon-${batch.id}`;
      alerts.push({
        id,
        type: 'EXPIRING_SOON',
        title: `Expiring Soon: ${ing.name}`,
        message: `Batch ${batch.batchCode} (${formatQty(batch.remainingQty, ing.unit)}) expires in ${days === 0 ? 'today' : `${days} day(s)`}.`,
        timestamp: nowIso,
        read: readAlertIds.includes(id),
        targetPage: 'expiry-wastage',
      });
    }
  }

  const todayPlan = planItems.filter((p) => p.date === getTodayISO());
  const planReqs = computePlanRequirements(todayPlan, menuItems, ingredients);
  const shortages = planReqs.filter((r) => r.shortfallQty > 0);
  if (shortages.length > 0) {
    const id = `alert-plan-shortage-${getTodayISO()}-${shortages.length}`;
    alerts.push({
      id,
      type: 'PLAN_SHORTAGE',
      title: `Kitchen Plan Shortage (${shortages.length} items)`,
      message: `Short on ${shortages
        .slice(0, 2)
        .map((s) => `${s.ingredient.name} (-${formatQty(s.shortfallQty, s.ingredient.unit)})`)
        .join(', ')}${shortages.length > 2 ? ` +${shortages.length - 2} more` : ''}.`,
      timestamp: nowIso,
      read: readAlertIds.includes(id),
      targetPage: 'kitchen-plan',
    });
  }

  return alerts;
}
