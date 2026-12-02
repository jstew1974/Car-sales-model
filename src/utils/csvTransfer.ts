import type {
  BodyStyle,
  FuelType,
  SalesLead,
  Vehicle,
  VehicleCondition,
} from '../types/dealership';

function escapeCsvCell(value: string | number | undefined | null): string {
  const str = value == null ? '' : String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function parseCsvRows(csvText: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;

  const text = csvText.replace(/^\uFEFF/, '');

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const next = text[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(cell.trim());
      cell = '';
    } else if (ch === '\r' && next === '\n') {
      row.push(cell.trim());
      if (row.some((c) => c.length > 0)) rows.push(row);
      row = [];
      cell = '';
      i++;
    } else if (ch === '\n' || ch === '\r') {
      row.push(cell.trim());
      if (row.some((c) => c.length > 0)) rows.push(row);
      row = [];
      cell = '';
    } else {
      cell += ch;
    }
  }

  row.push(cell.trim());
  if (row.some((c) => c.length > 0)) rows.push(row);

  return rows;
}

function normalizeHeader(header: string): string {
  return header.toLowerCase().replace(/[^a-z0-9]/g, '');
}

function parseMoney(raw: string): number {
  const cleaned = raw.replace(/[$,\s]/g, '');
  const n = Number(cleaned);
  return Number.isFinite(n) ? Math.max(0, Math.round(n)) : NaN;
}

function normalizeBodyStyle(raw: string): BodyStyle {
  const lower = raw.toLowerCase();
  if (lower.includes('truck') || lower.includes('pickup')) return 'Truck';
  if (lower.includes('sedan')) return 'Sedan';
  if (lower.includes('coupe')) return 'Coupe';
  if (lower.includes('electric')) return 'Electric SUV';
  if (lower.includes('hybrid')) return 'Hybrid SUV';
  return 'SUV';
}

function normalizeFuelType(raw: string): FuelType {
  const lower = raw.toLowerCase();
  if (lower.includes('elec') || lower === 'ev') return 'Electric';
  if (lower.includes('hybrid') || lower.includes('phev')) return 'Hybrid';
  return 'Gasoline';
}

function normalizeCondition(raw: string, mileage: number): VehicleCondition {
  const lower = raw.toLowerCase();
  if (lower.includes('new')) return 'New';
  if (lower.includes('cert') || lower === 'cpo') return 'Certified Pre-Owned';
  if (lower.includes('used')) return 'Used';
  return mileage <= 250 ? 'New' : 'Used';
}

function buildFallbackVin(seed: number): string {
  const chars = 'ABCDEFGHJKLMNPRSTUVWXYZ0123456789';
  let suffix = '';
  let n = Math.abs(seed) + 104729;
  for (let i = 0; i < 6; i++) {
    suffix = chars[n % chars.length] + suffix;
    n = Math.floor(n / chars.length) + i * 7 + 3;
  }
  return `1MADESK2026${suffix}`;
}

export interface CsvImportResult {
  vehicles: Vehicle[];
  errors: string[];
}

export function parseInventoryCsv(csvText: string): CsvImportResult {
  const rows = parseCsvRows(csvText);
  if (rows.length < 2) {
    return {
      vehicles: [],
      errors: ['CSV must include a header row and at least one vehicle row.'],
    };
  }

  const headers = rows[0].map(normalizeHeader);
  const col = (aliases: string[]): number =>
    headers.findIndex((h) => aliases.includes(h));

  const yearIdx = col(['year', 'modelyear', 'yr']);
  const makeIdx = col(['make', 'brand']);
  const modelIdx = col(['model']);
  const trimIdx = col(['trim', 'series', 'edition']);
  const priceIdx = col(['price', 'askingprice', 'listprice', 'sellingprice', 'retail']);
  const costIdx = col(['cost', 'dealercost', 'acv', 'invoice']);
  const mileageIdx = col(['mileage', 'miles', 'odometer']);
  const daysIdx = col(['daysonlot', 'days', 'age', 'lotdays']);
  const vinIdx = col(['vin']);
  const stockIdx = col(['stock', 'stocknumber', 'stockno', 'stockid']);
  const colorIdx = col(['color', 'exteriorcolor', 'extcolor']);
  const bodyIdx = col(['bodystyle', 'body', 'type', 'category']);
  const fuelIdx = col(['fuel', 'fueltype']);
  const conditionIdx = col(['condition', 'status']);

  if (yearIdx === -1 || makeIdx === -1 || modelIdx === -1 || priceIdx === -1) {
    return {
      vehicles: [],
      errors: [
        'Missing required columns. Your CSV must include Year, Make, Model, and Price headers.',
      ],
    };
  }

  const vehicles: Vehicle[] = [];
  const errors: string[] = [];
  const baseStamp = Date.now();

  for (let r = 1; r < rows.length; r++) {
    const cells = rows[r];
    const read = (idx: number) => (idx >= 0 ? (cells[idx] ?? '').trim() : '');

    const year = Number(read(yearIdx));
    const make = read(makeIdx);
    const model = read(modelIdx);
    const price = parseMoney(read(priceIdx));

    if (!Number.isFinite(year) || year < 1990 || year > 2028) {
      errors.push(`Row ${r + 1}: Invalid year "${read(yearIdx)}".`);
      continue;
    }
    if (!make || !model) {
      errors.push(`Row ${r + 1}: Missing make or model.`);
      continue;
    }
    if (!Number.isFinite(price) || price <= 0) {
      errors.push(`Row ${r + 1}: Invalid price "${read(priceIdx)}".`);
      continue;
    }

    const parsedCost = parseMoney(read(costIdx));
    const dealerCost =
      Number.isFinite(parsedCost) && parsedCost > 0
        ? parsedCost
        : Math.round(price * 0.89);

    const parsedMileage = parseMoney(read(mileageIdx));
    const mileage = Number.isFinite(parsedMileage) ? parsedMileage : 15000;

    const parsedDays = Number(read(daysIdx));
    const daysOnLot = Number.isFinite(parsedDays) && parsedDays >= 0 ? Math.round(parsedDays) : 14;

    const rawVin = read(vinIdx).toUpperCase().replace(/[^A-HJ-NPR-Z0-9]/g, '');
    const vin = rawVin.length === 17 ? rawVin : buildFallbackVin(baseStamp + r);
    const stockNumber = read(stockIdx) || `CSV-${String(100 + r)}`;
    const trim = read(trimIdx) || 'Base';
    const exteriorColor = read(colorIdx) || 'Silver';
    const bodyStyle = normalizeBodyStyle(read(bodyIdx));
    const fuelType = normalizeFuelType(read(fuelIdx));
    const condition = normalizeCondition(read(conditionIdx), mileage);

    vehicles.push({
      id: `veh-csv-${baseStamp}-${r}`,
      stockNumber,
      vin,
      year,
      make,
      model,
      trim,
      bodyStyle,
      exteriorColor,
      interiorColor: 'Black',
      drivetrain: bodyStyle === 'Truck' ? '4WD' : 'AWD',
      transmission: fuelType === 'Electric' ? '1-Speed Automatic' : 'Automatic',
      fuelType,
      condition,
      price,
      dealerCost,
      mileage,
      daysOnLot,
    });
  }

  return { vehicles, errors };
}

