import type { DealerProfile, LocalMarketIntel, SalesLead, Vehicle } from '../types/dealership';

export interface MarketPreset {
  id: string;
  label: string;
  city: string;
  state: string;
  postalCode: string;
  sampleDealerName: string;
  sampleStreet: string;
  samplePhone: string;
  sampleWebsite: string;
  market: LocalMarketIntel;
}

export const MARKET_PRESETS: MarketPreset[] = [
  {
    id: 'phoenix-az',
    label: 'Phoenix, AZ',
    city: 'Phoenix',
    state: 'AZ',
    postalCode: '85022',
    sampleDealerName: 'Bell Road Auto Group',
    sampleStreet: '2401 W Bell Rd',
    samplePhone: '(602) 555-0142',
    sampleWebsite: 'https://www.bellroadautogroup.com',
    market: {
      salesTaxRate: 8.6,
      docFeeTypical: 599,
      areaCode: '602',
      nearbyCities: [
        'Phoenix, AZ',
        'Scottsdale, AZ',
        'Tempe, AZ',
        'Glendale, AZ',
        'Peoria, AZ',
        'Mesa, AZ',
        'Chandler, AZ',
        'Paradise Valley, AZ',
      ],
      topLocalSearchTerms: [
        'used trucks Phoenix AZ',
        'certified SUV Bell Road Phoenix',
        'hybrid AWD crossover Scottsdale',
        'used EV under 40k Phoenix AZ',
      ],
      marketNotes:
        'Valley of the Sun buyers prioritize strong A/C, light exterior colors, ceramic tint, and half-ton 4WD trucks or desert-ready SUVs along the Bell Road & Camelback auto corridors. Arizona trade-ins receive a full sales tax credit against the new purchase price.',
      franchiseBrands: [],
    },
  },
  {
    id: 'tempe-az',
    label: 'Tempe, AZ',
    city: 'Tempe',
    state: 'AZ',
    postalCode: '85284',
    sampleDealerName: 'Tempe Autoplex Motors',
    sampleStreet: '7950 S Autoplex Loop',
    samplePhone: '(480) 555-0178',
    sampleWebsite: 'https://www.tempeautoplexmotors.com',
    market: {
      salesTaxRate: 8.1,
      docFeeTypical: 599,
      areaCode: '480',
      nearbyCities: [
        'Tempe, AZ',
        'Chandler, AZ',
        'Mesa, AZ',
        'Phoenix, AZ',
        'Scottsdale, AZ',
        'Gilbert, AZ',
        'Ahwatukee, AZ',
        'Guadalupe, AZ',
      ],
      topLocalSearchTerms: [
        'Tempe Autoplex used SUV',
        'hybrid commuter car Tempe AZ',
        'used Tacoma Chandler AZ',
        'certified Audi Q5 Tempe Scottsdale',
      ],
      marketNotes:
        'East Valley & Tempe Autoplex shoppers compare aggressively across Loop 101 and I-10 stores. High demand for fuel-efficient hybrids (ASU/tech commuters), certified crossovers, and weekend off-road trucks. Emphasize Tempe’s 8.1% tax rate and full AZ trade-in tax credit.',
      franchiseBrands: [],
    },
  },
  {
    id: 'scottsdale-az',
    label: 'Scottsdale, AZ',
    city: 'Scottsdale',
    state: 'AZ',
    postalCode: '85260',
    sampleDealerName: 'Scottsdale Luxury Motors',
    sampleStreet: '18100 N Scottsdale Rd',
    samplePhone: '(480) 555-0196',
    sampleWebsite: 'https://www.scottsdaleluxurymotors.com',
    market: {
      salesTaxRate: 8.05,
      docFeeTypical: 599,
      areaCode: '480',
      nearbyCities: [
        'Scottsdale, AZ',
        'Paradise Valley, AZ',
        'Phoenix, AZ',
        'Tempe, AZ',
        'Fountain Hills, AZ',
        'Cave Creek, AZ',
        'Mesa, AZ',
        'Chandler, AZ',
      ],
      topLocalSearchTerms: [
        'certified Porsche Macan Scottsdale AZ',
        'luxury EV SUV North Scottsdale',
        'used BMW M340i Paradise Valley',
        'Mercedes 4MATIC Scottsdale Rd',
      ],
      marketNotes:
        'North Scottsdale & Kierland corridor buyers skew toward low-mileage CPO luxury SUVs, executive sedans, and flagship EVs with clean Carfax histories. Fast transparent OTD pencils and private appointment handoffs outperform traditional back-and-forth desking.',
      franchiseBrands: [],
    },
  },
  {
    id: 'austin-tx',
    label: 'Austin, TX',
    city: 'Austin',
    state: 'TX',
    postalCode: '78745',
    sampleDealerName: 'Meridian Motor Group',
    sampleStreet: '4820 Congress Ave',
    samplePhone: '(512) 555-0194',
    sampleWebsite: 'https://www.meridianmotorgroup.com',
    market: {
      salesTaxRate: 8.25,
      docFeeTypical: 225,
      areaCode: '512',
      nearbyCities: [
        'Austin, TX',
        'Round Rock, TX',
        'Cedar Park, TX',
        'West Lake Hills, TX',
        'Georgetown, TX',
        'San Marcos, TX',
        'Lakeway, TX',
        'Pflugerville, TX',
      ],
      topLocalSearchTerms: [
        'used luxury SUV Austin TX',
        'hybrid truck Round Rock TX',
        'EV crossover Cedar Park',
        'certified AWD sedan Austin',
      ],
      marketNotes:
        'High-growth Central Texas metro with strong demand for hybrid trucks, luxury AWD crossovers, and EV commuters along the I-35 and MoPac corridors. Texas caps dealer doc fees at $225 and grants full trade-in sales tax credit.',
      franchiseBrands: [],
    },
  },
  {
    id: 'denver-co',
    label: 'Denver, CO',
    city: 'Denver',
    state: 'CO',
    postalCode: '80222',
    sampleDealerName: 'Front Range Auto Collective',
    sampleStreet: '5400 E Evans Ave',
    samplePhone: '(303) 555-0162',
    sampleWebsite: 'https://www.frontrangeautocollective.com',
    market: {
      salesTaxRate: 8.81,
      docFeeTypical: 699,
      areaCode: '303',
      nearbyCities: [
        'Denver, CO',
        'Aurora, CO',
        'Lakewood, CO',
        'Littleton, CO',
        'Boulder, CO',
        'Arvada, CO',
        'Centennial, CO',
        'Highlands Ranch, CO',
      ],
      topLocalSearchTerms: [
        'AWD SUV Denver CO',
        'Toyota Tacoma 4WD Colorado',
        'Rivian R1S Denver snow ready',
        'hybrid AWD crossover Boulder',
      ],
      marketNotes:
        'AWD and 4WD powertrains dominate Front Range search volume year-round. Highlight winter tire condition, ground clearance, Colorado EV incentives, and trade-in tax savings.',
      franchiseBrands: [],
    },
  },
  {
    id: 'miami-fl',
    label: 'Miami, FL',
    city: 'Miami',
    state: 'FL',
    postalCode: '33137',
    sampleDealerName: 'Biscayne Premier Motors',
    sampleStreet: '3850 Biscayne Blvd',
    samplePhone: '(305) 555-0188',
    sampleWebsite: 'https://www.biscaynepremiermotors.com',
    market: {
      salesTaxRate: 7.0,
      docFeeTypical: 899,
      areaCode: '305',
      nearbyCities: [
        'Miami, FL',
        'Coral Gables, FL',
        'Brickell, FL',
        'Doral, FL',
        'Fort Lauderdale, FL',
        'Aventura, FL',
        'Kendall, FL',
        'Boca Raton, FL',
      ],
      topLocalSearchTerms: [
        'certified luxury SUV Miami FL',
        'used Mercedes E-Class Coral Gables',
        'Tesla Model Y South Florida',
        'Porsche Macan Miami inventory',
      ],
      marketNotes:
        'High luxury and lease-return velocity across Miami-Dade and Broward. Buyers expect instant WhatsApp/SMS responses, transparent out-the-door fee breakdowns, and same-day delivery readiness.',
      franchiseBrands: [],
    },
  },
];

