import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { createInitialMockState } from '../data/mockData';
import type {
  AppNotification,
  AppUser,
  DailyPlanItem,
  Ingredient,
  MenuCategory,
  MenuItem,
  POStatus,
  PageId,
  PantrixState,
  PrepStatus,
  PurchaseOrder,
  RestaurantDetails,
  Role,
  StockBatch,
  StockTransaction,
  Supplier,
  ToastMessage,
  TransactionType,
  WastageReason,
  WastageRecord,
} from '../types/pantrix';
import {
  generateSystemNotifications,
  getTodayISO,
  offsetDateISO,
} from '../utils/inventory';

const STORAGE_KEY = 'pantrix_state_v1';

interface PantrixContextValue {
  state: PantrixState;
  activePage: PageId;
  setActivePage: (page: PageId) => void;
  globalSearch: string;
  setGlobalSearch: (q: string) => void;
  toasts: ToastMessage[];
  dismissToast: (id: string) => void;
  showToast: (message: string, variant?: ToastMessage['variant']) => void;
  notifications: AppNotification[];
  unreadCount: number;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;

  // Theme
  theme: 'light' | 'dark';
  isDark: boolean;
  toggleTheme: () => void;

  // Role & Settings
  switchRole: (role: Role) => void;
  resetDemoData: () => void;
  updateRestaurantDetails: (details: RestaurantDetails) => void;

  // Users (Admin)
  addUser: (user: Omit<AppUser, 'id'>) => void;
  updateUser: (user: AppUser) => void;
  toggleUserStatus: (id: string) => void;

  // Ingredients
  addIngredient: (ing: Omit<Ingredient, 'id' | 'updatedAt'>) => void;
  updateIngredient: (ing: Ingredient) => void;
  deleteIngredient: (id: string) => void;

  // Stock & Batches
  recordStockMovement: (params: {
    ingredientId: string;
    type: TransactionType;
    qty: number;
    reason: string;
    batchId?: string;
    expiryDate?: string;
    supplierId?: string;
    notes?: string;
  }) => void;

  // Suppliers
  addSupplier: (supplier: Omit<Supplier, 'id'>) => void;
  updateSupplier: (supplier: Supplier) => void;

  // Purchase Orders
  createPurchaseOrder: (po: Omit<PurchaseOrder, 'id' | 'poNumber' | 'createdAt' | 'status'>) => void;
  updatePOStatus: (id: string, status: POStatus) => void;

  // Menu & Recipes
  addMenuCategory: (cat: Omit<MenuCategory, 'id'>) => void;
  addMenuItem: (item: Omit<MenuItem, 'id'>) => void;
  updateMenuItem: (item: MenuItem) => void;
  deleteMenuItem: (id: string) => void;

  // Daily Kitchen Plan
  addPlanItem: (item: Omit<DailyPlanItem, 'id'>) => void;
  updatePlanItem: (item: DailyPlanItem) => void;
  removePlanItem: (id: string) => void;
  updatePlanStatus: (id: string, status: PrepStatus, deductStock?: boolean) => void;

  // Expiry & Wastage
  reportWastage: (params: {
    ingredientId: string;
    batchId?: string;
    qty: number;
    reason: WastageReason;
    notes?: string;
  }) => void;
}

const PantrixContext = createContext<PantrixContextValue | null>(null);

const ROLE_ALLOWED_PAGES: Record<Role, PageId[]> = {
  ADMIN: [
    'dashboard',
    'ingredients',
    'inventory',
    'suppliers',
    'purchase-orders',
    'menu-recipes',
    'kitchen-plan',
    'expiry-wastage',
    'reports',
    'admin-settings',
  ],
  MANAGER: [
    'dashboard',
    'ingredients',
    'inventory',
    'suppliers',
    'purchase-orders',
    'menu-recipes',
    'kitchen-plan',
    'expiry-wastage',
    'reports',
  ],
  KITCHEN_STAFF: [
    'dashboard',
    'ingredients',
    'inventory',
    'menu-recipes',
    'kitchen-plan',
    'expiry-wastage',
  ],
};

export function getAllowedPagesForRole(role: Role): PageId[] {
  return ROLE_ALLOWED_PAGES[role];
}

