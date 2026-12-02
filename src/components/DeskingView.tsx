import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookmarkCheck,
  Check,
  Code2,
  Copy,
  Eye,
  EyeOff,
  RotateCcw,
} from 'lucide-react';
import type { DealerProfile, SalesLead, SavedPencil, Vehicle } from '../types/dealership';
import { buildTermComparison, calculateDeal, STANDARD_TERMS } from '../utils/desking';
import { formatCurrency, formatNumber } from '../utils/inventoryUtils';
import { getDealerDocFee, getDealerTaxRate } from '../utils/marketLocalization';
import { VehicleThumb } from './VehicleThumb';

interface DeskingViewProps {
  vehicles: Vehicle[];
  dealer: DealerProfile;
  selectedVehicleId: string;
  onSelectVehicleId: (id: string) => void;
  activeLead?: SalesLead | null;
  onClearActiveLead?: () => void;
  savedPencils: SavedPencil[];
  onSavePencil: (pencil: SavedPencil) => void;
  onOpenSchema: (vehicle: Vehicle) => void;
}

export function DeskingView({
  vehicles,
  dealer,
  selectedVehicleId,
  onSelectVehicleId,
  activeLead,
  onClearActiveLead,
  savedPencils,
  onSavePencil,
  onOpenSchema,
}: DeskingViewProps) {
  const activeVehicle = useMemo(
    () => vehicles.find((v) => v.id === selectedVehicleId) ?? vehicles[0],
    [vehicles, selectedVehicleId]
  );

  const dealerTaxRate = getDealerTaxRate(dealer);
  const dealerDocFee = getDealerDocFee(dealer);

  const [vehiclePrice, setVehiclePrice] = useState<number>(activeVehicle?.price ?? 55000);
  const [dealerCost, setDealerCost] = useState<number>(activeVehicle?.dealerCost ?? 49500);
  const [downPayment, setDownPayment] = useState<number>(6000);
  const [tradeInValue, setTradeInValue] = useState<number>(0);
  const [tradeInPayoff, setTradeInPayoff] = useState<number>(0);
  const [apr, setApr] = useState<number>(6.49);
  const [termMonths, setTermMonths] = useState<number>(60);
  const [taxRatePercent, setTaxRatePercent] = useState<number>(dealerTaxRate);
  const [docAndTitleFees, setDocAndTitleFees] = useState<number>(dealerDocFee);
  const [backendGross, setBackendGross] = useState<number>(1250);
  const [copiedSummary, setCopiedSummary] = useState(false);
  const [customerMode, setCustomerMode] = useState(false);

  // Sync local tax rate & doc fees when dealership/city changes
  useEffect(() => {
    setTaxRatePercent(dealerTaxRate);
    setDocAndTitleFees(dealerDocFee);
  }, [dealer.city, dealer.state, dealerTaxRate, dealerDocFee]);

  // Sync price & cost when user switches vehicles
  useEffect(() => {
    if (!activeVehicle) return;
    setVehiclePrice(activeVehicle.price);
    setDealerCost(activeVehicle.dealerCost);
    setDownPayment(Math.round((activeVehicle.price * 0.1) / 500) * 500);
  }, [activeVehicle?.id]);

  // Sync trade-in value when desking directly for a CRM buyer lead
  useEffect(() => {
    if (activeLead?.estimatedTradeValue) {
      setTradeInValue(activeLead.estimatedTradeValue);
    }
  }, [activeLead?.id]);

  const deal = useMemo(
    () =>
      calculateDeal({
        vehiclePrice,
        dealerCost,
        daysOnLot: activeVehicle?.daysOnLot ?? 0,
        downPayment,
        tradeInValue,
        tradeInPayoff,
        apr,
        termMonths,
        taxRatePercent,
        docAndTitleFees,
        backendGross,
      }),
    [
      vehiclePrice,
      dealerCost,
      activeVehicle?.daysOnLot,
      downPayment,
      tradeInValue,
      tradeInPayoff,
      apr,
      termMonths,
      taxRatePercent,
      docAndTitleFees,
      backendGross,
    ]
  );

  const termMatrix = useMemo(
    () => buildTermComparison(deal.amountFinanced, apr, STANDARD_TERMS),
    [deal.amountFinanced, apr]
  );

  const handleReset = () => {
    if (!activeVehicle) return;
    setVehiclePrice(activeVehicle.price);
    setDealerCost(activeVehicle.dealerCost);
    setDownPayment(Math.round((activeVehicle.price * 0.1) / 500) * 500);
    setTradeInValue(0);
    setTradeInPayoff(0);
    setApr(6.49);
    setTermMonths(60);
    setTaxRatePercent(dealerTaxRate);
    setDocAndTitleFees(dealerDocFee);
    setBackendGross(1250);
  };

  const handleSavePencil = () => {
    const label = activeVehicle
      ? `${activeVehicle.year} ${activeVehicle.make} ${activeVehicle.model} ${activeVehicle.trim}`
      : 'Custom Vehicle Desk';
    onSavePencil({
      id: `pencil-${Date.now()}`,
      createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      vehicleLabel: label,
      vin: activeVehicle?.vin ?? 'CUSTOM',
      sellingPrice: vehiclePrice,
      downPayment,
      tradeInValue,
      apr,
      termMonths,
      monthlyPayment: deal.monthlyPayment,
      outTheDoorPrice: deal.outTheDoorPrice,
      totalDealerGross: deal.totalDealerGross,
    });
  };

  const handleCopyCustomerQuote = async () => {
    const label = activeVehicle
      ? `${activeVehicle.year} ${activeVehicle.make} ${activeVehicle.model} ${activeVehicle.trim} (VIN ${activeVehicle.vin})`
      : 'Selected Vehicle';
    const summary = [
      `${dealer.name} (${dealer.city}, ${dealer.state}) — Customer Deal Summary`,
      `Vehicle: ${label}`,
      `Selling Price: ${formatCurrency(vehiclePrice)}`,
      `Est. ${dealer.city} Sales Tax (${taxRatePercent}%): ${formatCurrency(deal.salesTax)}`,
      `Doc & Title Fees: ${formatCurrency(docAndTitleFees)}`,
      `Out-The-Door Price: ${formatCurrency(deal.outTheDoorPrice)}`,
      `Down Payment: ${formatCurrency(downPayment)} | Net Trade Equity: ${formatCurrency(deal.netTradeEquity)}`,
      `Amount Financed: ${formatCurrency(deal.amountFinanced)}`,
      `Terms: ${termMonths} mos @ ${apr.toFixed(2)}% APR -> ${formatCurrency(deal.monthlyPayment)}/mo`,
    ].join('\n');

    try {
      await navigator.clipboard.writeText(summary);
    } catch {
      // ignore if clipboard blocked
    }
    setCopiedSummary(true);
    setTimeout(() => setCopiedSummary(false), 1800);
  };

  const creditTiers = [
    { label: 'Tier 1 (5.49%)', rate: 5.49 },
    { label: 'Tier 2 (6.99%)', rate: 6.99 },
    { label: 'Tier 3 (9.89%)', rate: 9.89 },
  ];

  return (
    <div className="space-y-6">
      {activeLead && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-blue-50/70 border border-blue-200 rounded-xl px-5 py-3 text-sm">
          <p className="text-slate-800">
            Desking for <strong className="font-semibold text-blue-900">{activeLead.name}</strong>{' '}
            ({activeLead.phone}) · Max budget{' '}
            <span className="font-mono font-semibold tabular-nums">
              {formatCurrency(activeLead.budgetMax)}
            </span>
            {activeLead.tradeInSummary
              ? ` · Pre-loaded trade: ${activeLead.tradeInSummary}`
              : ''}
          </p>
          {onClearActiveLead && (
            <button
              type="button"
              onClick={onClearActiveLead}
              className="text-xs font-semibold text-blue-800 hover:underline whitespace-nowrap shrink-0 self-start sm:self-center cursor-pointer"
            >
              Clear buyer context
            </button>
          )}
        </div>
      )}

      {/* Selected Vehicle Selector Bar */}
      <section className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-4 min-w-0">
          {activeVehicle && <VehicleThumb vehicle={activeVehicle} size="md" />}
          <div className="min-w-0 flex-1">
            <label
              htmlFor="desk-vehicle-select"
              className="block text-xs font-medium text-slate-500 mb-1"
            >
              Active Inventory Unit
            </label>
            <select
              id="desk-vehicle-select"
              value={activeVehicle?.id ?? ''}
              onChange={(e) => onSelectVehicleId(e.target.value)}
              className="w-full sm:w-96 max-w-full px-3 py-2 text-sm font-semibold text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700"
            >
              {vehicles.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.year} {v.make} {v.model} {v.trim} — {formatCurrency(v.price)} ({v.daysOnLot}d)
                </option>
              ))}
            </select>
            {activeVehicle && (
              <p className="text-xs text-slate-500 mt-1.5 font-mono tabular-nums truncate">
                VIN {activeVehicle.vin} · {formatNumber(activeVehicle.mileage)} mi ·{' '}
                {activeVehicle.daysOnLot} days on lot
              </p>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            aria-pressed={customerMode}
            onClick={() => setCustomerMode((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              customerMode
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
            }`}
          >
            {customerMode ? (
              <>
                <EyeOff className="w-4 h-4" aria-hidden="true" />
                <span>Customer Screen On</span>
              </>
            ) : (
              <>
                <Eye className="w-4 h-4" aria-hidden="true" />
                <span>Hide Profit (Customer View)</span>
              </>
            )}
          </button>
          {activeVehicle && !customerMode && (
            <button
              type="button"
              onClick={() => onOpenSchema(activeVehicle)}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Code2 className="w-4 h-4" aria-hidden="true" />
              <span>Google SEO</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
            <span>Reset</span>
          </button>
        </div>
      </section>

      {/* Main 2-column Desking Split */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left: Interactive Sliders & Inputs */}
        <section
          aria-label="Deal parameters"
          className="xl:col-span-7 bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-6"
        >
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div>
              <h2 className="font-display text-base font-bold text-slate-900">
                Deal Parameters
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Adjust selling price, trade equity, APR, and term to structure live payments
              </p>
            </div>
          </div>

          {/* Vehicle Price */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-3">
              <label htmlFor="desk-price-input" className="text-sm font-medium text-slate-800">
                Vehicle Selling Price
              </label>
              <div className="flex items-center gap-1.5">
                <span className="text-xs text-slate-400">$</span>
                <input
                  id="desk-price-input"
                  type="number"
                  min={5000}
                  max={200000}
                  step={250}
                  value={vehiclePrice}
                  onChange={(e) => setVehiclePrice(Math.max(0, Number(e.target.value)))}
                  className="w-28 text-right font-mono text-sm font-semibold text-slate-900 px-2.5 py-1 border border-slate-300 rounded-md tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700"
                />
              </div>
            </div>
            <input
              aria-label="Vehicle selling price slider"
              type="range"
              min={15000}
              max={120000}
              step={250}
              value={Math.min(120000, Math.max(15000, vehiclePrice))}
              onChange={(e) => setVehiclePrice(Number(e.target.value))}
              className="desk-slider"
            />
            <div className="flex justify-between text-xs text-slate-400 font-mono tabular-nums">
              <span>$15,000</span>
              {activeVehicle && (
                <span>Asking: {formatCurrency(activeVehicle.price)}</span>
              )}
              <span>$120,000</span>
            </div>
          </div>

          {/* Down Payment */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <label htmlFor="desk-down-input" className="text-sm font-medium text-slate-800">
                  Down Payment
                </label>
                <div className="flex items-center gap-1">
                  {[0.1, 0.15, 0.2].map((pct) => (
                    <button
                      key={pct}
                      type="button"
                      onClick={() =>
                        setDownPayment(Math.round((vehiclePrice * pct) / 250) * 250)
                      }
                      className="px-2 py-0.5 text-xs font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 rounded transition-colors cursor-pointer whitespace-nowrap"
                    >
                      {Math.round(pct * 100)}%
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="text-xs text-slate-400">$</span>
                <input
                  id="desk-down-input"
                  type="number"
                  min={0}
                  max={100000}
                  step={500}
                  value={downPayment}
                  onChange={(e) => setDownPayment(Math.max(0, Number(e.target.value)))}
                  className="w-28 text-right font-mono text-sm font-semibold text-slate-900 px-2.5 py-1 border border-slate-300 rounded-md tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700"
                />
              </div>
            </div>
            <input
              aria-label="Down payment slider"
              type="range"
              min={0}
              max={40000}
              step={500}
              value={Math.min(40000, downPayment)}
              onChange={(e) => setDownPayment(Number(e.target.value))}
              className="desk-slider"
            />
          </div>

          {/* Trade-In Value & Payoff */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="desk-trade-input" className="text-sm font-medium text-slate-800">
                  Trade-In Value
                </label>
                <div className="flex items-center gap-1">
                  <span className="text-xs text-slate-400">$</span>
                  <input
                    id="desk-trade-input"
                    type="number"
                    min={0}
                    max={80000}
                    step={500}
                    value={tradeInValue}
                    onChange={(e) => setTradeInValue(Math.max(0, Number(e.target.value)))}
                    className="w-24 text-right font-mono text-sm font-semibold text-slate-900 px-2 py-1 border border-slate-300 rounded-md tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700"
                  />
                </div>
              </div>
              <input
                aria-label="Trade-in value slider"
                type="range"
                min={0}
                max={45000}
                step={500}
                value={Math.min(45000, tradeInValue)}
                onChange={(e) => setTradeInValue(Number(e.target.value))}
                className="desk-slider"
              />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="desk-payoff-input" className="text-sm font-medium text-slate-800">
                  Trade Loan Payoff
                </label>
                <div className="flex items-center gap-1">
                  <span className="text-xs text-slate-400">$</span>
                  <input
                    id="desk-payoff-input"
                    type="number"
                    min={0}
                    max={80000}
                    step={500}
                    value={tradeInPayoff}
                    onChange={(e) => setTradeInPayoff(Math.max(0, Number(e.target.value)))}
                    className="w-24 text-right font-mono text-sm font-semibold text-slate-900 px-2 py-1 border border-slate-300 rounded-md tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700"
                  />
                </div>
              </div>
              <input
                aria-label="Trade-in payoff slider"
                type="range"
                min={0}
                max={45000}
                step={500}
                value={Math.min(45000, tradeInPayoff)}
                onChange={(e) => setTradeInPayoff(Number(e.target.value))}
                className="desk-slider"
              />
            </div>
          </div>

          {/* APR */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-3">
              <label htmlFor="desk-apr-input" className="text-sm font-medium text-slate-800">
                Annual Percentage Rate (APR)
              </label>
              <div className="flex items-center gap-1">
                <input
                  id="desk-apr-input"
                  type="number"
                  min={0}
                  max={24}
                  step={0.1}
                  value={apr}
                  onChange={(e) => setApr(Math.max(0, Math.min(24, Number(e.target.value))))}
                  className="w-20 text-right font-mono text-sm font-semibold text-slate-900 px-2 py-1 border border-slate-300 rounded-md tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700"
                />
                <span className="text-xs text-slate-500">%</span>
              </div>
            </div>
            <input
              aria-label="APR slider"
              type="range"
              min={0}
              max={18}
              step={0.1}
              value={Math.min(18, apr)}
              onChange={(e) => setApr(Number(e.target.value))}
              className="desk-slider"
            />
            <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
              <span className="text-xs text-slate-400">Credit tier presets:</span>
              <div className="flex flex-wrap items-center gap-1.5">
                {creditTiers.map((tier) => (
                  <button
                    key={tier.label}
                    type="button"
                    onClick={() => setApr(tier.rate)}
                    className={`px-2 py-0.5 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                      apr === tier.rate
                        ? 'bg-blue-700 text-white'
                        : 'text-slate-600 bg-slate-100 hover:bg-slate-200'
                    }`}
                  >
                    {tier.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Loan Term (36-72 months) */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-3">
              <span className="text-sm font-medium text-slate-800">Loan Term (36–72 Months)</span>
              <span className="font-mono text-sm font-semibold text-blue-700 tabular-nums">
                {termMonths} months
              </span>
            </div>
            <div
              role="radiogroup"
              aria-label="Loan term in months"
              className="grid grid-cols-4 gap-2"
            >
              {STANDARD_TERMS.map((term) => {
                const active = termMonths === term;
                return (
                  <button
                    key={term}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => setTermMonths(term)}
                    className={`py-2 px-3 rounded-lg text-sm font-mono font-semibold tabular-nums border transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-blue-700 text-white border-blue-700'
                        : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    {term} mo
                  </button>
                );
              })}
            </div>
            <input
              aria-label="Loan term slider"
              type="range"
              min={36}
              max={72}
              step={12}
              value={termMonths}
              onChange={(e) => setTermMonths(Number(e.target.value))}
              className="desk-slider"
            />
          </div>

          {/* Taxes, Fees & Optional Dealer Cost */}
          <div className="pt-4 border-t border-slate-200">
            <h3 className="text-xs font-semibold text-slate-500 mb-3">
              {customerMode
                ? `Local Taxes & Fees · ${dealer.city}, ${dealer.state}`
                : `Taxes, Fees & Dealer Cost · ${dealer.city}, ${dealer.state}`}
            </h3>
            <div className={`grid gap-3 ${customerMode ? 'grid-cols-2' : 'grid-cols-2 sm:grid-cols-4'}`}>
              <div>
                <label htmlFor="desk-tax-rate" className="block text-xs text-slate-600 mb-1">
                  Sales Tax (%)
                </label>
                <input
                  id="desk-tax-rate"
                  type="number"
                  min={0}
                  max={15}
                  step={0.01}
                  value={taxRatePercent}
                  onChange={(e) => setTaxRatePercent(Math.max(0, Number(e.target.value)))}
                  className="w-full font-mono text-sm px-2.5 py-1.5 border border-slate-300 rounded-md tabular-nums"
                />
              </div>
              <div>
                <label htmlFor="desk-doc-fees" className="block text-xs text-slate-600 mb-1">
                  Doc &amp; Title ($)
                </label>
                <input
                  id="desk-doc-fees"
                  type="number"
                  min={0}
                  max={3000}
                  step={1}
                  value={docAndTitleFees}
                  onChange={(e) => setDocAndTitleFees(Math.max(0, Number(e.target.value)))}
                  className="w-full font-mono text-sm px-2.5 py-1.5 border border-slate-300 rounded-md tabular-nums"
                />
              </div>
              {!customerMode && (
                <>
                  <div>
                    <label htmlFor="desk-cost-input" className="block text-xs text-slate-600 mb-1">
                      Dealer Cost ($)
                    </label>
                    <input
                      id="desk-cost-input"
                      type="number"
                      min={0}
                      max={200000}
                      step={250}
                      value={dealerCost}
                      onChange={(e) => setDealerCost(Math.max(0, Number(e.target.value)))}
                      className="w-full font-mono text-sm px-2.5 py-1.5 border border-slate-300 rounded-md tabular-nums"
                    />
                  </div>
                  <div>
                    <label htmlFor="desk-fi-input" className="block text-xs text-slate-600 mb-1">
                      Back-End F&amp;I ($)
                    </label>
                    <input
                      id="desk-fi-input"
                      type="number"
                      min={0}
                      max={10000}
                      step={100}
                      value={backendGross}
                      onChange={(e) => setBackendGross(Math.max(0, Number(e.target.value)))}
                      className="w-full font-mono text-sm px-2.5 py-1.5 border border-slate-300 rounded-md tabular-nums"
                    />
                  </div>
                </>
              )}
            </div>
          </div>
        </section>

        {/* Right: Live Desk Output Sheet */}
        <section
          aria-label="Live desk calculation summary"
          className="xl:col-span-5 xl:sticky xl:top-20 bg-white border border-slate-200 rounded-xl overflow-hidden"
        >
          {/* Focal Payment Anchor */}
          <div className="p-6 bg-slate-900 text-white">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-xs font-medium text-slate-300">
                Estimated Monthly Payment
              </span>
              <span className="font-mono text-xs text-slate-400 tabular-nums">
                {termMonths} mos @ {apr.toFixed(2)}% APR
              </span>
            </div>
            <p
              data-testid="desk-monthly-payment"
              className="mt-2 font-display text-4xl font-bold tracking-tight tabular-nums"
            >
              {formatCurrency(deal.monthlyPayment)}
              <span className="text-lg font-normal text-slate-400">/mo</span>
            </p>
            <div className="mt-4 pt-4 border-t border-slate-800 grid grid-cols-2 gap-4 text-xs">
              <div>
                <span className="text-slate-400 block">Out-The-Door Price</span>
                <span
                  data-testid="desk-otd-price"
                  className="font-mono text-base font-semibold text-white tabular-nums mt-0.5 block"
                >
                  {formatCurrency(deal.outTheDoorPrice)}
                </span>
              </div>
              <div>
                <span className="text-slate-400 block">Amount Financed</span>
                <span className="font-mono text-base font-semibold text-white tabular-nums mt-0.5 block">
                  {formatCurrency(deal.amountFinanced)}
                </span>
              </div>
            </div>
          </div>

          {/* Customer Out-The-Door Breakdown */}
          <div className="p-6 space-y-5">
            <div>
              <h3 className="text-xs font-semibold text-slate-500 mb-2.5">
                Out-The-Door &amp; Financing Breakdown
              </h3>
              <dl className="divide-y divide-slate-100 text-sm">
                <div className="py-2 flex justify-between">
                  <dt className="text-slate-600">Selling Price</dt>
                  <dd className="font-mono font-medium text-slate-900 tabular-nums">
                    {formatCurrency(vehiclePrice)}
                  </dd>
                </div>
                <div className="py-2 flex justify-between">
                  <dt className="text-slate-600">
                    Sales Tax ({taxRatePercent}% on {formatCurrency(deal.taxableAmount)})
                  </dt>
                  <dd className="font-mono text-slate-800 tabular-nums">
                    {formatCurrency(deal.salesTax)}
                  </dd>
                </div>
                <div className="py-2 flex justify-between">
                  <dt className="text-slate-600">Doc, Title &amp; Registration</dt>
                  <dd className="font-mono text-slate-800 tabular-nums">
                    {formatCurrency(docAndTitleFees)}
                  </dd>
                </div>
                <div className="py-2 flex justify-between">
                  <dt className="text-slate-600">Less Cash Down &amp; Net Trade Equity</dt>
                  <dd className="font-mono text-emerald-700 tabular-nums">
                    {formatCurrency(-(downPayment + deal.netTradeEquity))}
                  </dd>
                </div>
                <div className="py-2 flex justify-between">
                  <dt className="text-slate-600">Total Financing Interest</dt>
                  <dd className="font-mono text-slate-700 tabular-nums">
                    {formatCurrency(deal.totalInterest)}
                  </dd>
                </div>
              </dl>
            </div>

            {/* Dealer Gross Profit Breakdown (hidden in Customer Screen mode) */}
            {!customerMode && (
              <div className="pt-4 border-t border-slate-200">
                <div className="flex items-center justify-between mb-2.5">
                  <h3 className="text-xs font-semibold text-slate-500">
                    Dealer Profit (Salesman Only)
                  </h3>
                  <span className="font-mono text-xs text-slate-500 tabular-nums">
                    Margin {deal.grossMarginPercent}%
                  </span>
                </div>

                {deal.totalDealerGross < 0 && (
                  <div className="mb-3 flex items-center gap-2 text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                    <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Negative profit — selling below cost + lot holding cost.</span>
                  </div>
                )}

                <dl className="divide-y divide-slate-100 text-sm">
                  <div className="py-2 flex justify-between">
                    <dt className="text-slate-600">Front-End Profit (Price − Cost)</dt>
                    <dd className="font-mono text-slate-800 tabular-nums">
                      {formatCurrency(deal.frontEndGross, true)}
                    </dd>
                  </div>
                  <div className="py-2 flex justify-between">
                    <dt className="text-slate-600">
                      Lot Holding Cost ({activeVehicle?.daysOnLot ?? 0}d × $45/d)
                    </dt>
                    <dd className="font-mono text-amber-700 tabular-nums">
                      -{formatCurrency(deal.holdingCost)}
                    </dd>
                  </div>
                  <div className="py-2 flex justify-between">
                    <dt className="text-slate-600">Back-End F&amp;I Profit</dt>
                    <dd className="font-mono text-slate-800 tabular-nums">
                      {formatCurrency(deal.backendGross, true)}
                    </dd>
                  </div>
                  <div className="py-2.5 flex justify-between font-semibold">
                    <dt className="text-slate-900">Net Dealer Profit</dt>
                    <dd
                      data-testid="desk-dealer-gross"
                      className={`font-mono text-base tabular-nums ${
                        deal.totalDealerGross >= 0 ? 'text-emerald-700' : 'text-red-700'
                      }`}
                    >
                      {formatCurrency(deal.totalDealerGross, true)}
                    </dd>
                  </div>
                </dl>
              </div>
            )}

            <div className="pt-2 flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={handleSavePencil}
                className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors whitespace-nowrap cursor-pointer"
              >
                <BookmarkCheck className="w-4 h-4" aria-hidden="true" />
                <span>Save Quote</span>
              </button>
              <button
                type="button"
                onClick={handleCopyCustomerQuote}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap cursor-pointer"
              >
                {copiedSummary ? (
                  <>
                    <Check className="w-4 h-4 text-emerald-700" aria-hidden="true" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4" aria-hidden="true" />
                    <span>Copy Quote</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </section>
      </div>

      {/* 4-Term Presentation Matrix */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2 className="font-display text-sm font-bold text-slate-900">
            Customer 4-Term Payment Matrix ({apr.toFixed(2)}% APR · {formatCurrency(deal.amountFinanced)} Financed)
          </h2>
          <span className="text-xs text-slate-500">Click any term to select</span>
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 divide-x divide-slate-200">
          {termMatrix.map((row) => {
            const isSelected = row.termMonths === termMonths;
            return (
              <button
                key={row.termMonths}
                type="button"
                onClick={() => setTermMonths(row.termMonths)}
                className={`p-5 text-left transition-colors cursor-pointer ${
                  isSelected ? 'bg-blue-50/70' : 'hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center justify-between text-xs">
                  <span className={`font-semibold ${isSelected ? 'text-blue-700' : 'text-slate-600'}`}>
                    {row.termMonths} Months
                  </span>
                  {isSelected && <span className="text-blue-700 font-medium">Selected</span>}
                </div>
                <p className="mt-2 font-mono text-2xl font-bold text-slate-900 tabular-nums">
                  {formatCurrency(row.monthlyPayment)}
                  <span className="text-xs font-normal text-slate-500">/mo</span>
                </p>
                <p className="mt-1 text-xs text-slate-500 font-mono tabular-nums">
                  Interest {formatCurrency(row.totalInterest)} · Total {formatCurrency(row.totalOfPayments)}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Saved Desk Pencils Log */}
      {savedPencils.length > 0 && (
        <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
            <h2 className="font-display text-sm font-bold text-slate-900">
              Saved Desk Pencils ({savedPencils.length})
            </h2>
            <span className="text-xs text-slate-500">Current session deal log</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50/70 border-b border-slate-200 text-xs font-semibold text-slate-600">
                  <th className="py-2.5 pl-5 pr-3">Time</th>
                  <th className="py-2.5 px-3">Vehicle</th>
                  <th className="py-2.5 px-3 text-right">Selling Price</th>
                  <th className="py-2.5 px-3 text-right">OTD Price</th>
                  <th className="py-2.5 px-3 text-right">Payment</th>
                  <th className="py-2.5 pl-3 pr-5 text-right">Net Dealer Gross</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {savedPencils.map((p) => (
                  <tr key={p.id}>
                    <td className="py-3 pl-5 pr-3 font-mono text-xs text-slate-500 tabular-nums whitespace-nowrap">
                      {p.createdAt}
                    </td>
                    <td className="py-3 px-3 font-medium text-slate-900">
                      {p.vehicleLabel}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-700">
                      {formatCurrency(p.sellingPrice)}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-700">
                      {formatCurrency(p.outTheDoorPrice)}
                    </td>
                    <td className="py-3 px-3 text-right font-mono font-semibold tabular-nums text-blue-700 whitespace-nowrap">
                      {formatCurrency(p.monthlyPayment)}/mo · {p.termMonths}m
                    </td>
                    <td
                      className={`py-3 pl-3 pr-5 text-right font-mono font-semibold tabular-nums whitespace-nowrap ${
                        p.totalDealerGross >= 0 ? 'text-emerald-700' : 'text-red-700'
                      }`}
                    >
                      {formatCurrency(p.totalDealerGross, true)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
