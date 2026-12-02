import type { DealerProfile, SalesLead, Vehicle, VehicleMatch } from '../types/dealership';
import { calculateDeal } from './desking';
import { formatCurrency, formatNumber } from './inventoryUtils';

import { getDealerDocFee, getDealerTaxRate } from './marketLocalization';

const STOP_WORDS = new Set([
  'the',
  'for',
  'and',
  'near',
  'me',
  'with',
  'under',
  'below',
  'used',
  'new',
  'car',
  'cars',
  'in',
  'stock',
  'austin',
  'tx',
  'phoenix',
  'tempe',
  'scottsdale',
  'mesa',
  'chandler',
  'gilbert',
  'glendale',
  'az',
  'denver',
  'co',
  'miami',
  'fl',
  'dallas',
  'best',
  'low',
  'miles',
]);

export function extractKeywords(query: string): string[] {
  return Array.from(
    new Set(
      query
        .toLowerCase()
        .replace(/[^a-z0-9\s-]/g, ' ')
        .split(/\s+/)
        .filter((w) => w.length >= 2 && !STOP_WORDS.has(w) && !/^\d{4,6}$/.test(w))
    )
  );
}

/**
 * Matches an active SEO buyer lead against live dealership inventory.
 * Rewards exact make/model keyword matches, budget fit, body style/fuel alignment,
 * and surfaces an aged-lot priority bonus (60+ days) to help salesmen clear aging metal.
 */
export function matchVehiclesForLead(
  lead: SalesLead,
  vehicles: Vehicle[],
  limit = 3
): VehicleMatch[] {
  const queryLower = lead.searchQuery.toLowerCase();
  const keywords = lead.searchKeywords.length > 0
    ? lead.searchKeywords.map((k) => k.toLowerCase())
    : extractKeywords(lead.searchQuery);

  const scored: VehicleMatch[] = vehicles.map((vehicle) => {
    let score = 0;
    const reasons: string[] = [];

    const makeLower = vehicle.make.toLowerCase();
    const modelLower = vehicle.model.toLowerCase();
    const trimLower = vehicle.trim.toLowerCase();
    const bodyLower = vehicle.bodyStyle.toLowerCase();
    const fuelLower = vehicle.fuelType.toLowerCase();
    const colorLower = vehicle.exteriorColor.toLowerCase();

    // 1. Direct make/model search match
    const makeHit = queryLower.includes(makeLower) || keywords.includes(makeLower);
    const modelHit =
      queryLower.includes(modelLower) ||
      keywords.some((k) => modelLower.includes(k) && k.length >= 2);

    if (makeHit) {
      score += 32;
      reasons.push(`Make match (${vehicle.make})`);
    }
    if (modelHit) {
      score += 36;
      reasons.push(`Model match (${vehicle.model})`);
    }
    if (keywords.some((k) => trimLower.includes(k) && k.length >= 3)) {
      score += 10;
      reasons.push(`Trim keyword (${vehicle.trim})`);
    }
    if (keywords.some((k) => colorLower.includes(k) && k.length >= 4)) {
      score += 6;
      reasons.push(`Color (${vehicle.exteriorColor})`);
    }

    // 2. Body style & fuel match
    if (
      lead.desiredBodyStyle &&
      lead.desiredBodyStyle !== 'Any' &&
      (vehicle.bodyStyle === lead.desiredBodyStyle ||
        (lead.desiredBodyStyle === 'SUV' && bodyLower.includes('suv')))
    ) {
      score += 16;
      reasons.push(`Body style (${vehicle.bodyStyle})`);
    } else if (
      (keywords.includes('suv') && bodyLower.includes('suv')) ||
      (keywords.includes('truck') && bodyLower === 'truck') ||
      (keywords.includes('sedan') && bodyLower === 'sedan')
    ) {
      score += 14;
      reasons.push(`Body style (${vehicle.bodyStyle})`);
    }

    if (
      (lead.desiredFuel && lead.desiredFuel !== 'Any' && vehicle.fuelType === lead.desiredFuel) ||
      keywords.includes(fuelLower)
    ) {
      score += 12;
      reasons.push(`${vehicle.fuelType} powertrain`);
    }

    // 3. Budget fit
    if (lead.budgetMax > 0) {
      if (vehicle.price <= lead.budgetMax) {
        score += 18;
        reasons.push(`Within ${formatCurrency(lead.budgetMax)} budget`);
      } else if (vehicle.price <= lead.budgetMax * 1.07) {
        score += 6;
        reasons.push('Near budget (negotiable)');
      } else {
        score -= 22;
      }
    }

    // 4. Aged inventory priority boost (helps salesmen sell 60+ day vehicles)
    const isAgedBonus = vehicle.daysOnLot >= 60;
    if (isAgedBonus && score >= 25) {
      score += 8;
      reasons.push(`Aged-lot priority (${vehicle.daysOnLot}d)`);
    }

    const clampedScore = Math.max(0, Math.min(99, score));
    return {
      vehicle,
      score: clampedScore,
      reasons: reasons.slice(0, 4),
      isAgedBonus,
    };
  });

  return scored
    .filter((m) => m.score >= 25)
    .sort((a, b) => b.score - a.score || b.vehicle.daysOnLot - a.vehicle.daysOnLot)
    .slice(0, limit);
}