function loadInitialState(): PantrixState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as PantrixState;
      if (parsed && Array.isArray(parsed.ingredients) && parsed.restaurant) {
        return parsed;
      }
    }
  } catch {
    // ignore storage parse error
  }
  return createInitialMockState();
}

export const PantrixProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<PantrixState>(loadInitialState);
  const [activePage, setActivePageState] = useState<PageId>('dashboard');
  const [globalSearch, setGlobalSearch] = useState('');
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    try {
      const stored = localStorage.getItem('color-scheme');
      if (stored === 'dark' || stored === 'light') return stored;
    } catch {
      // ignore
    }
    return 'light';
  });

  const isDark = theme === 'dark';

  useEffect(() => {
    const meta = document.querySelector('meta[name="color-scheme"]');
    if (meta) {
      meta.setAttribute('content', theme);
    }
    document.documentElement.classList.toggle('dark', theme === 'dark');
    try {
      localStorage.setItem('color-scheme', theme);
    } catch {
      // ignore
    }
  }, [theme]);

  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === 'color-scheme' && (e.newValue === 'light' || e.newValue === 'dark')) {
        setTheme(e.newValue);
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore quota errors
    }
  }, [state]);

  const showToast = (message: string, variant: ToastMessage['variant'] = 'success') => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { id, message, variant }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3800);
  };

  const dismissToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const setActivePage = (page: PageId) => {
    const allowed = ROLE_ALLOWED_PAGES[state.currentRole];
    if (!allowed.includes(page)) {
      setActivePageState('dashboard');
      return;
    }
    setActivePageState(page);
  };

  const activeUserName = useMemo(() => {
    const found = state.users.find((u) => u.role === state.currentRole && u.status === 'ACTIVE');
    return found?.name ?? 'Pantrix User';
  }, [state.users, state.currentRole]);

  const notifications = useMemo(() => {
    const systemAlerts = generateSystemNotifications(
      state.ingredients,
      state.batches,
      state.purchaseOrders,
      state.dailyPlan,
      state.menuItems,
      state.readAlertIds
    );
    return [...state.eventNotifications, ...systemAlerts];
  }, [
    state.ingredients,
    state.batches,
    state.purchaseOrders,
    state.dailyPlan,
    state.menuItems,
    state.readAlertIds,
    state.eventNotifications,
  ]);

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  const markNotificationRead = (id: string) => {
    setState((prev) => ({
      ...prev,
      readAlertIds: prev.readAlertIds.includes(id)
        ? prev.readAlertIds
        : [...prev.readAlertIds, id],
      eventNotifications: prev.eventNotifications.map((n) =>
        n.id === id ? { ...n, read: true } : n
      ),
    }));
  };

  const markAllNotificationsRead = () => {
    const allIds = notifications.map((n) => n.id);
    setState((prev) => ({
      ...prev,
      readAlertIds: Array.from(new Set([...prev.readAlertIds, ...allIds])),
      eventNotifications: prev.eventNotifications.map((n) => ({ ...n, read: true })),
    }));
  };

  const switchRole = (role: Role) => {
    setState((prev) => ({ ...prev, currentRole: role }));
    if (!ROLE_ALLOWED_PAGES[role].includes(activePage)) {
      setActivePageState('dashboard');
    }
    const label = role === 'ADMIN' ? 'Admin' : role === 'MANAGER' ? 'Manager' : 'Kitchen Staff';
    showToast(`Switched demo view to ${label}`, 'info');
  };

  const resetDemoData = () => {
    const fresh = createInitialMockState();
    setState(fresh);
    setActivePageState('dashboard');
    showToast('Demo data restored to initial state', 'info');
  };

  const updateRestaurantDetails = (details: RestaurantDetails) => {
    setState((prev) => ({ ...prev, restaurant: details }));
    showToast('Restaurant details updated');
  };

  const addUser = (user: Omit<AppUser, 'id'>) => {
    const newUser: AppUser = { ...user, id: `usr-${Date.now()}` };
    setState((prev) => ({ ...prev, users: [newUser, ...prev.users] }));
    showToast(`Added user ${user.name}`);
  };

  const updateUser = (user: AppUser) => {
    setState((prev) => ({
      ...prev,
      users: prev.users.map((u) => (u.id === user.id ? user : u)),
    }));
    showToast(`Updated ${user.name}`);
  };

  const toggleUserStatus = (id: string) => {
    setState((prev) => ({
      ...prev,
      users: prev.users.map((u) =>
        u.id === id ? { ...u, status: u.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE' } : u
      ),
    }));
    showToast('User status updated', 'info');
  };

  const addIngredient = (ing: Omit<Ingredient, 'id' | 'updatedAt'>) => {
    const id = `ing-${Date.now()}`;
    const today = getTodayISO();
    const newIng: Ingredient = { ...ing, id, updatedAt: today };
    const newBatch: StockBatch | null =
      ing.currentQty > 0
        ? {
            id: `bat-${Date.now()}`,
            ingredientId: id,
            supplierId: ing.preferredSupplierId,
            batchCode: `INI-${String(Date.now()).slice(-4)}`,
            initialQty: ing.currentQty,
            remainingQty: ing.currentQty,
            purchaseDate: today,
            expiryDate: offsetDateISO(14),
            spoiledQty: 0,
          }
        : null;

    setState((prev) => ({
      ...prev,
      ingredients: [newIng, ...prev.ingredients],
      batches: newBatch ? [newBatch, ...prev.batches] : prev.batches,
    }));
    showToast(`Added ${ing.name} to ingredients`);
  };

  const updateIngredient = (ing: Ingredient) => {
    setState((prev) => ({
      ...prev,
      ingredients: prev.ingredients.map((i) =>
        i.id === ing.id ? { ...ing, updatedAt: getTodayISO() } : i
      ),
    }));
    showToast(`Updated ${ing.name}`);
  };

  const deleteIngredient = (id: string) => {
    const target = state.ingredients.find((i) => i.id === id);
    setState((prev) => ({
      ...prev,
      ingredients: prev.ingredients.filter((i) => i.id !== id),
      batches: prev.batches.filter((b) => b.ingredientId !== id),
    }));
    showToast(`Removed ${target?.name ?? 'ingredient'}`, 'warning');
  };

  const recordStockMovement: PantrixContextValue['recordStockMovement'] = ({
    ingredientId,
    type,
    qty,
    reason,
    batchId,
    expiryDate,
    supplierId,
    notes,
  }) => {
    if (qty <= 0 && type !== 'ADJUSTMENT') return;
    const today = getTodayISO();
    const nowIso = new Date().toISOString();

    setState((prev) => {
      const ing = prev.ingredients.find((i) => i.id === ingredientId);
      if (!ing) return prev;

      let nextQty = ing.currentQty;
      let nextBatches = [...prev.batches];
      let usedBatchId = batchId;

      if (type === 'STOCK_IN') {
        nextQty = Math.round((ing.currentQty + qty) * 100) / 100;
        const newBatId = `bat-${Date.now()}`;
        usedBatchId = newBatId;
        nextBatches = [
          {
            id: newBatId,
            ingredientId,
            supplierId: supplierId || ing.preferredSupplierId,
            batchCode: `STK-${String(Date.now()).slice(-4)}`,
            initialQty: qty,
            remainingQty: qty,
            purchaseDate: today,
            expiryDate: expiryDate || offsetDateISO(14),
            spoiledQty: 0,
          },
          ...nextBatches,
        ];
      } else if (type === 'STOCK_OUT' || type === 'WASTAGE') {
        nextQty = Math.max(0, Math.round((ing.currentQty - qty) * 100) / 100);
        let remainingToDeduct = qty;
        nextBatches = nextBatches.map((b) => {
          if (b.ingredientId !== ingredientId || b.remainingQty <= 0 || remainingToDeduct <= 0) {
            return b;
          }
          if (batchId && b.id !== batchId) return b;
          const deduct = Math.min(b.remainingQty, remainingToDeduct);
          remainingToDeduct -= deduct;
          return {
            ...b,
            remainingQty: Math.round((b.remainingQty - deduct) * 100) / 100,
            spoiledQty: type === 'WASTAGE' ? b.spoiledQty + deduct : b.spoiledQty,
          };
        });
      } else if (type === 'ADJUSTMENT') {
        nextQty = Math.max(0, Math.round(qty * 100) / 100);
      }

      const tx: StockTransaction = {
        id: `tx-${Date.now()}`,
        timestamp: nowIso,
        ingredientId,
        batchId: usedBatchId,
        type,
        qty,
        reason,
        performedBy: activeUserName,
        notes,
      };

      return {
        ...prev,
        ingredients: prev.ingredients.map((i) =>
          i.id === ingredientId ? { ...i, currentQty: nextQty, updatedAt: today } : i
        ),
        batches: nextBatches,
        transactions: [tx, ...prev.transactions],
      };
    });

    const verb =
      type === 'STOCK_IN'
        ? 'Added stock'
        : type === 'STOCK_OUT'
          ? 'Recorded consumption'
          : type === 'WASTAGE'
            ? 'Recorded wastage'
            : 'Adjusted stock';
    showToast(`${verb} successfully`, type === 'WASTAGE' ? 'warning' : 'success');
  };

  const addSupplier = (supplier: Omit<Supplier, 'id'>) => {
    setState((prev) => ({
      ...prev,
      suppliers: [{ ...supplier, id: `sup-${Date.now()}` }, ...prev.suppliers],
    }));
    showToast(`Added supplier ${supplier.name}`);
  };

  const updateSupplier = (supplier: Supplier) => {
    setState((prev) => ({
      ...prev,
      suppliers: prev.suppliers.map((s) => (s.id === supplier.id ? supplier : s)),
    }));
    showToast(`Updated ${supplier.name}`);
  };

  const createPurchaseOrder: PantrixContextValue['createPurchaseOrder'] = (po) => {
    const num = `PO-2026-${104 + state.purchaseOrders.length}`;
    const newPO: PurchaseOrder = {
      ...po,
      id: `po-${Date.now()}`,
      poNumber: num,
      createdAt: getTodayISO(),
      status: 'PENDING',
    };
    setState((prev) => ({
      ...prev,
      purchaseOrders: [newPO, ...prev.purchaseOrders],
    }));
    showToast(`Created Purchase Order ${num}`);
  };

  const updatePOStatus = (id: string, status: POStatus) => {
    const today = getTodayISO();
    const nowIso = new Date().toISOString();

    setState((prev) => {
      const target = prev.purchaseOrders.find((p) => p.id === id);
      if (!target || target.status === status) return prev;

      let nextIngredients = [...prev.ingredients];
      let nextBatches = [...prev.batches];
      let nextTransactions = [...prev.transactions];
      let nextEvents = [...prev.eventNotifications];

      if (status === 'RECEIVED' && target.status !== 'RECEIVED') {
        target.items.forEach((item, idx) => {
          const ing = nextIngredients.find((i) => i.id === item.ingredientId);
          if (!ing) return;

          const newBatchId = `bat-${Date.now()}-${idx}`;
          nextBatches = [
            {
              id: newBatchId,
              ingredientId: ing.id,
              supplierId: target.supplierId,
              purchaseOrderId: target.id,
              batchCode: `${target.poNumber.slice(-3)}-${idx + 1}`,
              initialQty: item.qty,
              remainingQty: item.qty,
              purchaseDate: today,
              expiryDate: offsetDateISO(14),
              spoiledQty: 0,
            },
            ...nextBatches,
          ];

          nextIngredients = nextIngredients.map((i) =>
            i.id === ing.id
              ? {
                  ...i,
                  currentQty: Math.round((i.currentQty + item.qty) * 100) / 100,
                  updatedAt: today,
                }
              : i
          );

          nextTransactions = [
            {
              id: `tx-${Date.now()}-${idx}`,
              timestamp: nowIso,
              ingredientId: ing.id,
              batchId: newBatchId,
              type: 'STOCK_IN',
              qty: item.qty,
              reason: `${target.poNumber} Received`,
              performedBy: activeUserName,
            },
            ...nextTransactions,
          ];
        });

        nextEvents = [
          {
            id: `evt-po-${target.id}`,
            type: 'PO_RECEIVED',
            title: `Purchase Order Received: ${target.poNumber}`,
            message: `${target.items.length} ingredient batch(es) generated and added to stock.`,
            timestamp: nowIso,
            read: false,
            targetPage: 'inventory',
          },
          ...nextEvents,
        ];
      }

      return {
        ...prev,
        purchaseOrders: prev.purchaseOrders.map((p) =>
          p.id === id
            ? { ...p, status, receivedAt: status === 'RECEIVED' ? today : p.receivedAt }
            : p
        ),
        ingredients: nextIngredients,
        batches: nextBatches,
        transactions: nextTransactions,
        eventNotifications: nextEvents,
      };
    });

    showToast(
      status === 'RECEIVED'
        ? 'Order marked Received — stock batches generated!'
        : `Order status updated to ${status}`,
      status === 'CANCELLED' ? 'warning' : 'success'
    );
  };

  const addMenuCategory = (cat: Omit<MenuCategory, 'id'>) => {
    setState((prev) => ({
      ...prev,
      menuCategories: [...prev.menuCategories, { ...cat, id: `cat-${Date.now()}` }],
    }));
    showToast(`Added category ${cat.name}`);
  };

  const addMenuItem = (item: Omit<MenuItem, 'id'>) => {
    setState((prev) => ({
      ...prev,
      menuItems: [{ ...item, id: `dish-${Date.now()}` }, ...prev.menuItems],
    }));
    showToast(`Added dish ${item.name}`);
  };

  const updateMenuItem = (item: MenuItem) => {
    setState((prev) => ({
      ...prev,
      menuItems: prev.menuItems.map((m) => (m.id === item.id ? item : m)),
    }));
    showToast(`Updated ${item.name}`);
  };

  const deleteMenuItem = (id: string) => {
    setState((prev) => ({
      ...prev,
      menuItems: prev.menuItems.filter((m) => m.id !== id),
      dailyPlan: prev.dailyPlan.filter((p) => p.menuItemId !== id),
    }));
    showToast('Dish removed from menu', 'warning');
  };

  const addPlanItem = (item: Omit<DailyPlanItem, 'id'>) => {
    setState((prev) => ({
      ...prev,
      dailyPlan: [...prev.dailyPlan, { ...item, id: `plan-${Date.now()}` }],
    }));
    showToast('Added dish to kitchen plan');
  };

  const updatePlanItem = (item: DailyPlanItem) => {
    setState((prev) => ({
      ...prev,
      dailyPlan: prev.dailyPlan.map((p) => (p.id === item.id ? item : p)),
    }));
    showToast('Updated kitchen plan');
  };

  const removePlanItem = (id: string) => {
    setState((prev) => ({
      ...prev,
      dailyPlan: prev.dailyPlan.filter((p) => p.id !== id),
    }));
    showToast('Removed item from plan', 'info');
  };

  const updatePlanStatus = (id: string, status: PrepStatus, deductStock = false) => {
    const today = getTodayISO();
    const nowIso = new Date().toISOString();

    setState((prev) => {
      const plan = prev.dailyPlan.find((p) => p.id === id);
      if (!plan) return prev;
      const dish = prev.menuItems.find((m) => m.id === plan.menuItemId);

      let nextIngredients = [...prev.ingredients];
      let nextBatches = [...prev.batches];
      let nextTransactions = [...prev.transactions];
      let stockDeducted = plan.stockDeducted;

      if (deductStock && !plan.stockDeducted && dish) {
        stockDeducted = true;
        dish.recipe.forEach((rec, idx) => {
          const totalUse = Math.round(rec.qtyPerServing * plan.plannedServings * 100) / 100;
          const ing = nextIngredients.find((i) => i.id === rec.ingredientId);
          if (!ing) return;

          nextIngredients = nextIngredients.map((i) =>
            i.id === ing.id
              ? {
                  ...i,
                  currentQty: Math.max(0, Math.round((i.currentQty - totalUse) * 100) / 100),
                  updatedAt: today,
                }
              : i
          );

          let rem = totalUse;
          nextBatches = nextBatches.map((b) => {
            if (b.ingredientId !== ing.id || b.remainingQty <= 0 || rem <= 0) return b;
            const d = Math.min(b.remainingQty, rem);
            rem -= d;
            return { ...b, remainingQty: Math.round((b.remainingQty - d) * 100) / 100 };
          });

          nextTransactions = [
            {
              id: `tx-${Date.now()}-${idx}`,
              timestamp: nowIso,
              ingredientId: ing.id,
              type: 'STOCK_OUT',
              qty: totalUse,
              reason: `Kitchen Prep: ${plan.plannedServings}× ${dish.name}`,
              performedBy: activeUserName,
            },
            ...nextTransactions,
          ];
        });
      }

      return {
        ...prev,
        dailyPlan: prev.dailyPlan.map((p) =>
          p.id === id ? { ...p, status, stockDeducted } : p
        ),
        ingredients: nextIngredients,
        batches: nextBatches,
        transactions: nextTransactions,
      };
    });

    showToast(
      deductStock
        ? 'Prep marked Completed & ingredients deducted from stock!'
        : `Prep status updated to ${status.replace('_', ' ')}`
    );
  };

  const reportWastage: PantrixContextValue['reportWastage'] = ({
    ingredientId,
    batchId,
    qty,
    reason,
    notes,
  }) => {
    if (qty <= 0) return;
    const nowIso = new Date().toISOString();
    const today = getTodayISO();

    setState((prev) => {
      const ing = prev.ingredients.find((i) => i.id === ingredientId);
      if (!ing) return prev;

      const nextQty = Math.max(0, Math.round((ing.currentQty - qty) * 100) / 100);
      let rem = qty;
      const nextBatches = prev.batches.map((b) => {
        if (b.ingredientId !== ingredientId || b.remainingQty <= 0 || rem <= 0) return b;
        if (batchId && b.id !== batchId) return b;
        const deduct = Math.min(b.remainingQty, rem);
        rem -= deduct;
        return {
          ...b,
          remainingQty: Math.round((b.remainingQty - deduct) * 100) / 100,
          spoiledQty: Math.round((b.spoiledQty + deduct) * 100) / 100,
        };
      });

      const waste: WastageRecord = {
        id: `wst-${Date.now()}`,
        timestamp: nowIso,
        ingredientId,
        batchId,
        qty,
        reason,
        reportedBy: activeUserName,
        notes,
      };

      const tx: StockTransaction = {
        id: `tx-${Date.now()}`,
        timestamp: nowIso,
        ingredientId,
        batchId,
        type: 'WASTAGE',
        qty,
        reason: `Wastage: ${reason}`,
        performedBy: activeUserName,
        notes,
      };

      return {
        ...prev,
        ingredients: prev.ingredients.map((i) =>
          i.id === ingredientId ? { ...i, currentQty: nextQty, updatedAt: today } : i
        ),
        batches: nextBatches,
        wastageRecords: [waste, ...prev.wastageRecords],
        transactions: [tx, ...prev.transactions],
      };
    });

    showToast('Wastage recorded and deducted from inventory', 'warning');
  };

  return (
    <PantrixContext.Provider
      value={{
        state,
        activePage,
        setActivePage,
        globalSearch,
        setGlobalSearch,
        toasts,
        dismissToast,
        showToast,
        notifications,
        unreadCount,
        markNotificationRead,
        markAllNotificationsRead,
        theme,
        isDark,
        toggleTheme,
        switchRole,
        resetDemoData,
        updateRestaurantDetails,
        addUser,
        updateUser,
        toggleUserStatus,
        addIngredient,
        updateIngredient,
        deleteIngredient,
        recordStockMovement,
        addSupplier,
        updateSupplier,
        createPurchaseOrder,
        updatePOStatus,
        addMenuCategory,
        addMenuItem,
        updateMenuItem,
        deleteMenuItem,
        addPlanItem,
        updatePlanItem,
        removePlanItem,
        updatePlanStatus,
        reportWastage,
      }}
    >
      {children}
    </PantrixContext.Provider>
  );
};

export function usePantrix() {
  const ctx = useContext(PantrixContext);
  if (!ctx) throw new Error('usePantrix must be used inside PantrixProvider');
  return ctx;
}