const STATE_DEFAULTS: Record<string, { tax: number; docFee: number; areaCode: string }> = {
  AZ: { tax: 8.3, docFee: 599, areaCode: '480' },
  TX: { tax: 6.25, docFee: 225, areaCode: '512' },
  CA: { tax: 8.75, docFee: 85, areaCode: '310' },
  CO: { tax: 8.3, docFee: 699, areaCode: '303' },
  FL: { tax: 7.0, docFee: 899, areaCode: '305' },
  NV: { tax: 8.38, docFee: 499, areaCode: '702' },
  WA: { tax: 10.1, docFee: 200, areaCode: '206' },
  NY: { tax: 8.88, docFee: 175, areaCode: '212' },
  GA: { tax: 7.0, docFee: 699, areaCode: '404' },
  NC: { tax: 3.0, docFee: 699, areaCode: '704' },
  IL: { tax: 8.25, docFee: 358, areaCode: '312' },
  OH: { tax: 7.5, docFee: 250, areaCode: '614' },
};

const CITY_TAX_OVERRIDES: Record<string, { tax: number; areaCode: string; nearby: string[] }> = {
  'phoenix,az': {
    tax: 8.6,
    areaCode: '602',
    nearby: ['Phoenix, AZ', 'Scottsdale, AZ', 'Tempe, AZ', 'Glendale, AZ', 'Peoria, AZ', 'Mesa, AZ', 'Chandler, AZ'],
  },
  'tempe,az': {
    tax: 8.1,
    areaCode: '480',
    nearby: ['Tempe, AZ', 'Chandler, AZ', 'Mesa, AZ', 'Phoenix, AZ', 'Scottsdale, AZ', 'Gilbert, AZ', 'Ahwatukee, AZ'],
  },
  'scottsdale,az': {
    tax: 8.05,
    areaCode: '480',
    nearby: ['Scottsdale, AZ', 'Paradise Valley, AZ', 'Phoenix, AZ', 'Tempe, AZ', 'Fountain Hills, AZ', 'Mesa, AZ'],
  },
  'mesa,az': {
    tax: 8.3,
    areaCode: '480',
    nearby: ['Mesa, AZ', 'Gilbert, AZ', 'Tempe, AZ', 'Chandler, AZ', 'Apache Junction, AZ', 'Scottsdale, AZ'],
  },
  'chandler,az': {
    tax: 7.8,
    areaCode: '480',
    nearby: ['Chandler, AZ', 'Gilbert, AZ', 'Tempe, AZ', 'Mesa, AZ', 'Phoenix, AZ', 'Queen Creek, AZ'],
  },
  'gilbert,az': {
    tax: 7.8,
    areaCode: '480',
    nearby: ['Gilbert, AZ', 'Chandler, AZ', 'Mesa, AZ', 'Tempe, AZ', 'Queen Creek, AZ', 'Phoenix, AZ'],
  },
  'tucson,az': {
    tax: 8.7,
    areaCode: '520',
    nearby: ['Tucson, AZ', 'Oro Valley, AZ', 'Marana, AZ', 'Vail, AZ', 'Sahuarita, AZ'],
  },
  'dallas,tx': {
    tax: 8.25,
    areaCode: '214',
    nearby: ['Dallas, TX', 'Plano, TX', 'Frisco, TX', 'Irving, TX', 'Richardson, TX', 'Arlington, TX'],
  },
  'houston,tx': {
    tax: 8.25,
    areaCode: '713',
    nearby: ['Houston, TX', 'Katy, TX', 'Sugar Land, TX', 'The Woodlands, TX', 'Pearland, TX'],
  },
};

