import { useMemo, useState } from 'react';
import { Check, CheckCircle2, Copy, Download } from 'lucide-react';
import type { DealerProfile, Vehicle } from '../types/dealership';
import {
  generateCatalogJsonLdString,
  generateVehicleJsonLdString,
  generateVehicleScriptTag,
  validateVehicleSchema,
} from '../utils/schemaGenerator';
import { formatCurrency } from '../utils/inventoryUtils';

interface SeoHubViewProps {
  vehicles: Vehicle[];
  dealer: DealerProfile;
  onUpdateDealer: (dealer: DealerProfile) => void;
  onOpenDealerSetup: () => void;
}

export function SeoHubView({
  vehicles,
  dealer,
  onUpdateDealer,
  onOpenDealerSetup,
}: SeoHubViewProps) {
  const [mode, setMode] = useState<'single' | 'catalog'>('single');
  const [selectedId, setSelectedId] = useState<string>(vehicles[0]?.id ?? '');
  const [copied, setCopied] = useState(false);

  const selectedVehicle = useMemo(
    () => vehicles.find((v) => v.id === selectedId) ?? vehicles[0],
    [vehicles, selectedId]
  );

  const codeOutput = useMemo(() => {
    if (mode === 'catalog') {
      return `<script type="application/ld+json">\n${generateCatalogJsonLdString(vehicles, dealer)}\n</script>`;
    }
    if (!selectedVehicle) return '';
    return generateVehicleScriptTag(selectedVehicle, dealer);
  }, [mode, selectedVehicle, vehicles, dealer]);

  const rawJson = useMemo(() => {
    if (mode === 'catalog') return generateCatalogJsonLdString(vehicles, dealer);
    if (!selectedVehicle) return '';
    return generateVehicleJsonLdString(selectedVehicle, dealer);
  }, [mode, selectedVehicle, vehicles, dealer]);

  const validations = useMemo(
    () => (selectedVehicle ? validateVehicleSchema(selectedVehicle, dealer) : []),
    [selectedVehicle, dealer]
  );

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(codeOutput);
    } catch {
      // ignore
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleDownload = () => {
    const filename =
      mode === 'catalog'
        ? 'dealership-inventory-catalog.jsonld'
        : `vehicle-${selectedVehicle?.vin.toLowerCase() ?? 'schema'}.jsonld`;
    const blob = new Blob([rawJson], { type: 'application/ld+json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl px-5 py-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-base font-bold text-slate-900">
            Put Your Cars on Google in 3 Steps
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            1. Choose a car or your full lot below · 2. Click <strong className="text-slate-700">Copy Code</strong> · 3. Paste into your dealership website page (or email it to your web team).
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenDealerSetup}
          className="text-xs font-semibold text-blue-700 hover:underline whitespace-nowrap shrink-0 self-start md:self-center cursor-pointer"
        >
          Edit Store Info ({dealer.name})
        </button>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
      {/* Configuration Column */}
      <section className="xl:col-span-5 bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-5">
        <div>
          <h2 className="font-display text-base font-bold text-slate-900">
            Google Car Listing Setup
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Generates ready-to-paste Schema.org Vehicle code for {dealer.name} in {dealer.city}, {dealer.state}.
          </p>
        </div>

        <div className="inline-flex p-1 bg-slate-100 rounded-lg w-full">
          <button
            type="button"
            onClick={() => setMode('single')}
            className={`flex-1 py-2 px-3 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              mode === 'single' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
            }`}
          >
            Single Vehicle (VDP)
          </button>
          <button
            type="button"
            onClick={() => setMode('catalog')}
            className={`flex-1 py-2 px-3 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              mode === 'catalog' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
            }`}
          >
            Full Lot ItemList ({vehicles.length})
          </button>
        </div>

        {mode === 'single' && (
          <div>
            <label htmlFor="seo-vehicle-select" className="block text-xs font-medium text-slate-600 mb-1.5">
              Select Inventory Unit
            </label>
            <select
              id="seo-vehicle-select"
              value={selectedVehicle?.id ?? ''}
              onChange={(e) => setSelectedId(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            >
              {vehicles.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.year} {v.make} {v.model} {v.trim} — {formatCurrency(v.price)}
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="pt-2 border-t border-slate-200 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-semibold text-slate-500">AutoDealer Seller Metadata</h3>
            <button
              type="button"
              onClick={onOpenDealerSetup}
              className="text-xs font-semibold text-blue-700 hover:underline cursor-pointer"
            >
              Lookup Store / Switch City
            </button>
          </div>
          <div>
            <label htmlFor="seo-dealer-name" className="block text-xs text-slate-600 mb-1">
              Dealership Name
            </label>
            <input
              id="seo-dealer-name"
              type="text"
              value={dealer.name}
              onChange={(e) => onUpdateDealer({ ...dealer, name: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label htmlFor="seo-dealer-street" className="block text-xs text-slate-600 mb-1">
              Street Address
            </label>
            <input
              id="seo-dealer-street"
              type="text"
              value={dealer.streetAddress}
              onChange={(e) => onUpdateDealer({ ...dealer, streetAddress: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div className="grid grid-cols-3 gap-2.5">
            <div className="col-span-2">
              <label htmlFor="seo-dealer-city" className="block text-xs text-slate-600 mb-1">
                City
              </label>
              <input
                id="seo-dealer-city"
                type="text"
                value={dealer.city}
                onChange={(e) => onUpdateDealer({ ...dealer, city: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label htmlFor="seo-dealer-state" className="block text-xs text-slate-600 mb-1">
                State
              </label>
              <input
                id="seo-dealer-state"
                type="text"
                maxLength={2}
                value={dealer.state}
                onChange={(e) =>
                  onUpdateDealer({ ...dealer, state: e.target.value.toUpperCase() })
                }
                className="w-full px-3 py-2 text-sm font-mono uppercase border border-slate-300 rounded-lg"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="seo-dealer-url" className="block text-xs text-slate-600 mb-1">
                Website Domain
              </label>
              <input
                id="seo-dealer-url"
                type="url"
                value={dealer.websiteUrl}
                onChange={(e) => onUpdateDealer({ ...dealer, websiteUrl: e.target.value })}
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label htmlFor="seo-dealer-phone" className="block text-xs text-slate-600 mb-1">
                Sales Phone
              </label>
              <input
                id="seo-dealer-phone"
                type="text"
                value={dealer.phone}
                onChange={(e) => onUpdateDealer({ ...dealer, phone: e.target.value })}
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
              />
            </div>
          </div>
        </div>

        {mode === 'single' && validations.length > 0 && (
          <div className="pt-3 border-t border-slate-200 space-y-2">
            <h3 className="text-xs font-semibold text-slate-500">Rich Results Readiness</h3>
            {validations.map((item) => (
              <div key={item.field} className="flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-1.5 text-slate-700">
                  <CheckCircle2
                    className={`w-3.5 h-3.5 ${item.valid ? 'text-emerald-700' : 'text-red-700'}`}
                    aria-hidden="true"
                  />
                  {item.label}
                </span>
                <span className="font-mono text-slate-500">{item.detail}</span>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Code Preview Column */}
      <section className="xl:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-sm font-bold text-slate-900">
              {mode === 'catalog'
                ? `ItemList Catalog JSON-LD (${vehicles.length} Vehicles)`
                : `${selectedVehicle?.year} ${selectedVehicle?.make} ${selectedVehicle?.model} — schema.org/Vehicle`}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Ready to embed inside your page &lt;head&gt; for Google Vehicle Listings
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleDownload}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Download</span>
            </button>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Copy Code</span>
                </>
              )}
            </button>
          </div>
        </div>

        <pre className="bg-slate-900 text-slate-100 p-5 overflow-auto text-xs font-mono leading-relaxed max-h-[600px]">
          <code>{codeOutput}</code>
        </pre>
      </section>
      </div>
    </div>
  );
}
