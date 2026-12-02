import {
  Calculator,
  CarFront,
  Code2,
  Compass,
  FolderSync,
  MessageSquareText,
  Radar,
  Users,
  X,
} from 'lucide-react';
import type { ActiveView, DealerProfile } from '../types/dealership';

interface SidebarProps {
  activeView: ActiveView;
  onSelectView: (view: ActiveView) => void;
  inventoryCount: number;
  agingRiskCount: number;
  activeLeadCount: number;
  uncontactedHotCount: number;
  appointmentCount: number;
  dealer: DealerProfile;
  onOpenDealerSetup: () => void;
  onOpenDataTools: () => void;
  onStartTour: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function Sidebar({
  activeView,
  onSelectView,
  inventoryCount,
  agingRiskCount,
  activeLeadCount,
  uncontactedHotCount,
  appointmentCount,
  dealer,
  onOpenDealerSetup,
  onOpenDataTools,
  onStartTour,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const navItems: {
    id: ActiveView;
    label: string;
    meta?: string;
    icon: typeof CarFront;
  }[] = [
    {
      id: 'radar',
      label: 'Buyers',
      meta: uncontactedHotCount > 0 ? `${uncontactedHotCount} hot` : `${activeLeadCount}`,
      icon: Radar,
    },
    {
      id: 'crm',
      label: 'My Pipeline',
      meta: `${activeLeadCount}`,
      icon: Users,
    },
    {
      id: 'inventory',
      label: 'Inventory',
      meta: `${inventoryCount}`,
      icon: CarFront,
    },
    {
      id: 'desking',
      label: 'Payment Desk',
      icon: Calculator,
    },
    {
      id: 'bdc',
      label: '24/7 AI Chat',
      meta: appointmentCount > 0 ? `${appointmentCount} appts` : undefined,
      icon: MessageSquareText,
    },
    {
      id: 'seo',
      label: 'Website SEO',
      icon: Code2,
    },
  ];

  const handleSelect = (view: ActiveView) => {
    onSelectView(view);
    onCloseMobile();
  };

  const sidebarContent = (
    <div className="flex h-full flex-col bg-slate-900 text-slate-100">
      <div className="flex items-center justify-between px-5 py-5 border-b border-slate-800">
        <span className="font-display text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0">
          Meridian Auto Desk
        </span>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation menu"
          className="lg:hidden p-1.5 rounded-md text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
        >
          <X className="w-5 h-5" aria-hidden="true" />
        </button>
      </div>

      <nav aria-label="Primary navigation" className="flex-1 px-3 py-4 space-y-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelect(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                isActive
                  ? 'bg-blue-700 text-white'
                  : 'text-slate-300 hover:bg-slate-800 hover:text-white'
              }`}
            >
              <span className="flex items-center gap-3 min-w-0">
                <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span className="truncate">{item.label}</span>
              </span>
              {item.meta && (
                <span
                  className={`font-mono text-xs tabular-nums shrink-0 ${
                    isActive ? 'text-blue-100' : 'text-slate-400'
                  }`}
                >
                  {item.meta}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="px-5 py-4 border-t border-slate-800 text-xs text-slate-400 space-y-2.5">
        {agingRiskCount > 0 && (
          <button
            type="button"
            onClick={() => handleSelect('inventory')}
            className="w-full text-left pb-2.5 border-b border-slate-800 text-red-400 hover:text-red-300 transition-colors cursor-pointer"
          >
            <span className="font-mono font-semibold tabular-nums">{agingRiskCount}</span>{' '}
            {agingRiskCount === 1 ? 'car' : 'cars'} on lot 60+ days
          </button>
        )}
        <button
          type="button"
          onClick={() => {
            onCloseMobile();
            onOpenDealerSetup();
          }}
          className="w-full text-left group cursor-pointer"
        >
          <div className="flex items-center justify-between gap-2">
            <p className="font-medium text-slate-200 group-hover:text-white truncate">
              {dealer.name}
            </p>
            <span className="text-[11px] font-semibold text-blue-400 group-hover:text-blue-300 shrink-0">
              Change
            </span>
          </div>
          <p className="text-slate-400 mt-0.5 truncate">
            {dealer.city}, {dealer.state} · {dealer.market?.salesTaxRate ?? 8.25}% tax
          </p>
          {dealer.salespersonName && (
            <p className="text-[11px] text-slate-500 mt-0.5 truncate">
              Rep: {dealer.salespersonName}
            </p>
          )}
        </button>

        <div className="pt-2.5 border-t border-slate-800 space-y-2">
          <button
            type="button"
            onClick={() => {
              onCloseMobile();
              onOpenDataTools();
            }}
            className="w-full flex items-center gap-2 text-xs font-medium text-slate-300 hover:text-white transition-colors cursor-pointer"
          >
            <FolderSync className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />
            <span>Import / Export Data</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onCloseMobile();
              onStartTour();
            }}
            className="w-full flex items-center gap-2 text-xs font-medium text-blue-300 hover:text-blue-200 transition-colors cursor-pointer"
          >
            <Compass className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>App Tour (Walkthrough)</span>
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop persistent rail */}
      <aside className="hidden lg:block w-64 shrink-0 border-r border-slate-800 min-h-screen sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-slate-950/60"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative w-72 max-w-[85vw] h-full shadow-xl z-10">
            {sidebarContent}
          </aside>
        </div>
      )}
    </>
  );
}
