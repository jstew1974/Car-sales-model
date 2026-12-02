import { useEffect, useState } from 'react';
import {
  Building2,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Loader2,
  MapPin,
  Search,
  X,
} from 'lucide-react';
import type { DealerProfile, LocalMarketIntel } from '../types/dealership';
import {
  MARKET_PRESETS,
  getLocalMarketDefaults,
  inferFranchiseBrandsFromName,
} from '../utils/marketLocalization';

interface DealerSetupModalProps {
  open: boolean;
  dealer: DealerProfile;
  onClose: () => void;
  onSaveDealer: (dealer: DealerProfile) => void;
}

export function DealerSetupModal({
  open,
  dealer,
  onClose,
  onSaveDealer,
}: DealerSetupModalProps) {
  const initialMarket =
    dealer.market ?? getLocalMarketDefaults(dealer.city, dealer.state);

  const [name, setName] = useState(dealer.name);
  const [salespersonName, setSalespersonName] = useState(dealer.salespersonName ?? 'Alex Mercer');
  const [city, setCity] = useState(dealer.city);
  const [stateCode, setStateCode] = useState(dealer.state);

  const [showAdvanced, setShowAdvanced] = useState(false);
  const [streetAddress, setStreetAddress] = useState(dealer.streetAddress);
  const [postalCode, setPostalCode] = useState(dealer.postalCode);
  const [phone, setPhone] = useState(dealer.phone);
  const [websiteUrl, setWebsiteUrl] = useState(dealer.websiteUrl);
  const [salesTaxRate, setSalesTaxRate] = useState(String(initialMarket.salesTaxRate));
  const [docFeeTypical, setDocFeeTypical] = useState(String(initialMarket.docFeeTypical));
  const [franchiseInput, setFranchiseInput] = useState(
    (initialMarket.franchiseBrands ?? []).join(', ')
  );
  const [marketMeta, setMarketMeta] = useState<LocalMarketIntel>(initialMarket);

  const [lookingUp, setLookingUp] = useState(false);
  const [lookupError, setLookupError] = useState('');
  const [lookupSuccess, setLookupSuccess] = useState('');

  useEffect(() => {
    if (!open) return;
    const m = dealer.market ?? getLocalMarketDefaults(dealer.city, dealer.state);
    setName(dealer.name);
    setSalespersonName(dealer.salespersonName ?? 'Alex Mercer');
    setStreetAddress(dealer.streetAddress);
    setCity(dealer.city);
    setStateCode(dealer.state);
    setPostalCode(dealer.postalCode);
    setPhone(dealer.phone);
    setWebsiteUrl(dealer.websiteUrl);
    setSalesTaxRate(String(m.salesTaxRate));
    setDocFeeTypical(String(m.docFeeTypical));
    setFranchiseInput((m.franchiseBrands ?? []).join(', '));
    setMarketMeta(m);
    setLookupError('');
    setLookupSuccess('');
    setShowAdvanced(false);
  }, [open, dealer]);

  if (!open) return null;

  const applyPreset = (presetId: string) => {
    const preset = MARKET_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setName(preset.sampleDealerName);
    setStreetAddress(preset.sampleStreet);
    setCity(preset.city);
    setStateCode(preset.state);
    setPostalCode(preset.postalCode);
    setPhone(preset.samplePhone);
    setWebsiteUrl(preset.sampleWebsite);
    setSalesTaxRate(String(preset.market.salesTaxRate));
    setDocFeeTypical(String(preset.market.docFeeTypical));
    setFranchiseInput((preset.market.franchiseBrands ?? []).join(', '));
    setMarketMeta(preset.market);
    setLookupError('');
    setLookupSuccess(
      `Loaded ${preset.label} (${preset.market.salesTaxRate}% sales tax, $${preset.market.docFeeTypical} doc fee). Type your exact dealership name below.`
    );
  };

  const handleLiveLookup = async () => {
    if (!name.trim() && !city.trim()) {
      setLookupError('Enter your dealership name and city first (e.g. Tempe Honda, Tempe AZ).');
      return;
    }

    setLookingUp(true);
    setLookupError('');
    setLookupSuccess('');

    try {
      const locationStr = [city.trim(), stateCode.trim()].filter(Boolean).join(', ');
      const res = await fetch('/api/dealer-intel', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          dealershipName: name.trim(),
          location: locationStr,
        }),
      });

      const payload = (await res.json()) as {
        dealer?: {
          name?: string;
          streetAddress?: string;
          city?: string;
          state?: string;
          postalCode?: string;
          phone?: string;
          websiteUrl?: string;
          market?: LocalMarketIntel;
        };
        error?: string;
      };

      if (!res.ok || !payload.dealer) {
        setLookupError(payload.error || 'Could not auto-fill from web. You can save directly below.');
        return;
      }

      const d = payload.dealer;
      const resolvedCity = d.city || city;
      const resolvedState = d.state || stateCode;
      const fallbackMarket = getLocalMarketDefaults(resolvedCity, resolvedState);
      const mergedMarket: LocalMarketIntel = {
        ...fallbackMarket,
        ...(d.market ?? {}),
        nearbyCities:
          d.market?.nearbyCities && d.market.nearbyCities.length > 0
            ? d.market.nearbyCities
            : fallbackMarket.nearbyCities,
        topLocalSearchTerms:
          d.market?.topLocalSearchTerms && d.market.topLocalSearchTerms.length > 0
            ? d.market.topLocalSearchTerms
            : fallbackMarket.topLocalSearchTerms,
      };

      const resolvedName = d.name || name.trim();
      setName(resolvedName);
      if (d.streetAddress) setStreetAddress(d.streetAddress);
      setCity(resolvedCity);
      setStateCode(resolvedState);
      if (d.postalCode) setPostalCode(d.postalCode);
      if (d.phone) setPhone(d.phone);
      if (d.websiteUrl) setWebsiteUrl(d.websiteUrl);
      setSalesTaxRate(String(mergedMarket.salesTaxRate));
      setDocFeeTypical(String(mergedMarket.docFeeTypical));

      const brands =
        mergedMarket.franchiseBrands && mergedMarket.franchiseBrands.length > 0
          ? mergedMarket.franchiseBrands
          : inferFranchiseBrandsFromName(resolvedName);
      setFranchiseInput(brands.join(', '));
      setMarketMeta({ ...mergedMarket, franchiseBrands: brands });
      setLookupSuccess(
        `Auto-filled address, phone, and ${mergedMarket.salesTaxRate}% local tax for ${resolvedName}.`
      );
    } catch {
      setLookupError('Web lookup unavailable right now. Pick a city preset or enter your details below.');
    } finally {
      setLookingUp(false);
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim() || 'Meridian Motor Group';
    const cleanCity = city.trim() || 'Phoenix';
    const cleanState = stateCode.trim().toUpperCase().slice(0, 2) || 'AZ';
    const parsedTax = Number(salesTaxRate);
    const parsedDoc = Number(docFeeTypical);
    const fallbackMarket = getLocalMarketDefaults(cleanCity, cleanState);

    const parsedBrands = franchiseInput
      .split(',')
      .map((b) => b.trim())
      .filter(Boolean);
    const finalBrands =
      parsedBrands.length > 0 ? parsedBrands : inferFranchiseBrandsFromName(cleanName);

    const cityChanged =
      cleanCity.toLowerCase() !==
      (marketMeta.nearbyCities[0]?.split(',')[0]?.trim().toLowerCase() ?? '');

    const nextMarket: LocalMarketIntel = {
      ...marketMeta,
      salesTaxRate: cityChanged
        ? fallbackMarket.salesTaxRate
        : Number.isFinite(parsedTax) && parsedTax >= 0
        ? parsedTax
        : fallbackMarket.salesTaxRate,
      docFeeTypical: cityChanged
        ? fallbackMarket.docFeeTypical
        : Number.isFinite(parsedDoc) && parsedDoc >= 0
        ? Math.round(parsedDoc)
        : fallbackMarket.docFeeTypical,
      areaCode: cityChanged ? fallbackMarket.areaCode : marketMeta.areaCode,
      nearbyCities: cityChanged ? fallbackMarket.nearbyCities : marketMeta.nearbyCities,
      topLocalSearchTerms: cityChanged
        ? fallbackMarket.topLocalSearchTerms
        : marketMeta.topLocalSearchTerms,
      marketNotes: cityChanged ? fallbackMarket.marketNotes : marketMeta.marketNotes,
      franchiseBrands: finalBrands,
    };

    onSaveDealer({
      name: cleanName,
      salespersonName: salespersonName.trim() || 'Alex Mercer',
      streetAddress: streetAddress.trim() || '100 Auto Mall Dr',
      city: cleanCity,
      state: cleanState,
      postalCode: postalCode.trim() || '85004',
      phone: phone.trim() || `(${nextMarket.areaCode}) 555-0190`,
      websiteUrl: websiteUrl.trim() || 'https://www.dealership.example.com',
      market: nextMarket,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60"
      role="dialog"
      aria-modal="true"
      aria-labelledby="dealer-setup-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-xl max-h-[90vh] flex flex-col overflow-hidden shadow-xl">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <Building2 className="w-5 h-5 text-blue-700 shrink-0" aria-hidden="true" />
            <div>
              <h2 id="dealer-setup-title" className="font-display text-lg font-bold text-slate-900">
                Your Dealership &amp; City
              </h2>
              <p className="text-xs text-slate-500">
                Set your store once — local taxes, buyers, scripts, and SEO update automatically
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Your Dealership and City setup"
            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <form id="dealer-profile-form" onSubmit={handleSave} className="p-6 space-y-5 overflow-y-auto">
          {/* Quick City Presets */}
          <div className="space-y-2">
            <p className="text-xs font-semibold text-slate-600">
              1. Pick a City (or type any city below)
            </p>
            <div className="flex flex-wrap gap-2">
              {MARKET_PRESETS.map((preset) => {
                const isSelected =
                  city.toLowerCase() === preset.city.toLowerCase() &&
                  stateCode.toUpperCase() === preset.state.toUpperCase();
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => applyPreset(preset.id)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap cursor-pointer ${
                      isSelected
                        ? 'bg-blue-700 text-white border-blue-700'
                        : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{preset.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Core 3 Simple Fields */}
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold text-slate-600">2. Your Store &amp; Name</p>
              <button
                type="button"
                onClick={handleLiveLookup}
                disabled={lookingUp}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 hover:text-blue-900 disabled:opacity-60 cursor-pointer"
              >
                {lookingUp ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                    <span>Looking up store...</span>
                  </>
                ) : (
                  <>
                    <Search className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Auto-Fill Store Info from Web</span>
                  </>
                )}
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="sm:col-span-2">
                <label htmlFor="store-name" className="block text-xs font-medium text-slate-700 mb-1">
                  Dealership Name
                </label>
                <input
                  id="store-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  placeholder="e.g. Tempe Honda, Bell Ford, Earnhardt Toyota"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700"
                />
              </div>

              <div>
                <label htmlFor="salesman-name" className="block text-xs font-medium text-slate-700 mb-1">
                  Your Name
                </label>
                <input
                  id="salesman-name"
                  type="text"
                  value={salespersonName}
                  onChange={(e) => setSalespersonName(e.target.value)}
                  placeholder="e.g. Jordan Cole"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700"
                />
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div className="col-span-2">
                  <label htmlFor="store-city" className="block text-xs font-medium text-slate-700 mb-1">
                    City
                  </label>
                  <input
                    id="store-city"
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    required
                    placeholder="Tempe"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700"
                  />
                </div>
                <div>
                  <label htmlFor="store-state" className="block text-xs font-medium text-slate-700 mb-1">
                    State
                  </label>
                  <input
                    id="store-state"
                    type="text"
                    maxLength={2}
                    value={stateCode}
                    onChange={(e) => setStateCode(e.target.value.toUpperCase())}
                    required
                    placeholder="AZ"
                    className="w-full px-3 py-2 text-sm font-mono uppercase border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700"
                  />
                </div>
              </div>
            </div>

            {lookupError && (
              <p role="alert" className="text-xs font-medium text-red-700">
                {lookupError}
              </p>
            )}
            {lookupSuccess && (
              <div className="space-y-1.5">
                <p className="text-xs font-medium text-emerald-700 flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{lookupSuccess}</span>
                </p>
                {marketMeta.groundingSources && marketMeta.groundingSources.length > 0 && (
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-600">
                    <span className="font-medium text-slate-500">Sources:</span>
                    {marketMeta.groundingSources.map((src) => (
                      <a
                        key={src.uri}
                        href={src.uri}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-blue-700 hover:underline truncate max-w-[200px]"
                      >
                        <span className="truncate">{src.title}</span>
                        <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
                      </a>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Collapsible Optional Store Details & Tax Rates */}
          <div className="border-t border-slate-200 pt-4">
            <button
              type="button"
              aria-expanded={showAdvanced}
              onClick={() => setShowAdvanced((prev) => !prev)}
              className="w-full flex items-center justify-between text-xs font-semibold text-slate-700 hover:text-slate-900 cursor-pointer"
            >
              <span>
                Store Address, Tax Rate ({salesTaxRate}%) &amp; Doc Fee (${docFeeTypical})
              </span>
              <span className="inline-flex items-center gap-1 text-blue-700">
                <span>{showAdvanced ? 'Hide details' : 'Edit details'}</span>
                {showAdvanced ? (
                  <ChevronUp className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <ChevronDown className="w-4 h-4" aria-hidden="true" />
                )}
              </span>
            </button>

            {showAdvanced && (
              <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label htmlFor="store-tax" className="block text-xs font-medium text-slate-700 mb-1">
                    Local Sales Tax (%)
                  </label>
                  <input
                    id="store-tax"
                    type="number"
                    step="0.01"
                    min="0"
                    max="15"
                    value={salesTaxRate}
                    onChange={(e) => setSalesTaxRate(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg tabular-nums"
                  />
                </div>

                <div>
                  <label htmlFor="store-doc" className="block text-xs font-medium text-slate-700 mb-1">
                    Dealer Doc Fee ($)
                  </label>
                  <input
                    id="store-doc"
                    type="number"
                    step="1"
                    min="0"
                    max="2500"
                    value={docFeeTypical}
                    onChange={(e) => setDocFeeTypical(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg tabular-nums"
                  />
                </div>

                <div>
                  <label htmlFor="store-street" className="block text-xs font-medium text-slate-700 mb-1">
                    Street Address
                  </label>
                  <input
                    id="store-street"
                    type="text"
                    value={streetAddress}
                    onChange={(e) => setStreetAddress(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label htmlFor="store-zip" className="block text-xs font-medium text-slate-700 mb-1">
                      ZIP Code
                    </label>
                    <input
                      id="store-zip"
                      type="text"
                      value={postalCode}
                      onChange={(e) => setPostalCode(e.target.value)}
                      className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label htmlFor="store-phone" className="block text-xs font-medium text-slate-700 mb-1">
                      Phone
                    </label>
                    <input
                      id="store-phone"
                      type="text"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="store-website" className="block text-xs font-medium text-slate-700 mb-1">
                    Dealership Website
                  </label>
                  <input
                    id="store-website"
                    type="url"
                    value={websiteUrl}
                    onChange={(e) => setWebsiteUrl(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                  />
                </div>

                <div>
                  <label htmlFor="store-brands" className="block text-xs font-medium text-slate-700 mb-1">
                    Franchise Brand(s)
                  </label>
                  <input
                    id="store-brands"
                    type="text"
                    value={franchiseInput}
                    onChange={(e) => setFranchiseInput(e.target.value)}
                    placeholder="Auto-detected from store name"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
              </div>
            )}
          </div>
        </form>

        <div className="px-6 py-4 border-t border-slate-200 bg-slate-50/70 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            form="dealer-profile-form"
            className="px-5 py-2 text-sm font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 cursor-pointer whitespace-nowrap"
          >
            Save Store
          </button>
        </div>
      </div>
    </div>
  );
}
