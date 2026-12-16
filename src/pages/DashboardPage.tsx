import React, { useMemo } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  Clock,
  DollarSign,
  Flame,
  Package,
  ShoppingCart,
  TrendingDown,
  Utensils,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { usePantrix } from '../context/PantrixContext';
import { StatCard } from '../components/ui/StatCard';
import {
  PrepStatusBadge,
  StockStatusBadge,
  TransactionBadge,
} from '../components/ui/StatusBadge';
import {
  computeDishAvailability,
  computePlanRequirements,
  formatCurrency,
  formatQty,
  getBatchStatus,
  getIngredientStockStatus,
  getTodayISO,
} from '../utils/inventory';

const CONSUMPTION_TREND = [
  { day: 'Mon', usedKg: 28, restockedKg: 42 },
  { day: 'Tue', usedKg: 34, restockedKg: 15 },
  { day: 'Wed', usedKg: 31, restockedKg: 25 },
  { day: 'Thu', usedKg: 39, restockedKg: 48 },
  { day: 'Fri', usedKg: 52, restockedKg: 20 },
  { day: 'Sat', usedKg: 61, restockedKg: 35 },
  { day: 'Sun', usedKg: 47, restockedKg: 18 },
];

const WEEKLY_ACTIVITY = [
  { day: 'Mon', dishes: 112, wastage: 1.2 },
  { day: 'Tue', dishes: 128, wastage: 0.8 },
  { day: 'Wed', dishes: 121, wastage: 1.5 },
  { day: 'Thu', dishes: 145, wastage: 0.6 },
  { day: 'Fri', dishes: 184, wastage: 1.9 },
  { day: 'Sat', dishes: 210, wastage: 2.1 },
  { day: 'Sun', dishes: 162, wastage: 0.9 },
];