/**
 * Reverse match: given a specific vehicle on the lot, find all active shoppers
 * whose SEO search intent and budget match it.
 */
export function findMatchingLeadsForVehicle(
  vehicle: Vehicle,
  leads: SalesLead[]
): { lead: SalesLead; score: number; reasons: string[] }[] {
  const results: { lead: SalesLead; score: number; reasons: string[] }[] = [];

  for (const lead of leads) {
    if (lead.stage === 'Closed Won' || lead.stage === 'Lost') continue;
    const matches = matchVehiclesForLead(lead, [vehicle], 1);
    if (matches.length > 0 && matches[0].score >= 35) {
      results.push({
        lead,
        score: matches[0].score,
        reasons: matches[0].reasons,
      });
    }
  }

  return results.sort((a, b) => b.score - a.score);
}

export interface SeoKeywordInsight {
  keyword: string;
  searcherCount: number;
  matchingStockCount: number;
  status: 'Matched' | 'High Demand' | 'Inventory Gap';
}

export function buildSeoDemandInsights(
  leads: SalesLead[],
  vehicles: Vehicle[]
): SeoKeywordInsight[] {
  const counts = new Map<string, number>();

  for (const lead of leads) {
    if (lead.stage === 'Closed Won' || lead.stage === 'Lost') continue;
    const uniqueKw = new Set(lead.searchKeywords.map((k) => k.toLowerCase()));
    for (const kw of uniqueKw) {
      if (kw.length < 3 || kw === 'awd' || kw === '4wd') continue;
      counts.set(kw, (counts.get(kw) ?? 0) + 1);
    }
  }

  const insights: SeoKeywordInsight[] = [];
  for (const [keyword, searcherCount] of counts.entries()) {
    const matchingStockCount = vehicles.filter((v) =>
      `${v.make} ${v.model} ${v.trim} ${v.bodyStyle} ${v.fuelType} ${v.condition} ${v.exteriorColor}`
        .toLowerCase()
        .includes(keyword)
    ).length;

    let status: SeoKeywordInsight['status'] = 'Matched';
    if (matchingStockCount === 0) status = 'Inventory Gap';
    else if (searcherCount >= 2) status = 'High Demand';

    insights.push({
      keyword,
      searcherCount,
      matchingStockCount,
      status,
    });
  }

  return insights
    .sort((a, b) => b.searcherCount - a.searcherCount || a.matchingStockCount - b.matchingStockCount)
    .slice(0, 8);
}

export interface OutreachTemplates {
  sms: string;
  emailSubject: string;
  emailBody: string;
  callScript: string;
}

