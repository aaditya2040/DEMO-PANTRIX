import React, { useMemo, useRef, useState, useEffect } from 'react';
import {
  AlertTriangle,
  Bell,
  CheckCheck,
  ChefHat,
  Menu,
  Moon,
  PackageCheck,
  Search,
  ShieldCheck,
  Sparkles,
  Store,
  Sun,
  UserCog,
} from 'lucide-react';
import { usePantrix } from '../../context/PantrixContext';
import type { PageId, Role } from '../../types/pantrix';

interface TopbarProps {
  onOpenMobileMenu: () => void;
}

const ROLE_OPTIONS: { role: Role; label: string; icon: React.ElementType }[] = [
  { role: 'ADMIN', label: 'Admin', icon: ShieldCheck },
  { role: 'MANAGER', label: 'Manager', icon: UserCog },
  { role: 'KITCHEN_STAFF', label: 'Kitchen Staff', icon: ChefHat },
];

export const Topbar: React.FC<TopbarProps> = ({ onOpenMobileMenu }) => {
  const {
    state,
    globalSearch,
    setGlobalSearch,
    setActivePage,
    switchRole,
    notifications,
    unreadCount,
    markNotificationRead,
    markAllNotificationsRead,
    isDark,
    toggleTheme,
  } = usePantrix();

  const [notifOpen, setNotifOpen] = useState(false);
  const [searchFocused, setSearchFocused] = useState(false);
  const notifRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onClickOutside = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setSearchFocused(false);
      }
    };
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, []);

  const currentUser = useMemo(() => {
    return (
      state.users.find((u) => u.role === state.currentRole && u.status === 'ACTIVE') ??
      state.users[0]
    );
  }, [state.users, state.currentRole]);

  const quickResults = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    if (!q) return [];
    const results: { label: string; sub: string; page: PageId; emoji: string }[] = [];

    state.ingredients
      .filter((i) => i.name.toLowerCase().includes(q) || i.category.toLowerCase().includes(q))
      .slice(0, 4)
      .forEach((i) =>
        results.push({
          label: i.name,
          sub: `Ingredient • ${i.currentQty} ${i.unit}`,
          page: 'ingredients',
          emoji: i.emoji,
        })
      );

    state.menuItems
      .filter((m) => m.name.toLowerCase().includes(q))
      .slice(0, 3)
      .forEach((m) =>
        results.push({
          label: m.name,
          sub: `Menu Dish • ${state.restaurant.currencySymbol}${m.price.toFixed(2)}`,
          page: 'menu-recipes',
          emoji: m.emoji,
        })
      );

    if (state.currentRole !== 'KITCHEN_STAFF') {
      state.suppliers
        .filter((s) => s.name.toLowerCase().includes(q))
        .slice(0, 2)
        .forEach((s) =>
          results.push({
            label: s.name,
            sub: `Supplier • ${s.contactPerson}`,
            page: 'suppliers',
            emoji: '🚚',
          })
        );
    }

    return results;
  }, [globalSearch, state.ingredients, state.menuItems, state.suppliers, state.currentRole, state.restaurant.currencySymbol]);

  return (
    <header className="sticky top-0 z-30 border-b border-[#F0E3D0] bg-white/90 px-4 py-3 backdrop-blur-md sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        {/* Left: Mobile Menu + Restaurant Info */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            aria-label="Open navigation menu"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#EFE2D1] bg-[#FFFDF9] text-[#292929] lg:hidden"
          >
            <Menu className="h-5 w-5" />
          </button>

          <div className="hidden items-center gap-2.5 sm:flex">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FFE7A3]/70 text-[#9A6B16]">
              <Store className="h-4 w-4" />
            </div>
            <div>
              <p className="font-[Outfit] text-sm font-bold leading-tight text-[#292929]">
                {state.restaurant.name}
              </p>
              <p className="text-[11px] font-medium text-[#7A726A]">
                {state.restaurant.cuisineType}
              </p>
            </div>
          </div>
        </div>

        {/* Center: Global Search */}
        <div ref={searchRef} className="relative order-last w-full sm:order-none sm:max-w-xs md:max-w-sm">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#8C7B6B]" />
          <input
            type="search"
            value={globalSearch}
            onFocus={() => setSearchFocused(true)}
            onChange={(e) => {
              setGlobalSearch(e.target.value);
              setSearchFocused(true);
            }}
            placeholder="Search ingredients, dishes, suppliers..."
            aria-label="Global search"
            className="w-full rounded-2xl border border-[#EFE2D1] bg-[#FFF9F1] py-2 pr-4 pl-10 text-sm text-[#292929] placeholder-[#9B8E82] transition focus:border-[#FF8A3D] focus:bg-white focus:outline-none"
          />
          {searchFocused && quickResults.length > 0 && (
            <div className="absolute right-0 left-0 mt-2 overflow-hidden rounded-2xl border border-[#EFE2D1] bg-white shadow-xl">
              {quickResults.map((res, idx) => (
                <button
                  key={`${res.page}-${idx}`}
                  type="button"
                  onClick={() => {
                    setActivePage(res.page);
                    setSearchFocused(false);
                  }}
                  className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm transition hover:bg-[#FFF9F1]"
                >
                  <span className="text-lg">{res.emoji}</span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold text-[#292929]">{res.label}</p>
                    <p className="truncate text-xs text-[#7A726A]">{res.sub}</p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right: Role Switcher + Notifications + User */}
        <div className="flex items-center gap-2.5 sm:gap-3">
          {/* Demo Role Switcher */}
          <div
            role="group"
            aria-label="Demo role switcher"
            className="hidden items-center rounded-2xl border border-[#EFE2D1] bg-[#FFF9F1] p-1 md:flex"
          >
            {ROLE_OPTIONS.map((opt) => {
              const Icon = opt.icon;
              const active = state.currentRole === opt.role;
              return (
                <button
                  key={opt.role}
                  type="button"
                  onClick={() => switchRole(opt.role)}
                  className={`flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-semibold transition ${
                    active
                      ? 'bg-[#FF8A3D] text-white shadow-xs'
                      : 'text-[#6B6560] hover:text-[#292929]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {opt.label}
                </button>
              );
            })}
          </div>

          {/* Mobile Role Select */}
          <select
            aria-label="Demo role"
            value={state.currentRole}
            onChange={(e) => switchRole(e.target.value as Role)}
            className="rounded-xl border border-[#EFE2D1] bg-[#FFF9F1] px-2.5 py-1.5 text-xs font-semibold text-[#292929] md:hidden"
          >
            <option value="ADMIN">Admin</option>
            <option value="MANAGER">Manager</option>
            <option value="KITCHEN_STAFF">Kitchen Staff</option>
          </select>

          {/* Theme Toggle */}
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            className="flex h-10 w-10 items-center justify-center rounded-2xl border border-[#EFE2D1] bg-[#FFFDF9] text-[#292929] transition hover:border-[#FF8A3D] hover:bg-[#FFF2E2] dark:border-[#363D46] dark:bg-[#272D35] dark:text-[#FFE7A3] dark:hover:border-[#FF8A3D] dark:hover:bg-[#2F3640]"
          >
            {isDark ? (
              <Sun className="h-5 w-5 text-[#FFE7A3] transition-transform duration-200" />
            ) : (
              <Moon className="h-5 w-5 text-[#292929] transition-transform duration-200" />
            )}
          </button>

          {/* Notification Center */}
          <div ref={notifRef} className="relative">
            <button
              type="button"
              onClick={() => setNotifOpen((v) => !v)}
              aria-label={`Notifications (${unreadCount} unread)`}
              className="relative flex h-10 w-10 items-center justify-center rounded-2xl border border-[#EFE2D1] bg-[#FFFDF9] text-[#292929] transition hover:border-[#FF8A3D] hover:bg-[#FFF2E2]"
            >
              <Bell className="h-5 w-5" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#E05252] px-1 text-[10px] font-bold text-white">
                  {unreadCount}
                </span>
              )}
            </button>

            {notifOpen && (
              <div className="absolute right-0 mt-2 w-80 overflow-hidden rounded-3xl border border-[#EFE2D1] bg-white shadow-2xl sm:w-96">
                <div className="flex items-center justify-between border-b border-[#F5ECE0] bg-[#FFFDF9] px-4 py-3">
                  <div className="flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-[#FF8A3D]" />
                    <span className="font-[Outfit] text-sm font-bold">Kitchen Alerts</span>
                  </div>
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      onClick={markAllNotificationsRead}
                      className="flex items-center gap-1 text-xs font-semibold text-[#FF8A3D] hover:underline"
                    >
                      <CheckCheck className="h-3.5 w-3.5" />
                      Mark all read
                    </button>
                  )}
                </div>

                <div className="max-h-80 divide-y divide-[#F7EFE4] overflow-y-auto">
                  {notifications.length === 0 ? (
                    <div className="px-4 py-8 text-center text-sm text-[#7A726A]">
                      All caught up! No active kitchen alerts.
                    </div>
                  ) : (
                    notifications.map((n) => (
                      <button
                        key={n.id}
                        type="button"
                        onClick={() => {
                          markNotificationRead(n.id);
                          if (n.targetPage) setActivePage(n.targetPage);
                          setNotifOpen(false);
                        }}
                        className={`flex w-full items-start gap-3 px-4 py-3 text-left transition hover:bg-[#FFF9F1] ${
                          n.read ? 'opacity-65' : 'bg-[#FFFDF9]'
                        }`}
                      >
                        <div
                          className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${
                            n.type === 'PO_RECEIVED'
                              ? 'bg-[#EAF7F0] text-[#38A169]'
                              : n.type === 'CRITICAL_STOCK' || n.type === 'EXPIRED'
                                ? 'bg-[#FDECEC] text-[#E05252]'
                                : 'bg-[#FEF5E6] text-[#E8A33A]'
                          }`}
                        >
                          {n.type === 'PO_RECEIVED' ? (
                            <PackageCheck className="h-4 w-4" />
                          ) : (
                            <AlertTriangle className="h-4 w-4" />
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <p className="truncate text-xs font-bold text-[#292929]">{n.title}</p>
                            {!n.read && <span className="h-2 w-2 shrink-0 rounded-full bg-[#FF8A3D]" />}
                          </div>
                          <p className="mt-0.5 text-xs leading-relaxed text-[#6B6560]">
                            {n.message}
                          </p>
                        </div>
                      </button>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          {/* User Profile */}
          <div className="flex items-center gap-2.5 rounded-2xl border border-[#EFE2D1] bg-[#FFFDF9] py-1.5 pr-3 pl-1.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#FFE7A3] font-[Outfit] text-xs font-bold text-[#292929]">
              {currentUser?.avatarInitials ?? 'PX'}
            </div>
            <div className="hidden text-left sm:block">
              <p className="text-xs font-bold leading-tight text-[#292929]">
                {currentUser?.name ?? 'Demo User'}
              </p>
              <p className="text-[10px] font-semibold uppercase tracking-wide text-[#FF8A3D]">
                {state.currentRole.replace('_', ' ')}
              </p>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
};
