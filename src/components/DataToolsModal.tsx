import { useRef, useState } from 'react';
import {
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Globe,
  RotateCcw,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type { SalesLead, Vehicle } from '../types/dealership';
import {
  getInventoryCsvTemplate,
  parseInventoryCsv,
  serializeInventoryToCsv,
  serializeLeadsToCsv,
} from '../utils/csvTransfer';

interface DataToolsModalProps {
  open: boolean;
  vehicles: Vehicle[];
  leads: SalesLead[];
  onClose: () => void;
  onImportVehicles: (vehicles: Vehicle[], mode: 'append' | 'replace') => void;
  onExportStandaloneHtml: () => void;
  onClearAllData: () => void;
  onRestoreSampleData: () => void;
}

function downloadTextFile(content: string, filename: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function DataToolsModal({
  open,
  vehicles,
  leads,
  onClose,
  onImportVehicles,
  onExportStandaloneHtml,
  onClearAllData,
  onRestoreSampleData,
}: DataToolsModalProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [importMode, setImportMode] = useState<'append' | 'replace'>('append');
  const [pasteText, setPasteText] = useState('');
  const [statusMessage, setStatusMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [confirmClear, setConfirmClear] = useState(false);

  if (!open) return null;

  const processCsvText = (raw: string) => {
    setErrorMessage('');
    setStatusMessage('');

    const result = parseInventoryCsv(raw);
    if (result.vehicles.length === 0) {
      setErrorMessage(
        result.errors[0] ||
          'No valid vehicles found. Include Year, Make, Model, and Price columns.'
      );
      return;
    }

    onImportVehicles(result.vehicles, importMode);
    setPasteText('');
    const skippedNote =
      result.errors.length > 0 ? ` (${result.errors.length} row(s) skipped)` : '';
    setStatusMessage(
      `${importMode === 'replace' ? 'Loaded' : 'Added'} ${result.vehicles.length} vehicle${
        result.vehicles.length === 1 ? '' : 's'
      } to your inventory${skippedNote}.`
    );
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      processCsvText(content);
      if (fileInputRef.current) fileInputRef.current.value = '';
    };
    reader.readAsText(file);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60"
      role="dialog"
      aria-modal="true"
      aria-labelledby="data-tools-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-xl max-h-[90vh] flex flex-col overflow-hidden shadow-xl">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div>
            <h2 id="data-tools-title" className="font-display text-lg font-bold text-slate-900">
              Import &amp; Export Your Data
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Load your real lot inventory, download spreadsheets, or save an offline copy
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Import and Export"
            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <div className="p-6 space-y-6 overflow-y-auto">
          {/* 1. Import Inventory CSV */}
          <section className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-slate-900">
                1. Import Your Dealership Inventory (CSV)
              </h3>
              <button
                type="button"
                onClick={() =>
                  downloadTextFile(
                    getInventoryCsvTemplate(),
                    'inventory-template.csv',
                    'text/csv;charset=utf-8'
                  )
                }
                className="text-xs font-semibold text-blue-700 hover:underline cursor-pointer"
              >
                Download Sample CSV
              </button>
            </div>

            <p className="text-xs text-slate-500">
              Upload any spreadsheet with <strong className="text-slate-700">Year, Make, Model, Price</strong> (plus optional VIN, Mileage, Days on Lot, Color).
            </p>

            <div className="flex flex-wrap items-center gap-3">
              <div className="inline-flex p-0.5 bg-slate-100 rounded-lg text-xs">
                <button
                  type="button"
                  onClick={() => setImportMode('append')}
                  className={`px-3 py-1.5 font-medium rounded-md cursor-pointer ${
                    importMode === 'append'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600'
                  }`}
                >
                  Add to Current Lot
                </button>
                <button
                  type="button"
                  onClick={() => setImportMode('replace')}
                  className={`px-3 py-1.5 font-medium rounded-md cursor-pointer ${
                    importMode === 'replace'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600'
                  }`}
                >
                  Replace Sample Lot
                </button>
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,text/csv"
                onChange={handleFileChange}
                className="hidden"
                id="csv-file-upload"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Choose CSV File</span>
              </button>
            </div>

            <div className="space-y-2">
              <label htmlFor="csv-paste-input" className="block text-xs font-medium text-slate-600">
                Or paste CSV rows directly
              </label>
              <textarea
                id="csv-paste-input"
                rows={3}
                value={pasteText}
                onChange={(e) => setPasteText(e.target.value)}
                placeholder={'Year,Make,Model,Trim,Price,Mileage,DaysOnLot\n2024,Honda,CR-V,EX-L,34900,11400,18'}
                className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700"
              />
              {pasteText.trim().length > 0 && (
                <button
                  type="button"
                  onClick={() => processCsvText(pasteText)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Import Pasted Vehicles</span>
                </button>
              )}
            </div>

            {statusMessage && (
              <p className="text-xs font-medium text-emerald-700 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{statusMessage}</span>
              </p>
            )}
            {errorMessage && (
              <p role="alert" className="text-xs font-medium text-red-700">
                {errorMessage}
              </p>
            )}
          </section>

          {/* 2. Export Data */}
          <section className="pt-5 border-t border-slate-200 space-y-3">
            <h3 className="text-sm font-bold text-slate-900">2. Export &amp; Back Up</h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  downloadTextFile(
                    serializeLeadsToCsv(leads),
                    'my-sales-leads.csv',
                    'text/csv;charset=utf-8'
                  );
                  setStatusMessage(`Exported ${leads.length} leads to CSV.`);
                }}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
              >
                <FileSpreadsheet className="w-4 h-4 text-blue-700 shrink-0" aria-hidden="true" />
                <span>Leads CSV ({leads.length})</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  downloadTextFile(
                    serializeInventoryToCsv(vehicles),
                    'lot-inventory.csv',
                    'text/csv;charset=utf-8'
                  );
                  setStatusMessage(`Exported ${vehicles.length} vehicles to CSV.`);
                }}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
              >
                <Download className="w-4 h-4 text-blue-700 shrink-0" aria-hidden="true" />
                <span>Inventory CSV ({vehicles.length})</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onExportStandaloneHtml();
                  setStatusMessage('Downloaded single-file offline HTML app.');
                }}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
              >
                <Globe className="w-4 h-4 text-blue-700 shrink-0" aria-hidden="true" />
                <span>Offline HTML App</span>
              </button>
            </div>
          </section>

          {/* 3. Start Fresh vs Sample Data */}
          <section className="pt-5 border-t border-slate-200 space-y-3">
            <h3 className="text-sm font-bold text-slate-900">3. Workspace Data</h3>
            <p className="text-xs text-slate-500">
              Ready to go live with your own store? Clear the sample cars and leads to start with a clean slate, or restore demo data anytime.
            </p>
            <div className="flex flex-wrap items-center gap-2.5">
              {!confirmClear ? (
                <button
                  type="button"
                  onClick={() => setConfirmClear(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-red-700 bg-white border border-red-200 rounded-lg hover:bg-red-50 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Start Fresh (Clear Sample Data)</span>
                </button>
              ) : (
                <div className="inline-flex items-center gap-2 bg-red-50 border border-red-200 rounded-lg px-3 py-1.5">
                  <span className="text-xs font-medium text-red-800">Clear all cars &amp; leads?</span>
                  <button
                    type="button"
                    onClick={() => {
                      onClearAllData();
                      setConfirmClear(false);
                      setStatusMessage('Workspace cleared — ready for your real cars and buyers.');
                    }}
                    className="px-2.5 py-1 text-xs font-semibold text-white bg-red-700 rounded hover:bg-red-800 cursor-pointer"
                  >
                    Yes, Clear
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClear(false)}
                    className="text-xs text-slate-600 hover:text-slate-900 cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              )}

              <button
                type="button"
                onClick={() => {
                  onRestoreSampleData();
                  setConfirmClear(false);
                  setStatusMessage('Restored sample inventory and local buyer leads.');
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Restore Sample Data</span>
              </button>
            </div>
          </section>
        </div>

        <div className="px-6 py-3.5 border-t border-slate-200 bg-slate-50/70 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
