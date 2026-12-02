import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpDown,
  Calculator,
  Code2,
  MessageSquareText,
  Search,
  Upload,
} from 'lucide-react';
import type { DealerProfile, LotAgeStatus, SalesLead, Vehicle } from '../types/dealership';
import {
  computeInventorySummary,
  estimateHoldingCost,
  filterAndSortVehicles,
  formatCurrency,
  formatNumber,
  getLotAgeLabel,
  getLotAgeStatus,
  type SortDirection,
  type SortField,
} from '../utils/inventoryUtils';
import { findMatchingLeadsForVehicle } from '../utils/leadMatcher';
import { isFranchiseBrandMatch } from '../utils/marketLocalization';
import { VehicleThumb } from './VehicleThumb';

interface InventoryViewProps {
  vehicles: Vehicle[];
  leads: SalesLead[];
  dealer: DealerProfile;
  onDeskVehicle: (vehicleId: string) => void;
  onOpenSchema: (vehicle: Vehicle) => void;
  onAskBdcAboutVehicle: (vehicle: Vehicle) => void;
  onViewMatchingBuyers: (vehicleId: string) => void;
  onOpenAddVehicle: () => void;
  onOpenDataTools: () => void;
}

export function InventoryView({
  vehicles,
  leads,
  dealer,
  onDeskVehicle,
  onOpenSchema,
  onAskBdcAboutVehicle,
  onViewMatchingBuyers,
  onOpenAddVehicle,
  onOpenDataTools,
}: InventoryViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [ageFilter, setAgeFilter] = useState<'all' | LotAgeStatus>('all');
  const [sortField, setSortField] = useState<SortField>('daysOnLot');
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc');

  const summary = useMemo(() => computeInventorySummary(vehicles), [vehicles]);

  const filteredVehicles = useMemo(
    () => filterAndSortVehicles(vehicles, searchQuery, ageFilter, sortField, sortDirection),
    [vehicles, searchQuery, ageFilter, sortField, sortDirection]
  );

  const toggleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDirection(field === 'daysOnLot' ? 'desc' : 'asc');
    }
  };

  const resetFilters = () => {
    setSearchQuery('');
    setAgeFilter('all');
  };

  const ageTabs: { id: 'all' | LotAgeStatus; label: string }[] = [
    { id: 'all', label: `All (${vehicles.length})` },
    { id: 'fresh', label: 'Fresh (0–30d)' },
    { id: 'aging', label: 'Aging (31–59d)' },
    { id: 'risk', label: `Depreciation Risk (${summary.agingRiskCount})` },
  ];

  return (
    <div className="space-y-6">
      {/* 4-column hairline-divided KPI Strip */}
      <section
        aria-label="Inventory summary metrics"
        className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 bg-white border border-slate-200 rounded-xl divide-y sm:divide-y-0 sm:divide-x divide-slate-200"
      >
        <div className="p-5">
          <p className="text-xs font-medium text-slate-500">Active Lot Units</p>
          <p className="mt-1.5 font-display text-2xl font-bold text-slate-900 tabular-nums">
            {summary.totalUnits}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            Avg. front gross potential {formatCurrency(summary.avgFrontGrossPotential)}
          </p>
        </div>

        <div className="p-5">
          <p className="text-xs font-medium text-slate-500">Total Retail Inventory</p>
          <p className="mt-1.5 font-display text-2xl font-bold text-slate-900 tabular-nums">
            {formatCurrency(summary.totalLotValue)}
          </p>
          <p className="mt-1 text-xs text-slate-500">Active showroom asking basis</p>
        </div>

        <div className="p-5">
          <p className="text-xs font-medium text-slate-500">Average Days on Lot</p>
          <p className="mt-1.5 font-display text-2xl font-bold text-slate-900 tabular-nums">
            {summary.avgDaysOnLot} days
          </p>
          <p className="mt-1 text-xs text-slate-500">Benchmark turn target: 35 days</p>
        </div>

        <div className="p-5">
          <p className="text-xs font-medium text-slate-500">60+ Day Depreciation Alert</p>
          <p className="mt-1.5 font-display text-2xl font-bold text-red-700 tabular-nums">
            {summary.agingRiskCount} {summary.agingRiskCount === 1 ? 'unit' : 'units'}
          </p>
          <p className="mt-1 text-xs text-red-700 tabular-nums">
            {formatCurrency(summary.totalAgingHoldingCost)} accrued hold cost ($45/day)
          </p>
        </div>
      </section>

      {/* Actionable Depreciation Warning Notice when aged units exist */}
      {summary.agingRiskCount > 0 && ageFilter !== 'risk' && (
        <div
          role="region"
          aria-label="Aging inventory depreciation warning"
          className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-red-50/70 border border-red-200 rounded-xl px-5 py-3.5"
        >
          <div className="flex items-start sm:items-center gap-3">
            <AlertTriangle className="w-5 h-5 text-red-700 shrink-0 mt-0.5 sm:mt-0" aria-hidden="true" />
            <p className="text-sm text-slate-800">
              <strong className="font-semibold text-red-800">
                Depreciation warning: {summary.agingRiskCount} vehicles have exceeded 60 days on lot
              </strong>{' '}
              — accumulating an estimated{' '}
              <span className="font-mono font-semibold text-red-800 tabular-nums">
                {formatCurrency(summary.totalAgingHoldingCost)}
              </span>{' '}
              in floorplan interest and market depreciation.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setAgeFilter('risk')}
            className="text-xs font-semibold text-red-800 underline underline-offset-4 hover:text-red-950 whitespace-nowrap shrink-0 self-start sm:self-center cursor-pointer"
          >
            Review 60+ day units
          </button>
        </div>
      )}

      {/* Main Inventory Table Surface */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 flex-1">
            <div className="relative flex-1 max-w-md">
              <label htmlFor="inventory-search" className="sr-only">
                Search inventory by VIN, year, make, model, or stock number
              </label>
              <Search
                className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="inventory-search"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search VIN, year, make, model, stock #..."
                className="w-full pl-10 pr-4 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700"
              />
            </div>
            <button
              type="button"
              onClick={onOpenDataTools}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 self-start sm:self-center cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5 text-blue-700" aria-hidden="true" />
              <span>Import CSV</span>
            </button>
          </div>

          <div
            role="tablist"
            aria-label="Filter vehicles by days on lot"
            className="grid grid-cols-2 sm:inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg"
          >
            {ageTabs.map((tab) => {
              const active = ageFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setAgeFilter(tab.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 text-center cursor-pointer ${
                    active
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {filteredVehicles.length === 0 ? (
          <div className="py-16 px-6 text-center">
            <p className="font-display text-base font-semibold text-slate-900">
              No vehicles match your current filters
            </p>
            <p className="mt-1 text-sm text-slate-500">
              Clear your search terms or age filter to inspect all {vehicles.length} units on the lot.
            </p>
            <div className="mt-5 flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={resetFilters}
                className="px-4 py-2 text-sm font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors cursor-pointer"
              >
                Reset Filters
              </button>
              <button
                type="button"
                onClick={onOpenAddVehicle}
                className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer"
              >
                Add New Unit
              </button>
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-600">
                  <th scope="col" className="py-3 pl-4 pr-2">
                    <button
                      type="button"
                      onClick={() => toggleSort('year')}
                      className="inline-flex items-center gap-1 hover:text-slate-900 cursor-pointer"
                    >
                      Vehicle
                      <ArrowUpDown className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                    </button>
                  </th>
                  <th scope="col" className="py-3 px-2">
                    VIN
                  </th>
                  <th scope="col" className="py-3 px-2 text-right">
                    <button
                      type="button"
                      onClick={() => toggleSort('price')}
                      className="inline-flex items-center gap-1 hover:text-slate-900 cursor-pointer ml-auto"
                    >
                      Price
                      <ArrowUpDown className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                    </button>
                  </th>
                  <th scope="col" className="py-3 px-2 text-right">
                    <button
                      type="button"
                      onClick={() => toggleSort('mileage')}
                      className="inline-flex items-center gap-1 hover:text-slate-900 cursor-pointer ml-auto"
                    >
                      Mileage
                      <ArrowUpDown className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                    </button>
                  </th>
                  <th scope="col" className="py-3 px-2">
                    <button
                      type="button"
                      onClick={() => toggleSort('daysOnLot')}
                      className="inline-flex items-center gap-1 hover:text-slate-900 cursor-pointer"
                    >
                      Days on Lot
                      <ArrowUpDown className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                    </button>
                  </th>
                  <th scope="col" className="py-3 pl-2 pr-4 text-right">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredVehicles.map((vehicle) => {
                  const ageStatus = getLotAgeStatus(vehicle.daysOnLot);
                  const ageLabel = getLotAgeLabel(vehicle.daysOnLot);
                  const holdCost = estimateHoldingCost(vehicle.daysOnLot);
                  const frontSpread = vehicle.price - vehicle.dealerCost;
                  const vehicleTitle = `${vehicle.year} ${vehicle.make} ${vehicle.model}`;
                  const buyerMatches = findMatchingLeadsForVehicle(vehicle, leads);
                  const franchiseMatch = isFranchiseBrandMatch(vehicle, dealer);

                  return (
                    <tr
                      key={vehicle.id}
                      className="hover:bg-slate-50/80 transition-colors group"
                    >
                      <td className="py-3 pl-4 pr-2 max-w-[270px]">
                        <div className="flex items-center gap-3 min-w-0">
                          <VehicleThumb vehicle={vehicle} size="sm" />
                          <div className="min-w-0">
                            <p className="font-semibold text-slate-900 truncate" title={`${vehicleTitle} ${vehicle.trim}`}>
                              {vehicleTitle}{' '}
                              <span className="font-normal text-slate-600">{vehicle.trim}</span>
                            </p>
                            <p className="text-xs text-slate-500 mt-0.5 truncate">
                              {vehicle.stockNumber} · {vehicle.exteriorColor} · {vehicle.fuelType}
                              {franchiseMatch && (
                                <span className="text-emerald-700 font-semibold"> · Franchise</span>
                              )}
                            </p>
                            {buyerMatches.length > 0 && (
                              <button
                                type="button"
                                onClick={() => onViewMatchingBuyers(vehicle.id)}
                                className="mt-0.5 block text-[11px] font-semibold text-blue-700 hover:underline cursor-pointer"
                              >
                                {buyerMatches.length}{' '}
                                {buyerMatches.length === 1 ? 'buyer' : 'buyers'} searching
                              </button>
                            )}
                          </div>
                        </div>
                      </td>

                      <td className="py-3 px-2 font-mono text-[11px] text-slate-600 tabular-nums whitespace-nowrap">
                        {vehicle.vin}
                      </td>

                      <td className="py-3 px-2 text-right whitespace-nowrap">
                        <p className="font-mono font-semibold text-slate-900 tabular-nums">
                          {formatCurrency(vehicle.price)}
                        </p>
                        <p className="text-[11px] text-slate-500 font-mono tabular-nums mt-0.5">
                          +{formatCurrency(frontSpread)} spread
                        </p>
                      </td>

                      <td className="py-3 px-2 text-right font-mono text-xs text-slate-700 tabular-nums whitespace-nowrap">
                        {formatNumber(vehicle.mileage)} mi
                      </td>

                      <td className="py-3 px-2 whitespace-nowrap">
                        {ageStatus === 'risk' ? (
                          <div>
                            <div className="inline-flex items-center gap-1 text-red-700 font-semibold text-xs">
                              <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                              <span className="font-mono tabular-nums">{vehicle.daysOnLot}d</span>
                              <span aria-hidden="true">·</span>
                              <span>60d+ Risk</span>
                            </div>
                            <p className="text-[11px] text-red-700/90 font-mono tabular-nums mt-0.5">
                              -{formatCurrency(holdCost)} hold drag
                            </p>
                          </div>
                        ) : ageStatus === 'aging' ? (
                          <div>
                            <div className="text-amber-700 font-semibold text-xs">
                              <span className="font-mono tabular-nums">{vehicle.daysOnLot}d</span>
                              <span className="mx-1 text-amber-400" aria-hidden="true">
                                ·
                              </span>
                              <span>{ageLabel}</span>
                            </div>
                            <p className="text-[11px] text-slate-500 font-mono tabular-nums mt-0.5">
                              -{formatCurrency(holdCost)} hold cost
                            </p>
                          </div>
                        ) : (
                          <div>
                            <div className="text-emerald-700 font-semibold text-xs">
                              <span className="font-mono tabular-nums">{vehicle.daysOnLot}d</span>
                              <span className="mx-1 text-emerald-300" aria-hidden="true">
                                ·
                              </span>
                              <span>{ageLabel}</span>
                            </div>
                            <p className="text-[11px] text-slate-500 mt-0.5">Healthy turn</p>
                          </div>
                        )}
                      </td>

                      <td className="py-3 pl-2 pr-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onDeskVehicle(vehicle.id)}
                            aria-label={`Calculate payment for ${vehicleTitle}`}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-white bg-blue-700 rounded-md hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            <Calculator className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Payment</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onOpenSchema(vehicle)}
                            aria-label={`Google SEO code for ${vehicleTitle}`}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            <Code2 className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>SEO</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onAskBdcAboutVehicle(vehicle)}
                            aria-label={`Test AI Chat for ${vehicleTitle}`}
                            className="inline-flex items-center justify-center p-1.5 text-slate-600 hover:text-blue-700 hover:bg-blue-50 rounded-md transition-colors shrink-0 cursor-pointer"
                            title="Test in 24/7 AI Chat"
                          >
                            <MessageSquareText className="w-4 h-4" aria-hidden="true" />
                            <span className="sr-only">AI Chat</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
