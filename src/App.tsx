import React, { useState } from 'react';
import { PantrixProvider, usePantrix } from './context/PantrixContext';
import { Sidebar } from './components/layout/Sidebar';
import { Topbar } from './components/layout/Topbar';
import { ToastContainer } from './components/ui/ToastContainer';
import { DashboardPage } from './pages/DashboardPage';
import { IngredientsPage } from './pages/IngredientsPage';
import { InventoryPage } from './pages/InventoryPage';
import { SuppliersPage } from './pages/SuppliersPage';
import { PurchaseOrdersPage } from './pages/PurchaseOrdersPage';
import { MenuRecipesPage } from './pages/MenuRecipesPage';
import { KitchenPlanPage } from './pages/KitchenPlanPage';
import { ExpiryWastagePage } from './pages/ExpiryWastagePage';
import { ReportsPage } from './pages/ReportsPage';
import { AdminSettingsPage } from './pages/AdminSettingsPage';

const PantrixShell: React.FC = () => {
  const { activePage } = usePantrix();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const renderPage = () => {
    switch (activePage) {
      case 'dashboard':
        return <DashboardPage />;
      case 'ingredients':
        return <IngredientsPage />;
      case 'inventory':
        return <InventoryPage />;
      case 'suppliers':
        return <SuppliersPage />;
      case 'purchase-orders':
        return <PurchaseOrdersPage />;
      case 'menu-recipes':
        return <MenuRecipesPage />;
      case 'kitchen-plan':
        return <KitchenPlanPage />;
      case 'expiry-wastage':
        return <ExpiryWastagePage />;
      case 'reports':
        return <ReportsPage />;
      case 'admin-settings':
        return <AdminSettingsPage />;
      default:
        return <DashboardPage />;
    }
  };

  return (
    <div className="flex min-h-screen bg-[#FFF9F1] text-[#292929]">
      <Sidebar
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar onOpenMobileMenu={() => setMobileMenuOpen(true)} />
        <main className="mx-auto w-full max-w-[1440px] flex-1 p-4 sm:p-6 lg:p-8">
          {renderPage()}
        </main>
      </div>
      <ToastContainer />
    </div>
  );
};

export function App() {
  return (
    <PantrixProvider>
      <PantrixShell />
    </PantrixProvider>
  );
}

export default App;