export function findMarketPreset(city: string, state: string): MarketPreset | undefined {
  const c = city.trim().toLowerCase();
  const s = state.trim().toLowerCase();
  return MARKET_PRESETS.find(
    (p) => p.city.toLowerCase() === c && (!s || p.state.toLowerCase() === s)
  );
}

export function getLocalMarketDefaults(city: string, state: string): LocalMarketIntel {
  const preset = findMarketPreset(city, state);
  if (preset) return preset.market;

  const cleanCity = city.trim() || 'Phoenix';
  const cleanState = state.trim().toUpperCase() || 'AZ';
  const key = `${cleanCity.toLowerCase()},${cleanState.toLowerCase()}`;
  const cityOverride = CITY_TAX_OVERRIDES[key];
  const stateFallback = STATE_DEFAULTS[cleanState] ?? { tax: 7.5, docFee: 499, areaCode: '480' };

  return {
    salesTaxRate: cityOverride?.tax ?? stateFallback.tax,
    docFeeTypical: stateFallback.docFee,
    areaCode: cityOverride?.areaCode ?? stateFallback.areaCode,
    nearbyCities: cityOverride?.nearby ?? [`${cleanCity}, ${cleanState}`],
    topLocalSearchTerms: [
      `used SUV ${cleanCity} ${cleanState}`,
      `certified trucks near ${cleanCity}`,
      `hybrid crossover ${cleanCity} ${cleanState}`,
      `best car deals ${cleanCity}`,
    ],
    marketNotes: `Localized market profile for ${cleanCity}, ${cleanState} with estimated ${cityOverride?.tax ?? stateFallback.tax}% combined auto tax and $${stateFallback.docFee} typical doc fee.`,
    franchiseBrands: [],
  };
}

export function getDealerTaxRate(dealer: DealerProfile): number {
  return dealer.market?.salesTaxRate ?? getLocalMarketDefaults(dealer.city, dealer.state).salesTaxRate;
}

export function getDealerDocFee(dealer: DealerProfile): number {
  return dealer.market?.docFeeTypical ?? getLocalMarketDefaults(dealer.city, dealer.state).docFeeTypical;
}

