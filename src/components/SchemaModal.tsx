import { useEffect, useState } from 'react';
import { Check, CheckCircle2, Copy, Download, X } from 'lucide-react';
import type { DealerProfile, Vehicle } from '../types/dealership';
import {
  generateVehicleJsonLdString,
  generateVehicleScriptTag,
  validateVehicleSchema,
} from '../utils/schemaGenerator';

interface SchemaModalProps {
  vehicle: Vehicle | null;
  dealer: DealerProfile;
  onUpdateDealer: (dealer: DealerProfile) => void;
  onClose: () => void;
}

export function SchemaModal({
  vehicle,
  dealer,
  onUpdateDealer,
  onClose,
}: SchemaModalProps) {
  const [copiedMode, setCopiedMode] = useState<'json' | 'script' | null>(null);
  const [wrapInScript, setWrapInScript] = useState(true);

  useEffect(() => {
    if (!vehicle) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [vehicle, onClose]);

  if (!vehicle) return null;

  const jsonOutput = generateVehicleJsonLdString(vehicle, dealer);
  const scriptOutput = generateVehicleScriptTag(vehicle, dealer);
  const displayedCode = wrapInScript ? scriptOutput : jsonOutput;
  const validations = validateVehicleSchema(vehicle, dealer);

  const handleCopy = async (mode: 'json' | 'script') => {
    const text = mode === 'script' ? scriptOutput : jsonOutput;
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Fallback for non-HTTPS clipboard contexts
      const area = document.createElement('textarea');
      area.value = text;
      document.body.appendChild(area);
      area.select();
      document.execCommand('copy');
      document.body.removeChild(area);
    }
    setCopiedMode(mode);
    setTimeout(() => setCopiedMode(null), 1800);
  };

  const handleDownload = () => {
    const blob = new Blob([jsonOutput], { type: 'application/ld+json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `vehicle-schema-${vehicle.vin.toLowerCase()}.jsonld`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60"
      role="dialog"
      aria-modal="true"
      aria-labelledby="schema-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden shadow-xl">
        <div className="px-6 py-4 border-b border-slate-200 flex items-start justify-between gap-4">
          <div>
            <h2
              id="schema-modal-title"
              className="font-display text-lg font-bold text-slate-900"
            >
              Schema.org Vehicle JSON-LD
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {vehicle.year} {vehicle.make} {vehicle.model} {vehicle.trim} · VIN{' '}
              <span className="font-mono">{vehicle.vin}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Schema.org JSON-LD dialog"
            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-5">
          {/* Quick Dealer Attribution Inputs */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="schema-dealer-name"
                className="block text-xs font-medium text-slate-600 mb-1"
              >
                Seller Name (AutoDealer)
              </label>
              <input
                id="schema-dealer-name"
                type="text"
                value={dealer.name}
                onChange={(e) => onUpdateDealer({ ...dealer, name: e.target.value })}
                className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700"
              />
            </div>
            <div>
              <label
                htmlFor="schema-dealer-url"
                className="block text-xs font-medium text-slate-600 mb-1"
              >
                Dealership Base URL
              </label>
              <input
                id="schema-dealer-url"
                type="url"
                value={dealer.websiteUrl}
                onChange={(e) => onUpdateDealer({ ...dealer, websiteUrl: e.target.value })}
                className="w-full px-3 py-1.5 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700"
              />
            </div>
          </div>

          {/* Google Vehicle Listing Validation Checks */}
          <div className="border border-slate-200 rounded-lg p-3.5 bg-slate-50/70">
            <p className="text-xs font-semibold text-slate-700 mb-2">
              Google Vehicle Listing Structured Data Checks
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1.5 text-xs">
              {validations.map((item) => (
                <div key={item.field} className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-slate-700">
                    <CheckCircle2
                      className={`w-3.5 h-3.5 shrink-0 ${
                        item.valid ? 'text-emerald-700' : 'text-red-700'
                      }`}
                      aria-hidden="true"
                    />
                    <span>{item.label}</span>
                  </span>
                  <span className="font-mono text-slate-500 truncate">{item.detail}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Output Format Switch & Code Block */}
          <div>
            <div className="flex items-center justify-between gap-3 mb-2">
              <div className="inline-flex p-0.5 bg-slate-100 rounded-lg">
                <button
                  type="button"
                  onClick={() => setWrapInScript(true)}
                  className={`px-3 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                    wrapInScript ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                  }`}
                >
                  HTML &lt;script&gt; Tag
                </button>
                <button
                  type="button"
                  onClick={() => setWrapInScript(false)}
                  className={`px-3 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                    !wrapInScript ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                  }`}
                >
                  Raw JSON-LD
                </button>
              </div>
              <span className="text-xs text-slate-500">
                Paste inside <code className="font-mono">&lt;head&gt;</code> of the VDP page
              </span>
            </div>

            <pre className="bg-slate-900 text-slate-100 rounded-lg p-4 overflow-x-auto text-xs font-mono leading-relaxed max-h-80">
              <code>{displayedCode}</code>
            </pre>
          </div>
        </div>

        <div className="px-6 py-4 border-t border-slate-200 bg-slate-50/70 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={handleDownload}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            <span>Download .jsonld</span>
          </button>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => handleCopy('json')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer"
            >
              {copiedMode === 'json' ? (
                <>
                  <Check className="w-4 h-4 text-emerald-700" aria-hidden="true" />
                  <span>Copied JSON</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" aria-hidden="true" />
                  <span>Copy JSON</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => handleCopy('script')}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors cursor-pointer"
            >
              {copiedMode === 'script' ? (
                <>
                  <Check className="w-4 h-4" aria-hidden="true" />
                  <span>Copied &lt;script&gt; Tag</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" aria-hidden="true" />
                  <span>Copy Ready-to-Use Tag</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