export function getInventoryCsvTemplate(): string {
  const rows = [
    [
      'Year',
      'Make',
      'Model',
      'Trim',
      'Price',
      'DealerCost',
      'Mileage',
      'DaysOnLot',
      'VIN',
      'StockNumber',
      'ExteriorColor',
      'BodyStyle',
      'FuelType',
      'Condition',
    ],
    [
      '2024',
      'Honda',
      'CR-V',
      'EX-L AWD',
      '34900',
      '31200',
      '11400',
      '18',
      '2HKRS4H74RH412891',
      'H24-101',
      'Platinum White',
      'SUV',
      'Gasoline',
      'Certified Pre-Owned',
    ],
    [
      '2023',
      'Toyota',
      'Tacoma',
      'TRD Off-Road 4x4',
      '39800',
      '35600',
      '19200',
      '64',
      '3TMCZ5AN7PM582904',
      'T23-204',
      'Magnetic Gray',
      'Truck',
      'Gasoline',
      'Used',
    ],
  ];
  return rows.map((r) => r.map(escapeCsvCell).join(',')).join('\n');
}

export function serializeInventoryToCsv(vehicles: Vehicle[]): string {
  const header = [
    'StockNumber',
    'VIN',
    'Year',
    'Make',
    'Model',
    'Trim',
    'Price',
    'DealerCost',
    'Mileage',
    'DaysOnLot',
    'ExteriorColor',
    'BodyStyle',
    'FuelType',
    'Condition',
  ];

  const lines = [
    header.join(','),
    ...vehicles.map((v) =>
      [
        v.stockNumber,
        v.vin,
        v.year,
        v.make,
        v.model,
        v.trim,
        v.price,
        v.dealerCost,
        v.mileage,
        v.daysOnLot,
        v.exteriorColor,
        v.bodyStyle,
        v.fuelType,
        v.condition,
      ]
        .map(escapeCsvCell)
        .join(',')
    ),
  ];

  return lines.join('\n');
}

export function serializeLeadsToCsv(leads: SalesLead[]): string {
  const header = [
    'Name',
    'Phone',
    'Email',
    'City',
    'Stage',
    'Priority',
    'BudgetMax',
    'SearchQuery',
    'TradeIn',
    'PreferredContact',
    'Source',
  ];

  const lines = [
    header.join(','),
    ...leads.map((l) =>
      [
        l.name,
        l.phone,
        l.email,
        l.city,
        l.stage,
        l.temperature,
        l.budgetMax,
        l.searchQuery,
        l.tradeInSummary ?? '',
        l.preferredChannel,
        l.source,
      ]
        .map(escapeCsvCell)
        .join(',')
    ),
  ];

  return lines.join('\n');
}

export function buildQuickContactLinks(
  lead: Pick<SalesLead, 'phone' | 'email'>,
  smsBody: string,
  emailSubject: string,
  emailBody: string
): { telHref: string; smsHref: string; mailtoHref: string } {
  const digits = lead.phone.replace(/[^\d+]/g, '');
  const safePhone = digits || lead.phone;
  return {
    telHref: `tel:${safePhone}`,
    smsHref: `sms:${safePhone}?&body=${encodeURIComponent(smsBody)}`,
    mailtoHref: `mailto:${lead.email}?subject=${encodeURIComponent(
      emailSubject
    )}&body=${encodeURIComponent(emailBody)}`,
  };
}
