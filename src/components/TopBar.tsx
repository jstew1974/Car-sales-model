import { FolderSync, MapPin, Menu, Plus, UserPlus } from 'lucide-react';
import type { ActiveView, DealerProfile } from '../types/dealership';

interface TopBarProps {
  activeView: ActiveView;
  dealer: DealerProfile;
  onOpenDealerSetup: () => void;
  onOpenMobileNav: () => void;
  onOpenAddVehicle: () => void;
  onOpenAddLead: () => void;
  onOpenDataTools: () => void;
}

const VIEW_LABELS: Record<ActiveView, string> = {
  radar: 'Buyers',
  crm: 'My Pipeline',
  inventory: 'Inventory',
  desking: 'Payment Desk',
  bdc: '24/7 AI Chat',
  seo: 'Website SEO',
};

export function TopBar({
  activeView,
  dealer,
  onOpenDealerSetup,
  onOpenMobileNav,
  onOpenAddVehicle,
  onOpenAddLead,
  onOpenDataTools,
}: TopBarProps) {
  const isLeadContext = activeView === 'radar' || activeView === 'crm';

  return (
    <header className="sticky top-0 z-30 bg-white border-b border-slate-200 px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3 sm:gap-6">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileNav}
          aria-label="Open navigation menu"
          className="lg:hidden p-2 -ml-2 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors shrink-0"
        >
          <Menu className="w-5 h-5" aria-hidden="true" />
        </button>

        <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-sm min-w-0">
          <h1 className="font-display text-sm sm:text-base font-semibold text-slate-900 truncate">
            {VIEW_LABELS[activeView]}
          </h1>
          <span className="text-slate-300 hidden md:inline" aria-hidden="true">
            ·
          </span>
          <button
            type="button"
            onClick={onOpenDealerSetup}
            aria-label={`Change dealership and city (${dealer.name}, ${dealer.city}, ${dealer.state})`}
            className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200/80 hover:text-slate-900 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <MapPin className="w-3.5 h-3.5 text-blue-700 shrink-0" aria-hidden="true" />
            <span className="max-w-[180px] truncate">{dealer.name}</span>
            <span className="text-slate-400" aria-hidden="true">
              ·
            </span>
            <span className="text-slate-600">
              {dealer.city}, {dealer.state}
            </span>
          </button>
        </nav>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={onOpenDealerSetup}
          aria-label="Set dealership and city"
          className="md:hidden inline-flex items-center gap-1 px-2.5 py-2 text-xs font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <MapPin className="w-3.5 h-3.5 text-blue-700 shrink-0" aria-hidden="true" />
          <span>{dealer.city}</span>
        </button>

        <button
          type="button"
          onClick={onOpenDataTools}
          aria-label="Import or export CSV and offline HTML"
          className="inline-flex items-center gap-2 px-2.5 sm:px-3.5 py-2 text-xs sm:text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <FolderSync className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span className="hidden sm:inline">Import / Export</span>
        </button>

        {isLeadContext ? (
          <button
            type="button"
            onClick={onOpenAddLead}
            className="inline-flex items-center gap-1.5 sm:gap-2 px-3 sm:px-3.5 py-2 text-xs sm:text-sm font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <UserPlus className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Add Buyer</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={onOpenAddVehicle}
            className="inline-flex items-center gap-1.5 sm:gap-2 px-3 sm:px-3.5 py-2 text-xs sm:text-sm font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Add Car</span>
          </button>
        )}
      </div>
    </header>
  );
}
