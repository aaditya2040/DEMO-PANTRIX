import React from 'react';
import {
  BarChart3,
  Boxes,
  CalendarClock,
  Carrot,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  LayoutDashboard,
  Settings,
  ShoppingCart,
  Trash2,
  Truck,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import { getAllowedPagesForRole, usePantrix } from '../../context/PantrixContext';
import type { PageId } from '../../types/pantrix';

interface SidebarProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS: { id: PageId; label: string; icon: React.ElementType }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'ingredients', label: 'Ingredients', icon: Carrot },
  { id: 'inventory', label: 'Inventory & Stock', icon: Boxes },
  { id: 'suppliers', label: 'Suppliers', icon: Truck },
  { id: 'purchase-orders', label: 'Purchase Orders', icon: ShoppingCart },
  { id: 'menu-recipes', label: 'Menu & Recipes', icon: UtensilsCrossed },
  { id: 'kitchen-plan', label: 'Daily Kitchen Plan', icon: CalendarClock },
  { id: 'expiry-wastage', label: 'Expiry & Wastage', icon: Trash2 },
  { id: 'reports', label: 'Reports & Analytics', icon: BarChart3 },
  { id: 'admin-settings', label: 'Users & Restaurant', icon: Settings },
];

export const Sidebar: React.FC<SidebarProps> = ({
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
}) => {
  const { state, activePage, setActivePage, notifications } = usePantrix();
  const allowed = getAllowedPagesForRole(state.currentRole);
  const visibleItems = NAV_ITEMS.filter((item) => allowed.includes(item.id));

  const expiryAlerts = notifications.filter(
    (n) => !n.read && (n.type === 'EXPIRED' || n.type === 'EXPIRING_SOON')
  ).length;
  const stockAlerts = notifications.filter(
    (n) => !n.read && (n.type === 'CRITICAL_STOCK' || n.type === 'LOW_STOCK')
  ).length;
  const planAlerts = notifications.filter(
    (n) => !n.read && n.type === 'PLAN_SHORTAGE'
  ).length;

  const getBadge = (id: PageId) => {
    if (id === 'expiry-wastage' && expiryAlerts > 0) return expiryAlerts;
    if (id === 'ingredients' && stockAlerts > 0) return stockAlerts;
    if (id === 'kitchen-plan' && planAlerts > 0) return planAlerts;
    return 0;
  };

  const renderBrand = (isMobile = false) => (
    <div className="flex items-center justify-between border-b border-[#F3E7D7] px-4 py-4">
      <button
        type="button"
        onClick={() => {
          setActivePage('dashboard');
          if (isMobile) onCloseMobile();
        }}
        className="flex items-center gap-3 text-left focus-visible:outline-2 focus-visible:outline-[#FF8A3D]"
      >
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#FF8A3D] text-white shadow-[0_6px_16px_rgba(255,138,61,0.35)]">
          <ClipboardList className="h-5 w-5" />
        </div>
        {(!collapsed || isMobile) && (
          <div className="min-w-0">
            <span className="block font-[Outfit] text-lg font-extrabold tracking-tight text-[#292929]">
              PANTRIX
            </span>
            <span className="block truncate text-[11px] font-medium text-[#8C7B6B]">
              Your Kitchen, Smarter.
            </span>
          </div>
        )}
      </button>

      {isMobile ? (
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation menu"
          className="rounded-xl p-1.5 text-[#6B6560] hover:bg-[#FFF3E0]"
        >
          <X className="h-5 w-5" />
        </button>
      ) : (
        <button
          type="button"
          onClick={onToggleCollapse}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className="hidden h-7 w-7 items-center justify-center rounded-lg border border-[#EFE2D1] bg-[#FFFDF9] text-[#6B6560] transition hover:bg-[#FFF0E5] hover:text-[#FF8A3D] lg:flex"
        >
          {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
        </button>
      )}
    </div>
  );

  const renderNav = (isMobile = false) => (
    <nav aria-label="Main navigation" className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
      {visibleItems.map((item) => {
        const Icon = item.icon;
        const isActive = activePage === item.id;
        const badge = getBadge(item.id);
        return (
          <button
            key={item.id}
            type="button"
            title={collapsed && !isMobile ? item.label : undefined}
            aria-current={isActive ? 'page' : undefined}
            onClick={() => {
              setActivePage(item.id);
              if (isMobile) onCloseMobile();
            }}
            className={`group flex w-full items-center justify-between rounded-2xl px-3 py-2.5 text-sm font-medium transition-all ${
              isActive
                ? 'bg-[#FF8A3D] text-white shadow-[0_6px_16px_rgba(255,138,61,0.28)]'
                : 'text-[#5A534C] hover:bg-[#FFF2E2] hover:text-[#292929]'
            }`}
          >
            <span className="flex items-center gap-3 overflow-hidden">
              <Icon
                className={`h-5 w-5 shrink-0 transition-transform group-hover:scale-105 ${
                  isActive ? 'text-white' : 'text-[#8C7B6B] group-hover:text-[#FF8A3D]'
                }`}
              />
              {(!collapsed || isMobile) && <span className="truncate">{item.label}</span>}
            </span>
            {(!collapsed || isMobile) && badge > 0 && (
              <span
                className={`ml-2 rounded-full px-2 py-0.5 text-[11px] font-bold ${
                  isActive
                    ? 'bg-white/25 text-white'
                    : 'bg-[#FFE7A3] text-[#8E5B0E]'
                }`}
              >
                {badge}
              </span>
            )}
          </button>
        );
      })}
    </nav>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside
        className={`hidden shrink-0 flex-col border-r border-[#F0E3D0] bg-white transition-all duration-200 lg:flex ${
          collapsed ? 'w-20' : 'w-64'
        }`}
      >
        {renderBrand(false)}
        {renderNav(false)}
        {!collapsed && (
          <div className="m-3 rounded-2xl border border-[#F5E1A4] bg-[#FFFDF5] p-3.5">
            <p className="text-xs font-bold text-[#292929]">Smart Kitchen Tip</p>
            <p className="mt-1 text-[11px] leading-relaxed text-[#6B6560]">
              Mark a Purchase Order as <strong>Received</strong> to auto-generate batches and update stock.
            </p>
          </div>
        )}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-[#292929]/40 backdrop-blur-xs"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-50 flex w-72 max-w-[85vw] flex-col bg-white shadow-2xl">
            {renderBrand(true)}
            {renderNav(true)}
          </aside>
        </div>
      )}
    </>
  );
};