export function generateOutreachTemplates(
  lead: SalesLead,
  matchedVehicle: Vehicle | undefined,
  dealer: DealerProfile
): OutreachTemplates {
  const firstName = lead.name.split(' ')[0] || lead.name;
  const repName = dealer.salespersonName?.trim() || 'your sales specialist';
  const repSignature = dealer.salespersonName?.trim() || 'Sales Specialist';
  const localTax = getDealerTaxRate(dealer);
  const localDoc = getDealerDocFee(dealer);
  const storeLocation = `${dealer.city}, ${dealer.state}`;

  if (!matchedVehicle) {
    return {
      sms: `Hi ${firstName}, this is ${repName} at ${dealer.name} in ${storeLocation}. Saw your search for "${lead.searchQuery}" — we have fresh arrivals coming in around ${formatCurrency(lead.budgetMax)}. Are you open to a quick 2-minute call today?`,
      emailSubject: `Your vehicle search at ${dealer.name} (${storeLocation})`,
      emailBody: `Hi ${firstName},\n\nThanks for connecting with ${dealer.name} in ${storeLocation} regarding "${lead.searchQuery}". I'd love to send you a curated list of in-stock options under ${formatCurrency(lead.budgetMax)} along with transparent ${storeLocation} out-the-door pricing.\n\nWhat time works best for a quick chat?\n\nBest,\n${repSignature} · ${dealer.name}\n${dealer.streetAddress}, ${storeLocation} ${dealer.postalCode}\n${dealer.phone}`,
      callScript: `Opening: "Hi ${firstName}, this is ${repName} calling from ${dealer.name} here in ${storeLocation} regarding your recent search for '${lead.searchQuery}'. I checked our lot and wanted to verify your must-have features and budget around ${formatCurrency(lead.budgetMax)} so I can pull the right keys for you."`,
    };
  }

  const vehicleName = `${matchedVehicle.year} ${matchedVehicle.make} ${matchedVehicle.model} ${matchedVehicle.trim}`;
  const estDown = Math.round(matchedVehicle.price * 0.1);
  const tradeVal = lead.estimatedTradeValue ?? 0;
  const deal = calculateDeal({
    vehiclePrice: matchedVehicle.price,
    dealerCost: matchedVehicle.dealerCost,
    daysOnLot: matchedVehicle.daysOnLot,
    downPayment: estDown,
    tradeInValue: tradeVal,
    tradeInPayoff: 0,
    apr: 6.49,
    termMonths: 60,
    taxRatePercent: localTax,
    docAndTitleFees: localDoc,
    backendGross: 0,
  });

  const tradeLine = lead.tradeInSummary
    ? ` Factoring in your ${lead.tradeInSummary} (~${formatCurrency(tradeVal)} est. ${dealer.state} trade credit),`
    : '';

  const agedNote =
    matchedVehicle.daysOnLot >= 60
      ? ` Because this unit has been on our lot ${matchedVehicle.daysOnLot} days, my manager at ${dealer.name} approved priority pricing flexibility.`
      : '';

  return {
    sms: `Hi ${firstName}, this is ${repName} at ${dealer.name} (${storeLocation}). The ${vehicleName} (${formatNumber(matchedVehicle.mileage)} mi) matching your search is in stock at ${formatCurrency(matchedVehicle.price)} (~${formatCurrency(deal.monthlyPayment)}/mo est.).${agedNote} Want me to pull the keys for a quick test drive today or tomorrow?`,
    emailSubject: `In Stock in ${storeLocation}: ${vehicleName} (${formatCurrency(matchedVehicle.price)}) — ${dealer.name}`,
    emailBody: `Hi ${firstName},\n\nI saw you were searching for "${lead.searchQuery}" and confirmed our ${vehicleName} (Stock #${matchedVehicle.stockNumber}, VIN ${matchedVehicle.vin}) is available on our ${storeLocation} lot right now.\n\nQuick Snapshot (${dealer.city} ${localTax}% Est. Tax):\n• Asking Price: ${formatCurrency(matchedVehicle.price)}\n• Mileage: ${formatNumber(matchedVehicle.mileage)} miles (${matchedVehicle.exteriorColor})\n• Est. Out-The-Door: ${formatCurrency(deal.outTheDoorPrice)} | ~${formatCurrency(deal.monthlyPayment)}/mo (60 mos @ 6.49% APR with ${formatCurrency(estDown)} down)\n\n${tradeLine ? tradeLine.trim() + ` your ${dealer.state} sales tax savings drop the OTD even further.\n\n` : ''}Reply with a time that works and I'll have the vehicle parked out front at ${dealer.streetAddress} with a printed OTD sheet ready.\n\nBest regards,\n${repSignature} · ${dealer.name}\n${dealer.streetAddress}, ${storeLocation} ${dealer.postalCode}\n${dealer.phone}`,
    callScript: `1. Hook: "Hi ${firstName}, this is ${repName} calling from ${dealer.name} in ${storeLocation} — I saw your inquiry from your search for '${lead.searchQuery}'. Good news: our ${vehicleName} in ${matchedVehicle.exteriorColor} with ${formatNumber(matchedVehicle.mileage)} miles is physically here on our ${dealer.city} lot."\n2. Value: "We have it listed at ${formatCurrency(matchedVehicle.price)}, which works out to roughly ${formatCurrency(deal.monthlyPayment)}/mo over 60 months with ${localTax}% ${dealer.city} tax.${tradeLine}${agedNote}"\n3. Close for Appointment: "I have a 2:00 PM or 4:30 PM VIP slot open tomorrow at ${dealer.streetAddress} — which works better to come drive it and get a firm appraisal?"`,
  };
}
