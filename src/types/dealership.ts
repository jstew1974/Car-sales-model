export type BodyStyle = 'SUV' | 'Truck' | 'Sedan' | 'Electric SUV' | 'Hybrid SUV' | 'Coupe';
export type FuelType = 'Gasoline' | 'Hybrid' | 'Electric';
export type VehicleCondition = 'New' | 'Used' | 'Certified Pre-Owned';
export type LotAgeStatus = 'fresh' | 'aging' | 'risk';

export interface Vehicle {
  id: string;
  stockNumber: string;
  vin: string;
  year: number;
  make: string;
  model: string;
  trim: string;
  bodyStyle: BodyStyle;
  exteriorColor: string;
  interiorColor: string;
  drivetrain: string;
  transmission: string;
  fuelType: FuelType;
  condition: VehicleCondition;
  price: number;
  dealerCost: number;
  mileage: number;
  daysOnLot: number;
  imageUrl?: string;
}

export interface DealInput {
  vehiclePrice: number;
  dealerCost: number;
  daysOnLot: number;
  downPayment: number;
  tradeInValue: number;
  tradeInPayoff: number;
  apr: number;
  termMonths: number;
  taxRatePercent: number;
  docAndTitleFees: number;
  backendGross: number;
  dailyHoldingCost?: number;
}

export interface DealCalculation {
  taxableAmount: number;
  salesTax: number;
  outTheDoorPrice: number;
  netTradeEquity: number;
  amountFinanced: number;
  monthlyPayment: number;
  totalInterest: number;
  totalOfPayments: number;
  holdingCost: number;
  frontEndGross: number;
  frontEndGrossAfterHold: number;
  backendGross: number;
  totalDealerGross: number;
  grossMarginPercent: number;
}

export interface TermComparisonRow {
  termMonths: number;
  monthlyPayment: number;
  totalInterest: number;
  totalOfPayments: number;
}

export interface SavedPencil {
  id: string;
  createdAt: string;
  vehicleLabel: string;
  vin: string;
  sellingPrice: number;
  downPayment: number;
  tradeInValue: number;
  apr: number;
  termMonths: number;
  monthlyPayment: number;
  outTheDoorPrice: number;
  totalDealerGross: number;
}

export interface Appointment {
  id: string;
  customerName: string;
  contact: string;
  vehicleId?: string;
  vehicleLabel: string;
  dateLabel: string;
  timeLabel: string;
  status: 'Confirmed' | 'Completed' | 'Cancelled';
  source: 'AI BDC' | 'Manual';
  notes?: string;
}

export interface BdcMessage {
  id: string;
  sender: 'buyer' | 'ai';
  text: string;
  timestamp: string;
  matchedVehicleIds?: string[];
  suggestedAppointment?: {
    vehicleId?: string;
    vehicleLabel: string;
    dateLabel: string;
    timeLabel: string;
  };
  bookedAppointmentId?: string;
}

export interface GroundingSource {
  title: string;
  uri: string;
}

export interface LocalMarketIntel {
  salesTaxRate: number;
  docFeeTypical: number;
  areaCode: string;
  nearbyCities: string[];
  topLocalSearchTerms: string[];
  marketNotes: string;
  franchiseBrands?: string[];
  groundingSources?: GroundingSource[];
  lastVerifiedAt?: string;
}

export interface DealerProfile {
  name: string;
  salespersonName?: string;
  websiteUrl: string;
  phone: string;
  streetAddress: string;
  city: string;
  state: string;
  postalCode: string;
  market?: LocalMarketIntel;
}

export type ActiveView = 'inventory' | 'radar' | 'crm' | 'desking' | 'bdc' | 'seo';

export type CrmStage =
  | 'New Lead'
  | 'Contacted'
  | 'Appointment Set'
  | 'Test Drive'
  | 'Desking'
  | 'Closed Won'
  | 'Lost';

export type LeadSource =
  | 'Google Vehicle Listing'
  | 'Organic Search VDP'
  | 'SEO Price-Drop Alert'
  | 'Local Search Chat'
  | 'Showroom Walk-In';

export type LeadTemperature = 'Hot' | 'Warm' | 'Nurture';

export interface LeadActivity {
  id: string;
  type: 'call' | 'sms' | 'email' | 'note' | 'appointment' | 'stage';
  summary: string;
  timestamp: string;
}

export interface FollowUpTask {
  id: string;
  title: string;
  dueLabel: string;
  completed: boolean;
}

export interface SalesLead {
  id: string;
  name: string;
  phone: string;
  email: string;
  city: string;
  preferredChannel: 'Phone' | 'SMS' | 'Email';
  source: LeadSource;
  searchQuery: string;
  searchKeywords: string[];
  searchedAt: string;
  pageViews: number;
  budgetMax: number;
  desiredBodyStyle?: BodyStyle | 'Any';
  desiredFuel?: FuelType | 'Any';
  tradeInSummary?: string;
  estimatedTradeValue?: number;
  stage: CrmStage;
  temperature: LeadTemperature;
  optedIn: boolean;
  notes: string;
  activities: LeadActivity[];
  tasks: FollowUpTask[];
}

export interface VehicleMatch {
  vehicle: Vehicle;
  score: number;
  reasons: string[];
  isAgedBonus: boolean;
}

