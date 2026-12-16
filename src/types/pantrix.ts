export type Role = 'ADMIN' | 'MANAGER' | 'KITCHEN_STAFF';

export type Unit = 'kg' | 'gm' | 'litre' | 'ml' | 'pieces';

export type IngredientCategory =
  | 'Produce'
  | 'Grains & Dry'
  | 'Dairy'
  | 'Spices & Oils'
  | 'Proteins'
  | 'Beverages';

export type StockStatus =
  | 'IN_STOCK'
  | 'LOW_STOCK'
  | 'CRITICAL_STOCK'
  | 'EXPIRING_SOON'
  | 'EXPIRED'
  | 'SPOILED';

export type PageId =
  | 'dashboard'
  | 'ingredients'
  | 'inventory'
  | 'suppliers'
  | 'purchase-orders'
  | 'menu-recipes'
  | 'kitchen-plan'
  | 'expiry-wastage'
  | 'reports'
  | 'admin-settings';

export interface Ingredient {
  id: string;
  name: string;
  category: IngredientCategory;
  unit: Unit;
  currentQty: number;
  minStockLevel: number;
  unitCost: number;
  preferredSupplierId: string;
  storageLocation: string;
  emoji: string;
  updatedAt: string;
}

export interface StockBatch {
  id: string;
  ingredientId: string;
  supplierId: string;
  purchaseOrderId?: string;
  batchCode: string;
  initialQty: number;
  remainingQty: number;
  purchaseDate: string;
  expiryDate: string;
  spoiledQty: number;
}

export type TransactionType = 'STOCK_IN' | 'STOCK_OUT' | 'ADJUSTMENT' | 'WASTAGE';

export interface StockTransaction {
  id: string;
  timestamp: string;
  ingredientId: string;
  batchId?: string;
  type: TransactionType;
  qty: number;
  reason: string;
  performedBy: string;
  notes?: string;
}

export interface Supplier {
  id: string;
  name: string;
  contactPerson: string;
  phone: string;
  email: string;
  address: string;
  categories: IngredientCategory[];
  rating: number;
  notes?: string;
}

export type POStatus = 'PENDING' | 'APPROVED' | 'RECEIVED' | 'CANCELLED';

export interface POItem {
  ingredientId: string;
  qty: number;
  unit: Unit;
  unitPrice: number;
}

export interface PurchaseOrder {
  id: string;
  poNumber: string;
  supplierId: string;
  status: POStatus;
  createdAt: string;
  expectedDate: string;
  receivedAt?: string;
  items: POItem[];
  notes?: string;
}

export interface MenuCategory {
  id: string;
  name: string;
  description: string;
  emoji: string;
}

export interface RecipeIngredient {
  ingredientId: string;
  qtyPerServing: number;
}

export type DishAvailability = 'AVAILABLE' | 'PARTIALLY_AVAILABLE' | 'INSUFFICIENT_STOCK';

export interface MenuItem {
  id: string;
  name: string;
  categoryId: string;
  description: string;
  price: number;
  prepTimeMins: number;
  imageUrl?: string;
  emoji: string;
  recipe: RecipeIngredient[];
  isActive: boolean;
}

export type PrepStatus = 'PLANNED' | 'IN_PREP' | 'COMPLETED';

export interface DailyPlanItem {
  id: string;
  date: string; // YYYY-MM-DD
  menuItemId: string;
  plannedServings: number;
  status: PrepStatus;
  assignedTo?: string;
  stockDeducted?: boolean;
  notes?: string;
}

export type WastageReason =
  | 'Expired'
  | 'Spoiled'
  | 'Prep Error'
  | 'Overcooked'
  | 'Damaged';

export interface WastageRecord {
  id: string;
  timestamp: string;
  ingredientId: string;
  batchId?: string;
  qty: number;
  reason: WastageReason;
  reportedBy: string;
  notes?: string;
}

export interface AppUser {
  id: string;
  name: string;
  email: string;
  role: Role;
  avatarInitials: string;
  status: 'ACTIVE' | 'INACTIVE';
  shift: string;
}

export interface RestaurantDetails {
  name: string;
  tagline: string;
  address: string;
  phone: string;
  cuisineType: string;
  dailyTargetCovers: number;
  currencySymbol: string;
}

export type NotificationType =
  | 'LOW_STOCK'
  | 'CRITICAL_STOCK'
  | 'EXPIRING_SOON'
  | 'EXPIRED'
  | 'PO_RECEIVED'
  | 'PLAN_SHORTAGE';

export interface AppNotification {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  timestamp: string;
  read: boolean;
  targetPage?: PageId;
}

export interface ToastMessage {
  id: string;
  message: string;
  variant: 'success' | 'warning' | 'danger' | 'info';
}

export interface PantrixState {
  currentRole: Role;
  ingredients: Ingredient[];
  batches: StockBatch[];
  transactions: StockTransaction[];
  suppliers: Supplier[];
  purchaseOrders: PurchaseOrder[];
  menuCategories: MenuCategory[];
  menuItems: MenuItem[];
  dailyPlan: DailyPlanItem[];
  wastageRecords: WastageRecord[];
  users: AppUser[];
  restaurant: RestaurantDetails;
  eventNotifications: AppNotification[];
  readAlertIds: string[];
}
