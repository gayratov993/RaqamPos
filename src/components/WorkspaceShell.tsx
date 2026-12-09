import React, { useEffect, useState } from 'react';
import {
  BarChart3,
  Clock,
  CreditCard,
  LogOut,
  Menu,
  Package,
  ShoppingCart,
  Users,
  X,
} from 'lucide-react';
import { hasPermission, ROLE_LABELS, TARIFF_PLANS } from '../shared/posLogic';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { logout } from '../store/slices/authSlice';
import { fetchWorkspace, resetWorkspace, setActiveBranchId } from '../store/slices/workspaceSlice';
import { clearToast, setActiveTab, setPreferredPlanOnLanding, setSurface, type WorkspaceTab } from '../store/slices/uiSlice';
import { PosTerminal } from './PosTerminal';
import { ShiftsView } from './ShiftsView';
import { InventoryView } from './InventoryView';
import { AnalyticsView } from './AnalyticsView';
import { StaffView, TariffsView } from './StaffTariffsView';

const NAV_ITEMS: {
  id: WorkspaceTab;
  label: string;
  icon: React.FC<{ className?: string }>;
  requiredPermission: Parameters<typeof hasPermission>[1];
}[] = [
  { id: 'terminal', label: 'Kassa terminali', icon: ShoppingCart, requiredPermission: 'pos:sell' },
  { id: 'shifts', label: 'Smenalar va Z-hisobot', icon: Clock, requiredPermission: 'shifts:manage' },
  { id: 'inventory', label: 'Ombor va tovarlar', icon: Package, requiredPermission: 'inventory:read' },
  { id: 'analytics', label: 'Savdolar va AI tahlil', icon: BarChart3, requiredPermission: 'analytics:read' },
  { id: 'staff', label: 'Xodimlar va filiallar', icon: Users, requiredPermission: 'staff:manage' },
  { id: 'tariffs', label: 'Tarif rejasi', icon: CreditCard, requiredPermission: 'tariffs:manage' },
];

