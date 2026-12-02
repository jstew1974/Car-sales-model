import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import type {
  BodyStyle,
  FuelType,
  LeadSource,
  LeadTemperature,
  SalesLead,
} from '../types/dealership';
import { extractKeywords } from '../utils/leadMatcher';

interface AddLeadModalProps {
  open: boolean;
  defaultCity: string;
  defaultAreaCode?: string;
  onClose: () => void;
  onAddLead: (lead: SalesLead) => void;
}

export function AddLeadModal({
  open,
  defaultCity,
  defaultAreaCode = '480',
  onClose,
  onAddLead,
}: AddLeadModalProps) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [city, setCity] = useState(defaultCity);
  const [searchQuery, setSearchQuery] = useState('');
  const [budgetMax, setBudgetMax] = useState('45000');
  const [source, setSource] = useState<LeadSource>('Google Vehicle Listing');
  const [preferredChannel, setPreferredChannel] = useState<'Phone' | 'SMS' | 'Email'>('SMS');
  const [desiredBodyStyle, setDesiredBodyStyle] = useState<BodyStyle | 'Any'>('Any');
  const [desiredFuel, setDesiredFuel] = useState<FuelType | 'Any'>('Any');
  const [temperature, setTemperature] = useState<LeadTemperature>('Hot');
  const [tradeInSummary, setTradeInSummary] = useState('');
  const [estimatedTradeValue, setEstimatedTradeValue] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      setCity(defaultCity);
    }
  }, [open, defaultCity]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Buyer name is required.');
      return;
    }
    if (!phone.trim() && !email.trim()) {
      setError('Provide at least a phone number or email address.');
      return;
    }
    if (!searchQuery.trim()) {
      setError('Enter the vehicle or SEO search query this buyer is looking for.');
      return;
    }

    const parsedBudget = Math.max(10000, Math.round(Number(budgetMax) || 45000));
    const parsedTrade = Number(estimatedTradeValue) || 0;
    const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    const newLead: SalesLead = {
      id: `lead-${Date.now()}`,
      name: name.trim(),
      phone: phone.trim() || `(${defaultAreaCode}) 555-0100`,
      email: email.trim() || 'pending@example.com',
      city: city.trim() || defaultCity,
      preferredChannel,
      source,
      searchQuery: searchQuery.trim(),
      searchKeywords: extractKeywords(searchQuery),
      searchedAt: 'Just now',
      pageViews: 3,
      budgetMax: parsedBudget,
      desiredBodyStyle,
      desiredFuel,
      tradeInSummary: tradeInSummary.trim() || undefined,
      estimatedTradeValue: parsedTrade > 0 ? Math.round(parsedTrade) : undefined,
      stage: 'New Lead',
      temperature,
      optedIn: true,
      notes: 'Captured directly into Meridian Auto Desk CRM.',
      activities: [
        {
          id: `act-${Date.now()}`,
          type: 'note',
          summary: `Lead captured via ${source} searching "${searchQuery.trim()}".`,
          timestamp: `Today, ${now}`,
        },
      ],
      tasks: [
        {
          id: `task-${Date.now()}`,
          title: `First-touch ${preferredChannel} outreach with matched lot vehicles`,
          dueLabel: 'Today · Urgent',
          completed: false,
        },
      ],
    };

    onAddLead(newLead);
    setName('');
    setPhone('');
    setEmail('');
    setSearchQuery('');
    setTradeInSummary('');
    setEstimatedTradeValue('');
    setError('');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-lead-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-xl overflow-hidden shadow-xl">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2 id="add-lead-title" className="font-display text-lg font-bold text-slate-900">
            Capture New Buyer Lead
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Capture New Buyer Lead dialog"
            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div
              role="alert"
              className="text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg px-3.5 py-2.5"
            >
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="lead-name" className="block text-xs font-medium text-slate-700 mb-1">
                Buyer Full Name
              </label>
              <input
                id="lead-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Jordan Patel"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>

            <div>
              <label htmlFor="lead-phone" className="block text-xs font-medium text-slate-700 mb-1">
                Phone Number
              </label>
              <input
                id="lead-phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder={`(${defaultAreaCode}) 555-0195`}
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
              />
            </div>

            <div>
              <label htmlFor="lead-email" className="block text-xs font-medium text-slate-700 mb-1">
                Email Address
              </label>
              <input
                id="lead-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="jordan.patel@example.com"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>

            <div>
              <label htmlFor="lead-city" className="block text-xs font-medium text-slate-700 mb-1">
                City / Market
              </label>
              <input
                id="lead-city"
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="lead-query" className="block text-xs font-medium text-slate-700 mb-1">
                SEO Search Query / Vehicle Interest
              </label>
              <input
                id="lead-query"
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={`e.g. used Lexus RX 350h hybrid SUV ${defaultCity} under 60k`}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>

            <div>
              <label htmlFor="lead-budget" className="block text-xs font-medium text-slate-700 mb-1">
                Max Budget ($)
              </label>
              <input
                id="lead-budget"
                type="number"
                value={budgetMax}
                onChange={(e) => setBudgetMax(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
              />
            </div>

            <div>
              <label htmlFor="lead-source" className="block text-xs font-medium text-slate-700 mb-1">
                Lead Source
              </label>
              <select
                id="lead-source"
                value={source}
                onChange={(e) => setSource(e.target.value as LeadSource)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                <option value="Google Vehicle Listing">Google Vehicle Listing</option>
                <option value="Organic Search VDP">Organic Search VDP</option>
                <option value="SEO Price-Drop Alert">SEO Price-Drop Alert</option>
                <option value="Local Search Chat">Local Search Chat</option>
                <option value="Showroom Walk-In">Showroom Walk-In</option>
              </select>
            </div>

            <div>
              <label htmlFor="lead-body" className="block text-xs font-medium text-slate-700 mb-1">
                Preferred Body Style
              </label>
              <select
                id="lead-body"
                value={desiredBodyStyle}
                onChange={(e) => setDesiredBodyStyle(e.target.value as BodyStyle | 'Any')}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                <option value="Any">Any</option>
                <option value="SUV">SUV</option>
                <option value="Hybrid SUV">Hybrid SUV</option>
                <option value="Electric SUV">Electric SUV</option>
                <option value="Truck">Truck</option>
                <option value="Sedan">Sedan</option>
                <option value="Coupe">Coupe</option>
              </select>
            </div>

            <div>
              <label htmlFor="lead-channel" className="block text-xs font-medium text-slate-700 mb-1">
                Preferred Contact &amp; Priority
              </label>
              <div className="grid grid-cols-2 gap-2">
                <select
                  id="lead-channel"
                  value={preferredChannel}
                  onChange={(e) =>
                    setPreferredChannel(e.target.value as 'Phone' | 'SMS' | 'Email')
                  }
                  className="px-2.5 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  <option value="SMS">SMS</option>
                  <option value="Phone">Phone</option>
                  <option value="Email">Email</option>
                </select>
                <select
                  aria-label="Lead priority"
                  value={temperature}
                  onChange={(e) => setTemperature(e.target.value as LeadTemperature)}
                  className="px-2.5 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  <option value="Hot">Hot</option>
                  <option value="Warm">Warm</option>
                  <option value="Nurture">Nurture</option>
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="lead-trade" className="block text-xs font-medium text-slate-700 mb-1">
                Trade-In Vehicle (Optional)
              </label>
              <input
                id="lead-trade"
                type="text"
                value={tradeInSummary}
                onChange={(e) => setTradeInSummary(e.target.value)}
                placeholder="e.g. 2020 Honda Pilot EX-L"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>

            <div>
              <label htmlFor="lead-trade-val" className="block text-xs font-medium text-slate-700 mb-1">
                Est. Trade Value ($)
              </label>
              <input
                id="lead-trade-val"
                type="number"
                value={estimatedTradeValue}
                onChange={(e) => setEstimatedTradeValue(e.target.value)}
                placeholder="18500"
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-sm font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 cursor-pointer"
            >
              Save to CRM
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