export const DashboardPage: React.FC = () => {
  const { state, isDark, setActivePage, updatePlanStatus, recordStockMovement } = usePantrix();
  const { currentRole, ingredients, batches, transactions, dailyPlan, menuItems, restaurant } =
    state;
  const chartGridColor = isDark ? '#363D46' : '#F3E7D7';
  const chartTickColor = isDark ? '#A5ADB8' : '#7A726A';
  const chartTooltipStyle = {
    borderRadius: '16px',
    backgroundColor: isDark ? '#272D35' : '#FFFFFF',
    border: `1px solid ${isDark ? '#363D46' : '#F0E3D0'}`,
    color: isDark ? '#F5F5F5' : '#292929',
    boxShadow: '0 8px 24px rgba(0,0,0,0.18)',
  };
  const today = getTodayISO();

  const metrics = useMemo(() => {
    const totalIngredients = ingredients.length;
    const stockValue = ingredients.reduce((sum, i) => sum + i.currentQty * i.unitCost, 0);
    const lowOrCrit = ingredients.filter((i) => {
      const st = getIngredientStockStatus(i, batches);
      return st === 'LOW_STOCK' || st === 'CRITICAL_STOCK';
    });
    const expiringSoonBatches = batches.filter(
      (b) => b.remainingQty > 0 && getBatchStatus(b) === 'EXPIRING_SOON'
    );
    const expiredOrSpoiledBatches = batches.filter((b) => {
      const st = getBatchStatus(b);
      return st === 'EXPIRED' || (st === 'SPOILED' && b.spoiledQty > 0);
    });
    const todayPlans = dailyPlan.filter((p) => p.date === today);
    const plannedServings = todayPlans.reduce((sum, p) => sum + p.plannedServings, 0);
    const planReqs = computePlanRequirements(todayPlans, menuItems, ingredients);
    const shortages = planReqs.filter((r) => r.shortfallQty > 0);

    return {
      totalIngredients,
      stockValue,
      lowOrCrit,
      expiringSoonBatches,
      expiredOrSpoiledBatches,
      todayPlans,
      plannedServings,
      shortages,
    };
  }, [ingredients, batches, dailyPlan, menuItems, today]);

  const roleHeadline =
    currentRole === 'ADMIN'
      ? 'Executive Kitchen & Operations Overview'
      : currentRole === 'MANAGER'
        ? 'Daily Inventory & Kitchen Operations'
        : 'Today’s Kitchen Prep & Stock Station';

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="flex flex-col justify-between gap-4 rounded-3xl border border-[#F3E2CA] bg-gradient-to-r from-[#FFF3E0] via-[#FFF9F1] to-[#FFE7A3]/45 p-6 sm:flex-row sm:items-center">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-xs font-bold text-[#FF8A3D] shadow-xs">
            <Flame className="h-3.5 w-3.5" />
            {currentRole.replace('_', ' ')} VIEW
          </span>
          <h1 className="mt-2 font-[Outfit] text-2xl font-extrabold tracking-tight text-[#292929] sm:text-3xl">
            {roleHeadline}
          </h1>
          <p className="mt-1 text-sm text-[#6B6560]">
            {restaurant.name} • {metrics.shortages.length > 0 ? (
              <span className="font-semibold text-[#E05252]">
                {metrics.shortages.length} ingredient shortage(s) detected for today’s plan
              </span>
            ) : (
              <span className="font-semibold text-[#38A169]">
                All planned dishes are stocked and ready for prep
              </span>
            )}
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          {currentRole !== 'KITCHEN_STAFF' && (
            <button
              type="button"
              onClick={() => setActivePage('purchase-orders')}
              className="inline-flex items-center gap-2 rounded-2xl bg-[#FF8A3D] px-4 py-2.5 text-sm font-semibold text-white shadow-[0_6px_16px_rgba(255,138,61,0.3)] transition hover:bg-[#EE782B]"
            >
              <ShoppingCart className="h-4 w-4" />
              New Purchase Order
            </button>
          )}
          <button
            type="button"
            onClick={() => setActivePage('kitchen-plan')}
            className="inline-flex items-center gap-2 rounded-2xl border border-[#E6D5BE] bg-white px-4 py-2.5 text-sm font-semibold text-[#292929] transition hover:bg-[#FFFDF9]"
          >
            <CalendarClock className="h-4 w-4 text-[#FF8A3D]" />
            Open Kitchen Plan
          </button>
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard
          title="Total Ingredients"
          value={metrics.totalIngredients}
          subtitle="Active pantry & chiller SKUs"
          icon={Package}
          tone="orange"
          onClick={() => setActivePage('ingredients')}
        />
        {currentRole !== 'KITCHEN_STAFF' ? (
          <StatCard
            title="Available Stock Value"
            value={formatCurrency(metrics.stockValue, restaurant.currencySymbol)}
            subtitle="Estimated on-hand cost"
            icon={DollarSign}
            tone="green"
            onClick={() => setActivePage('inventory')}
          />
        ) : (
          <StatCard
            title="Dishes Ready"
            value={`${menuItems.filter((m) => computeDishAvailability(m, ingredients).status === 'AVAILABLE').length}/${menuItems.length}`}
            subtitle="Fully stocked recipes"
            icon={Utensils}
            tone="green"
            onClick={() => setActivePage('menu-recipes')}
          />
        )}
        <StatCard
          title="Low-Stock Alerts"
          value={metrics.lowOrCrit.length}
          subtitle="At or below min threshold"
          icon={TrendingDown}
          tone={metrics.lowOrCrit.length > 0 ? 'amber' : 'green'}
          onClick={() => setActivePage('ingredients')}
        />
        <StatCard
          title="Expiring Soon"
          value={metrics.expiringSoonBatches.length}
          subtitle="Batches within 3 days"
          icon={Clock}
          tone="orange"
          onClick={() => setActivePage('expiry-wastage')}
        />
        <StatCard
          title="Expired / Spoiled"
          value={metrics.expiredOrSpoiledBatches.length}
          subtitle={`${metrics.plannedServings} servings planned today`}
          icon={AlertTriangle}
          tone={metrics.expiredOrSpoiledBatches.length > 0 ? 'red' : 'green'}
          onClick={() => setActivePage('expiry-wastage')}
        />
      </div>

      {/* Kitchen Staff Quick Action Board */}
      {currentRole === 'KITCHEN_STAFF' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="rounded-3xl border border-[#F0E3D0] bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <h2 className="font-[Outfit] text-lg font-bold">Today’s Prep Queue</h2>
              <button
                type="button"
                onClick={() => setActivePage('kitchen-plan')}
                className="text-xs font-semibold text-[#FF8A3D] hover:underline"
              >
                Full Plan →
              </button>
            </div>
            <div className="mt-4 space-y-3">
              {metrics.todayPlans.map((plan) => {
                const dish = menuItems.find((m) => m.id === plan.menuItemId);
                if (!dish) return null;
                return (
                  <div
                    key={plan.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#F3E7D7] bg-[#FFFDF9] p-3.5"
                  >
                    <div className="flex items-center gap-3">
                      <span className="text-2xl">{dish.emoji}</span>
                      <div>
                        <p className="font-semibold text-[#292929]">
                          {dish.name}{' '}
                          <span className="text-xs font-bold text-[#FF8A3D]">
                            × {plan.plannedServings} plates
                          </span>
                        </p>
                        <p className="text-xs text-[#7A726A]">Assigned: {plan.assignedTo || 'Kitchen Team'}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <PrepStatusBadge status={plan.status} />
                      {plan.status === 'PLANNED' && (
                        <button
                          type="button"
                          onClick={() => updatePlanStatus(plan.id, 'IN_PREP')}
                          className="rounded-xl bg-[#FF8A3D] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#EE782B]"
                        >
                          Start Prep
                        </button>
                      )}
                      {plan.status === 'IN_PREP' && (
                        <button
                          type="button"
                          onClick={() => updatePlanStatus(plan.id, 'COMPLETED', true)}
                          className="inline-flex items-center gap-1 rounded-xl bg-[#38A169] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#2F8B59]"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Complete & Deduct
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="rounded-3xl border border-[#F0E3D0] bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <h2 className="font-[Outfit] text-lg font-bold">Quick Ingredient Consumption</h2>
              <button
                type="button"
                onClick={() => setActivePage('expiry-wastage')}
                className="text-xs font-semibold text-[#E05252] hover:underline"
              >
                Report Spoiled →
              </button>
            </div>
            <p className="mt-1 text-xs text-[#7A726A]">
              Log fast 1-unit usage during active service.
            </p>
            <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {ingredients.slice(0, 6).map((ing) => (
                <div
                  key={ing.id}
                  className="flex items-center justify-between rounded-2xl border border-[#F3E7D7] bg-[#FFFDF9] p-3"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[#292929]">
                      {ing.emoji} {ing.name}
                    </p>
                    <p className="text-xs text-[#7A726A]">{formatQty(ing.currentQty, ing.unit)}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      recordStockMovement({
                        ingredientId: ing.id,
                        type: 'STOCK_OUT',
                        qty: ing.unit === 'gm' ? 100 : 1,
                        reason: 'Quick Service Consumption',
                      })
                    }
                    className="shrink-0 rounded-xl border border-[#FAD29B] bg-[#FFF3E0] px-2.5 py-1 text-xs font-bold text-[#C8641E] transition hover:bg-[#FF8A3D] hover:text-white"
                  >
                    -{ing.unit === 'gm' ? '100gm' : `1${ing.unit}`}
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Charts Row */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-3xl border border-[#F0E3D0] bg-white p-5 shadow-xs">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="font-[Outfit] text-lg font-bold">Inventory Consumption Trend</h2>
              <p className="text-xs text-[#7A726A]">Daily stock used vs. restocked (kg equiv.)</p>
            </div>
            <span className="rounded-xl bg-[#FFF3E0] px-2.5 py-1 text-xs font-semibold text-[#C8641E]">
              Last 7 Days
            </span>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={CONSUMPTION_TREND} margin={{ top: 10, right: 10, left: -15, bottom: 0 }}>
                <defs>
                  <linearGradient id="usedGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#FF8A3D" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#FF8A3D" stopOpacity={0.02} />
                  </linearGradient>
                  <linearGradient id="restockGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#38A169" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#38A169" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke={chartGridColor} />
                <XAxis dataKey="day" tick={{ fontSize: 12, fill: chartTickColor }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 12, fill: chartTickColor }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={chartTooltipStyle} />
                <Area
                  type="monotone"
                  dataKey="usedKg"
                  name="Consumed (kg)"
                  stroke="#FF8A3D"
                  strokeWidth={2.5}
                  fill="url(#usedGrad)"
                />
                <Area
                  type="monotone"
                  dataKey="restockedKg"
                  name="Restocked (kg)"
                  stroke="#38A169"
                  strokeWidth={2.5}
                  fill="url(#restockGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-3xl border border-[#F0E3D0] bg-white p-5 shadow-xs">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="font-[Outfit] text-lg font-bold">Weekly Kitchen Activity</h2>
              <p className="text-xs text-[#7A726A]">Dishes prepped vs. wastage events</p>
            </div>
            <span className="rounded-xl bg-[#EAF7F0] px-2.5 py-1 text-xs font-semibold text-[#287D50]">
              This Week
            </span>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={WEEKLY_ACTIVITY} margin={{ top: 10, right: 10, left: -15, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={chartGridColor} vertical={false} />
                <XAxis dataKey="day" tick={{ fontSize: 12, fill: chartTickColor }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 12, fill: chartTickColor }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={chartTooltipStyle} />
                <Bar dataKey="dishes" name="Servings Prepped" fill="#FF8A3D" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Bottom Row: Low Stock Watchlist + Recent Stock Transactions */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
        <div className="rounded-3xl border border-[#F0E3D0] bg-white p-5 shadow-xs lg:col-span-2">
          <div className="flex items-center justify-between">
            <h2 className="font-[Outfit] text-lg font-bold">Attention Needed</h2>
            <button
              type="button"
              onClick={() => setActivePage('ingredients')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#FF8A3D] hover:underline"
            >
              View All <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="mt-4 space-y-2.5">
            {ingredients
              .filter((i) => getIngredientStockStatus(i, batches) !== 'IN_STOCK')
              .slice(0, 5)
              .map((ing) => {
                const st = getIngredientStockStatus(ing, batches);
                return (
                  <div
                    key={ing.id}
                    className="flex items-center justify-between rounded-2xl border border-[#F5ECE0] bg-[#FFFDF9] px-3.5 py-2.5"
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="text-xl">{ing.emoji}</span>
                      <div>
                        <p className="text-sm font-semibold text-[#292929]">{ing.name}</p>
                        <p className="text-xs text-[#7A726A]">
                          {formatQty(ing.currentQty, ing.unit)} / min {formatQty(ing.minStockLevel, ing.unit)}
                        </p>
                      </div>
                    </div>
                    <StockStatusBadge status={st} />
                  </div>
                );
              })}
          </div>
        </div>

        <div className="rounded-3xl border border-[#F0E3D0] bg-white p-5 shadow-xs lg:col-span-3">
          <div className="flex items-center justify-between">
            <h2 className="font-[Outfit] text-lg font-bold">Recent Stock Transactions</h2>
            <button
              type="button"
              onClick={() => setActivePage('inventory')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#FF8A3D] hover:underline"
            >
              Stock Ledger <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="mt-4 space-y-2.5">
            {transactions.slice(0, 5).map((tx) => {
              const ing = ingredients.find((i) => i.id === tx.ingredientId);
              return (
                <div
                  key={tx.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#F5ECE0] bg-[#FFFDF9] px-4 py-2.5"
                >
                  <div className="flex items-center gap-3">
                    <span className="text-lg">{ing?.emoji ?? '📦'}</span>
                    <div>
                      <p className="text-sm font-semibold text-[#292929]">
                        {ing?.name ?? 'Ingredient'}{' '}
                        <span className="font-bold text-[#292929]">
                          ({tx.type === 'STOCK_IN' ? '+' : '-'}
                          {ing ? formatQty(tx.qty, ing.unit) : tx.qty})
                        </span>
                      </p>
                      <p className="text-xs text-[#7A726A]">
                        {tx.reason} • by {tx.performedBy}
                      </p>
                    </div>
                  </div>
                  <TransactionBadge type={tx.type} />
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