export const WorkspaceShell: React.FC = () => {
  const dispatch = useAppDispatch();
  const user = useAppSelector((s) => s.auth.user);
  const isDemoMode = useAppSelector((s) => s.auth.isDemoMode);
  const { loaded, loading, branches, activeBranchId, businessName, subscription } = useAppSelector(
    (s) => s.workspace
  );
  const { activeTab, toast, preferredPlanOnLanding } = useAppSelector((s) => s.ui);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    if (user && !loaded && !loading) {
      dispatch(fetchWorkspace());
    }
  }, [user, loaded, loading, dispatch]);

  const visibleTabs = user
    ? NAV_ITEMS.filter((item) => hasPermission(user.role, item.requiredPermission))
    : [];

  useEffect(() => {
    if (preferredPlanOnLanding && user && hasPermission(user.role, 'tariffs:manage')) {
      dispatch(setActiveTab('tariffs'));
      dispatch(setPreferredPlanOnLanding(null));
      return;
    }
    if (visibleTabs.length > 0 && !visibleTabs.some((t) => t.id === activeTab)) {
      dispatch(setActiveTab(visibleTabs[0].id));
    }
  }, [visibleTabs, activeTab, preferredPlanOnLanding, user, dispatch]);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => dispatch(clearToast()), 4000);
    return () => clearTimeout(timer);
  }, [toast, dispatch]);

  const handleLogout = () => {
    dispatch(logout());
    dispatch(resetWorkspace());
    dispatch(setSurface('landing'));
  };

  if (!user) return null;

  const activePlan = TARIFF_PLANS[subscription.planId];
  const currentTabMeta = visibleTabs.find((t) => t.id === activeTab) ?? visibleTabs[0];

  const SidebarContent = (
    <div className="flex h-full flex-col justify-between bg-slate-900 p-5 text-slate-100">
      <div>
        <div className="flex items-center justify-between border-b border-slate-800 pb-4">
          <button
            type="button"
            onClick={() => dispatch(setSurface('landing'))}
            className="font-display text-lg font-bold tracking-tight text-white hover:text-emerald-400"
          >
            RaqamPOS
          </button>
          <span className="text-xs font-medium text-emerald-400">
            {isDemoMode ? 'Sinov' : activePlan.name}
          </span>
        </div>

        <div className="mt-4">
          <label htmlFor="branch-switcher" className="block text-[11px] font-medium text-slate-400">
            Faol filial
          </label>
          <select
            id="branch-switcher"
            value={activeBranchId || branches[0]?.id || ''}
            onChange={(e) => dispatch(setActiveBranchId(e.target.value))}
            className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-medium text-white focus:border-emerald-500 focus:outline-none"
          >
            {branches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        </div>

        <nav className="mt-6 space-y-1">
          {visibleTabs.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  dispatch(setActiveTab(item.id));
                  setMobileMenuOpen(false);
                }}
                className={`flex w-full items-center gap-3 rounded-lg px-3.5 py-2.5 text-left text-sm font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-emerald-600 text-white'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      <div className="border-t border-slate-800 pt-4">
        <p className="truncate text-sm font-semibold text-white">{user.fullName}</p>
        <p className="text-xs text-slate-400">
          {ROLE_LABELS[user.role]} · {isDemoMode ? 'Sinov rejimi' : `@${user.username}`}
        </p>
        <button
          type="button"
          onClick={handleLogout}
          className="mt-4 flex w-full items-center justify-center gap-2 rounded-lg border border-slate-700 px-3 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-800"
        >
          <LogOut className="h-4 w-4" />
          <span>{isDemoMode ? 'Sinovdan chiqish' : 'Tizimdan chiqish'}</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 border-r border-slate-200">
        <div className="sticky top-0 h-screen">{SidebarContent}</div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="w-64 h-full">{SidebarContent}</div>
          <button
            type="button"
            aria-label="Menyuni yopish"
            onClick={() => setMobileMenuOpen(false)}
            className="flex-1 bg-slate-950/60"
          />
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-20 flex items-center justify-between gap-4 border-b border-slate-200 bg-white px-6 py-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              aria-label="Menyu"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="rounded-lg border border-slate-200 p-2 text-slate-700 lg:hidden"
            >
              {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
            <div className="min-w-0">
              <p className="truncate text-xs text-slate-500">
                {businessName} / {currentTabMeta?.label}
                {isDemoMode ? ' · Sinov rejimi' : ''}
              </p>
              <h1 className="truncate font-display text-lg font-bold text-slate-900">
                {currentTabMeta?.label}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {isDemoMode && (
              <button
                type="button"
                onClick={() => {
                  dispatch(logout());
                  dispatch(resetWorkspace());
                  dispatch(setSurface('auth'));
                }}
                className="rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700 whitespace-nowrap"
              >
                Real kirish
              </button>
            )}
            <button
              type="button"
              onClick={() => dispatch(setSurface('landing'))}
              className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
            >
              Bosh sahifa
            </button>
          </div>
        </header>

        {toast && (
          <div className="px-6 pt-4">
            <div
              role="status"
              className={`flex items-center justify-between rounded-lg border px-4 py-3 text-sm ${
                toast.type === 'error'
                  ? 'border-red-200 bg-red-50 text-red-900'
                  : toast.type === 'success'
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                    : 'border-slate-200 bg-white text-slate-900'
              }`}
            >
              <span>{toast.message}</span>
              <button
                type="button"
                aria-label="Xabarni yopish"
                onClick={() => dispatch(clearToast())}
                className="ml-4 text-xs font-semibold underline"
              >
                Yopish
              </button>
            </div>
          </div>
        )}

        <main className="flex-1 p-6">
          {!loaded && loading ? (
            <div className="space-y-4">
              <div className="h-16 animate-pulse rounded-xl bg-slate-200" />
              <div className="h-64 animate-pulse rounded-xl bg-slate-200" />
            </div>
          ) : (
            <>
              {activeTab === 'terminal' && <PosTerminal />}
              {activeTab === 'shifts' && <ShiftsView />}
              {activeTab === 'inventory' && <InventoryView />}
              {activeTab === 'analytics' && <AnalyticsView />}
              {activeTab === 'staff' && <StaffView />}
              {activeTab === 'tariffs' && <TariffsView />}
            </>
          )}
        </main>
      </div>
    </div>
  );
};
