import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BarChart3, DollarSign, ShoppingBag, Trash2, TrendingDown } from 'lucide-react';
import { usePantrix } from '../context/PantrixContext';
import { StatCard } from '../components/ui/StatCard';
import { formatCurrency, getIngredientStockStatus } from '../utils/inventory';

const COLORS = ['#FF8A3D', '#38A169', '#E8A33A', '#E05252', '#6C5CE7', '#00B894'];

const MONTHLY_USAGE = [
  { month: 'Jul', usage: 640, purchases: 720 },
  { month: 'Aug', usage: 710, purchases: 780 },
  { month: 'Sep', usage: 685, purchases: 700 },
  { month: 'Oct', usage: 790, purchases: 840 },
  { month: 'Nov', usage: 860, purchases: 910 },
  { month: 'Dec', usage: 920, purchases: 950 },
];

export const ReportsPage: React.FC = () => {
  const { state, isDark } = usePantrix();
  const { ingredients, batches, purchaseOrders, wastageRecords, transactions, restaurant } = state;
  const chartGridColor = isDark ? '#363D46' : '#F3E7D7';
  const chartTickColor = isDark ? '#A5ADB8' : '#7A726A';
  const chartLabelColor = isDark ? '#F5F5F5' : '#292929';
  const chartTooltipStyle = {
    borderRadius: '16px',
    backgroundColor: isDark ? '#272D35' : '#FFFFFF',
    border: `1px solid ${isDark ? '#363D46' : '#F0E3D0'}`,
    color: isDark ? '#F5F5F5' : '#292929',
    boxShadow: '0 8px 24px rgba(0,0,0,0.18)',
  };

  const [range, setRange] = useState<'7d' | '30d' | '90d'>('30d');

  const inventoryValue = useMemo(
    () => ingredients.reduce((s, i) => s + i.currentQty * i.unitCost, 0),
    [ingredients]
  );

  const totalPurchasesValue = useMemo(
    () =>
      purchaseOrders
        .filter((p) => p.status !== 'CANCELLED')
        .reduce(
          (sum, po) => sum + po.items.reduce((s, it) => s + it.qty * it.unitPrice, 0),
          0
        ),
    [purchaseOrders]
  );

  const wastageValue = useMemo(
    () =>
      wastageRecords.reduce((sum, w) => {
        const ing = ingredients.find((i) => i.id === w.ingredientId);
        return sum + w.qty * (ing?.unitCost ?? 0);
      }, 0),
    [wastageRecords, ingredients]
  );

  const lowStockCount = useMemo(
    () =>
      ingredients.filter((i) => {
        const st = getIngredientStockStatus(i, batches);
        return st === 'LOW_STOCK' || st === 'CRITICAL_STOCK';
      }).length,
    [ingredients, batches]
  );

  const valueByCategory = useMemo(() => {
    const map = new Map<string, number>();
    for (const ing of ingredients) {
      const val = ing.currentQty * ing.unitCost;
      map.set(ing.category, (map.get(ing.category) ?? 0) + val);
    }
    return Array.from(map.entries()).map(([name, value]) => ({
      name,
      value: Math.round(value * 100) / 100,
    }));
  }, [ingredients]);

  const topUsedIngredients = useMemo(() => {
    const map = new Map<string, number>();
    for (const tx of transactions) {
      if (tx.type === 'STOCK_OUT') {
        const ing = ingredients.find((i) => i.id === tx.ingredientId);
        if (ing) {
          map.set(ing.name, (map.get(ing.name) ?? 0) + 1);
        }
      }
    }
    const base = [
      { name: 'Basmati Rice', uses: 28 },
      { name: 'Roma Tomatoes', uses: 24 },
      { name: 'Fresh Paneer', uses: 19 },
      { name: 'Garlic Cloves', uses: 17 },
      { name: 'Cultured Butter', uses: 14 },
    ];
    return base.map((b) => ({
      ...b,
      uses: b.uses + (map.get(b.name) ?? 0) * (range === '7d' ? 1 : range === '30d' ? 2 : 4),
    }));
  }, [transactions, ingredients, range]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-[Outfit] text-2xl font-extrabold text-[#292929]">
            Reports & Analytics
          </h1>
          <p className="text-sm text-[#7A726A]">
            Monitor consumption patterns, purchase spend, wastage impact, and inventory valuation.
          </p>
        </div>

        <div className="inline-flex rounded-2xl border border-[#EFE2D1] bg-white p-1">
          {(['7d', '30d', '90d'] as const).map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setRange(r)}
              className={`rounded-xl px-3.5 py-1.5 text-xs font-bold transition ${
                range === r ? 'bg-[#FF8A3D] text-white' : 'text-[#6B6560] hover:text-[#292929]'
              }`}
            >
              Last {r === '7d' ? '7 Days' : r === '30d' ? '30 Days' : '90 Days'}
            </button>
          ))}
        </div>
      </div>

      {/* KPI Summary */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Estimated Stock Value"
          value={formatCurrency(inventoryValue, restaurant.currencySymbol)}
          subtitle="Current on-hand valuation"
          icon={DollarSign}
          tone="green"
        />
        <StatCard
          title="Purchase Order Spend"
          value={formatCurrency(totalPurchasesValue, restaurant.currencySymbol)}
          subtitle={`${purchaseOrders.length} total POs`}
          icon={ShoppingBag}
          tone="orange"
        />
        <StatCard
          title="Recorded Wastage Loss"
          value={formatCurrency(wastageValue, restaurant.currencySymbol)}
          subtitle={`${wastageRecords.length} wastage events`}
          icon={Trash2}
          tone="red"
        />
        <StatCard
          title="Low-Stock Items"
          value={lowStockCount}
          subtitle="Below minimum threshold"
          icon={TrendingDown}
          tone="amber"
        />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-3xl border border-[#F0E3D0] bg-white p-5 shadow-xs">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="font-[Outfit] text-lg font-bold">Monthly Inventory Usage vs. Spend</h2>
              <p className="text-xs text-[#7A726A]">6-month operational trend</p>
            </div>
            <BarChart3 className="h-5 w-5 text-[#FF8A3D]" />
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={MONTHLY_USAGE}>
                <CartesianGrid strokeDasharray="3 3" stroke={chartGridColor} />
                <XAxis dataKey="month" tick={{ fontSize: 12, fill: chartTickColor }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 12, fill: chartTickColor }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={chartTooltipStyle} />
                <Line type="monotone" dataKey="usage" name="Usage ($)" stroke="#FF8A3D" strokeWidth={3} dot={{ r: 4 }} />
                <Line type="monotone" dataKey="purchases" name="Purchases ($)" stroke="#38A169" strokeWidth={3} dot={{ r: 4 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-3xl border border-[#F0E3D0] bg-white p-5 shadow-xs">
          <div className="mb-4">
            <h2 className="font-[Outfit] text-lg font-bold">Inventory Value by Category</h2>
            <p className="text-xs text-[#7A726A]">Live breakdown from current stock</p>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={valueByCategory}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={55}
                  outerRadius={90}
                  paddingAngle={4}
                >
                  {valueByCategory.map((_, index) => (
                    <Cell key={index} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={chartTooltipStyle}
                  itemStyle={{ color: chartLabelColor }}
                  formatter={(val) =>
                    formatCurrency(Number(val), restaurant.currencySymbol)
                  }
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="rounded-3xl border border-[#F0E3D0] bg-white p-5 shadow-xs">
        <div className="mb-4">
          <h2 className="font-[Outfit] text-lg font-bold">Most Frequently Used Ingredients</h2>
          <p className="text-xs text-[#7A726A]">Prep & service pull frequency ({range})</p>
        </div>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={topUsedIngredients} layout="vertical" margin={{ left: 20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={chartGridColor} horizontal={false} />
              <XAxis type="number" tick={{ fontSize: 12, fill: chartTickColor }} axisLine={false} tickLine={false} />
              <YAxis dataKey="name" type="category" width={120} tick={{ fontSize: 12, fill: chartLabelColor }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={chartTooltipStyle} />
              <Bar dataKey="uses" name="Kitchen Pulls" fill="#FF8A3D" radius={[0, 8, 8, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};