export function inferFranchiseBrandsFromName(dealerName: string): string[] {
  const knownBrands = [
    'Porsche',
    'Ford',
    'BMW',
    'Rivian',
    'Toyota',
    'Audi',
    'Lexus',
    'Honda',
    'Mercedes-Benz',
    'Mercedes',
    'Tesla',
    'Chevrolet',
    'Chevy',
    'Nissan',
    'Subaru',
    'Hyundai',
    'Kia',
    'Jeep',
    'Ram',
    'GMC',
    'Cadillac',
    'Acura',
    'Mazda',
    'Volkswagen',
    'Volvo',
    'Dodge',
    'Chrysler',
  ];
  const lower = dealerName.toLowerCase();
  const found: string[] = [];
  for (const brand of knownBrands) {
    if (lower.includes(brand.toLowerCase())) {
      const canonical =
        brand === 'Chevy' ? 'Chevrolet' : brand === 'Mercedes' ? 'Mercedes-Benz' : brand;
      if (!found.includes(canonical)) found.push(canonical);
    }
  }
  return found;
}

export function isFranchiseBrandMatch(vehicle: Vehicle, dealer: DealerProfile): boolean {
  const brands =
    dealer.market?.franchiseBrands && dealer.market.franchiseBrands.length > 0
      ? dealer.market.franchiseBrands
      : inferFranchiseBrandsFromName(dealer.name);
  if (brands.length === 0) return false;
  return brands.some((b) => b.toLowerCase() === vehicle.make.toLowerCase());
}

function replaceAreaCode(phone: string, newAreaCode: string): string {
  if (!/^\d{3}$/.test(newAreaCode)) return phone;
  return phone.replace(/\(\d{3}\)/, `(${newAreaCode})`);
}

function localizeSearchQuery(query: string, city: string, state: string, dealerName: string, index: number): string {
  // Replace common seed city (+ optional state) references cleanly with "City ST"
  let updated = query.replace(
    /\b(Austin|Phoenix|Tempe|Scottsdale|Denver|Miami|Dallas|Houston|Mesa|Chandler)(?:,?\s+(?:TX|AZ|CO|FL|CA|WA|NV))?\b/gi,
    `${city} ${state}`
  );

  // If the query doesn't mention the city yet, append local intent naturally for geo-SEO realism
  const hasCity = updated.toLowerCase().includes(city.toLowerCase());
  if (!hasCity && index % 2 === 0) {
    updated = `${updated} ${city} ${state}`;
  } else if (!hasCity && index === 3) {
    updated = `${updated} near ${dealerName}`;
  }
  return updated.replace(/\s+/g, ' ').trim();
}

/**
 * Localizes the seeded SEO Buyer Radar leads to match the active dealership's exact
 * city, state, feeder suburbs, and local area code while preserving user-added leads.
 */
export function localizeLeadsForDealer(leads: SalesLead[], dealer: DealerProfile): SalesLead[] {
  const market = dealer.market ?? getLocalMarketDefaults(dealer.city, dealer.state);
  const suburbs =
    market.nearbyCities.length > 0
      ? market.nearbyCities
      : [`${dealer.city}, ${dealer.state}`];

  let seedIdx = 0;
  return leads.map((lead) => {
    // Only re-localize the built-in seed leads (lead-201..lead-209); keep salesman-created leads untouched
    if (!lead.id.startsWith('lead-20')) {
      return lead;
    }

    const assignedCity = suburbs[seedIdx % suburbs.length];
    const cityOnly = assignedCity.split(',')[0].trim() || dealer.city;
    const localizedQuery = localizeSearchQuery(
      lead.searchQuery,
      cityOnly,
      dealer.state,
      dealer.name,
      seedIdx
    );
    seedIdx += 1;

    return {
      ...lead,
      city: assignedCity,
      phone: replaceAreaCode(lead.phone, market.areaCode),
      searchQuery: localizedQuery,
    };
  });
}

export function buildLocalSeoKeywords(dealer: DealerProfile, vehicles: Vehicle[]): string[] {
  const city = dealer.city.trim();
  const state = dealer.state.trim();
  const market = dealer.market ?? getLocalMarketDefaults(city, state);
  const secondaryCity =
    market.nearbyCities.find((c) => !c.toLowerCase().startsWith(city.toLowerCase()))?.split(',')[0] ??
    city;

  const dealerIncludesCity = dealer.name.toLowerCase().includes(city.toLowerCase());
  const dealerKeyword = dealerIncludesCity
    ? `${dealer.name} ${state}`
    : `${dealer.name} ${city} ${state}`;

  const topModels = vehicles.slice(0, 3).map((v) => `${v.make} ${v.model}`);
  const generated = [
    dealerKeyword,
    ...topModels.map((m, i) => `used ${m} ${i === 1 ? secondaryCity : city} ${state}`),
    ...(market.topLocalSearchTerms ?? []),
  ];

  return Array.from(new Set(generated)).slice(0, 6);
}
