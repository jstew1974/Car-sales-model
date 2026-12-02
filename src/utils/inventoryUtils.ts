import type { LotAgeStatus, Vehicle } from '../types/dealership';

export const DAILY_HOLDING_COST = 45; // Industry avg floorplan interest + depreciation drag per day

export function getLotAgeStatus(daysOnLot: number): LotAgeStatus {
  if (daysOnLot >= 60) return 'risk';
  if (daysOnLot >= 31) return 'aging';
  return 'fresh';
}

export function getLotAgeLabel(daysOnLot: number): string {
  const status = getLotAgeStatus(daysOnLot);
  if (status === 'risk') return 'Depreciation Risk';
  if (status === 'aging') return 'Aging';
  return 'Fresh';
}

export function estimateHoldingCost(daysOnLot: number, dailyRate = DAILY_HOLDING_COST): number {
  return Math.max(0, Math.round(daysOnLot * dailyRate));
}

export function estimateOverdueDepreciation(daysOnLot: number, dailyRate = DAILY_HOLDING_COST): number {
  if (daysOnLot < 60) return 0;
  return Math.round((daysOnLot - 30) * dailyRate);
}

export interface InventorySummary {
  totalUnits: number;
  totalLotValue: number;
  avgDaysOnLot: number;
  agingRiskCount: number;
  totalAgingHoldingCost: number;
  avgFrontGrossPotential: number;
}

export function computeInventorySummary(vehicles: Vehicle[]): InventorySummary {
  if (vehicles.length === 0) {
    return {
      totalUnits: 0,
      totalLotValue: 0,
      avgDaysOnLot: 0,
      agingRiskCount: 0,
      totalAgingHoldingCost: 0,
      avgFrontGrossPotential: 0,
    };
  }

  let totalLotValue = 0;
  let totalDays = 0;
  let agingRiskCount = 0;
  let totalAgingHoldingCost = 0;
  let totalPotentialGross = 0;

  for (const v of vehicles) {
    totalLotValue += v.price;
    totalDays += v.daysOnLot;
    totalPotentialGross += v.price - v.dealerCost;
    if (v.daysOnLot >= 60) {
      agingRiskCount += 1;
      totalAgingHoldingCost += estimateHoldingCost(v.daysOnLot);
    }
  }

  return {
    totalUnits: vehicles.length,
    totalLotValue,
    avgDaysOnLot: Math.round(totalDays / vehicles.length),
    agingRiskCount,
    totalAgingHoldingCost,
    avgFrontGrossPotential: Math.round(totalPotentialGross / vehicles.length),
  };
}

export type SortField = 'daysOnLot' | 'price' | 'mileage' | 'year';
export type SortDirection = 'asc' | 'desc';

export function filterAndSortVehicles(
  vehicles: Vehicle[],
  query: string,
  ageFilter: 'all' | LotAgeStatus,
  sortField: SortField,
  sortDirection: SortDirection
): Vehicle[] {
  const normalizedQuery = query.trim().toLowerCase();

  const filtered = vehicles.filter((v) => {
    if (ageFilter !== 'all' && getLotAgeStatus(v.daysOnLot) !== ageFilter) {
      return false;
    }

    if (!normalizedQuery) return true;

    const searchable = [
      v.vin,
      v.stockNumber,
      String(v.year),
      v.make,
      v.model,
      v.trim,
      v.bodyStyle,
      v.exteriorColor,
      v.fuelType,
      v.condition,
    ]
      .join(' ')
      .toLowerCase();

    return normalizedQuery.split(/\s+/).every((term) => searchable.includes(term));
  });

  const multiplier = sortDirection === 'asc' ? 1 : -1;

  return [...filtered].sort((a, b) => {
    const diff = a[sortField] - b[sortField];
    if (diff !== 0) return diff * multiplier;
    return a.make.localeCompare(b.make);
  });
}

export function formatCurrency(amount: number, showSign = false): string {
  const abs = Math.abs(Math.round(amount));
  const formatted = `$${abs.toLocaleString('en-US')}`;
  if (amount < 0) return `-${formatted}`;
  if (showSign && amount > 0) return `+${formatted}`;
  return formatted;
}

export function formatNumber(n: number): string {
  return Math.round(n).toLocaleString('en-US');
}

export function isValidVin(vin: string): boolean {
  return /^[A-HJ-NPR-Z0-9]{17}$/i.test(vin.trim());
}
