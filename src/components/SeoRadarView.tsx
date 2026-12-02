import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Building2,
  Calculator,
  CheckCircle2,
  Compass,
  ExternalLink,
  Mail,
  MapPin,
  MessageSquare,
  Phone,
  Search,
  Upload,
  Users,
  X,
} from 'lucide-react';
import type { DealerProfile, SalesLead, Vehicle } from '../types/dealership';
import { buildQuickContactLinks } from '../utils/csvTransfer';
import {
  buildSeoDemandInsights,
  findMatchingLeadsForVehicle,
  generateOutreachTemplates,
  matchVehiclesForLead,
} from '../utils/leadMatcher';
import {
  buildLocalSeoKeywords,
  getDealerDocFee,
  getDealerTaxRate,
  getLocalMarketDefaults,
} from '../utils/marketLocalization';
import { formatCurrency, formatNumber } from '../utils/inventoryUtils';
import { VehicleThumb } from './VehicleThumb';

interface SeoRadarViewProps {
  leads: SalesLead[];
  vehicles: Vehicle[];
  dealer: DealerProfile;
  storeConfigured: boolean;
  showQuickStart: boolean;
  tourCompleted: boolean;
  onStartTour: () => void;
  onDismissQuickStart: () => void;
  filterVehicleId?: string | null;
  onClearVehicleFilter: () => void;
  onOpenLeadInCrm: (leadId: string) => void;
  onDeskLeadVehicle: (vehicleId: string, lead: SalesLead) => void;
  onOpenAddLead: () => void;
  onOpenDealerSetup: () => void;
  onOpenDataTools: () => void;
  onLogQuickContact: (leadId: string, channel: 'call' | 'sms' | 'email', summary: string) => void;
}

export function SeoRadarView({
  leads,
  vehicles,
  dealer,
  storeConfigured,
  showQuickStart,
  tourCompleted,
  onStartTour,
  onDismissQuickStart,
  filterVehicleId,
  onClearVehicleFilter,
  onOpenLeadInCrm,
  onDeskLeadVehicle,
  onOpenAddLead,
  onOpenDealerSetup,
  onOpenDataTools,
  onLogQuickContact,
}: SeoRadarViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [cityFilter, setCityFilter] = useState<string>('all');
  const [segment, setSegment] = useState<'all' | 'hot' | 'aged-match' | 'uncontacted'>('all');

  const market = dealer.market ?? getLocalMarketDefaults(dealer.city, dealer.state);
  const localTax = getDealerTaxRate(dealer);
  const localDoc = getDealerDocFee(dealer);
  const localSeoKeywords = useMemo(
    () => buildLocalSeoKeywords(dealer, vehicles),
    [dealer, vehicles]
  );

  const availableCities = useMemo(() => {
    const activeCities = leads
      .filter((l) => l.stage !== 'Lost' && l.stage !== 'Closed Won')
      .map((l) => l.city);
    return Array.from(new Set(activeCities));
  }, [leads]);

  const filterVehicle = useMemo(
    () => (filterVehicleId ? vehicles.find((v) => v.id === filterVehicleId) ?? null : null),
    [filterVehicleId, vehicles]
  );

  const demandInsights = useMemo(
    () => buildSeoDemandInsights(leads, vehicles),
    [leads, vehicles]
  );

  const activeLeadsWithMatches = useMemo(() => {
    let baseLeads = leads.filter((l) => l.stage !== 'Lost' && l.stage !== 'Closed Won');

    if (filterVehicle) {
      const matchedIds = new Set(
        findMatchingLeadsForVehicle(filterVehicle, baseLeads).map((m) => m.lead.id)
      );
      baseLeads = baseLeads.filter((l) => matchedIds.has(l.id));
    }

    const q = searchQuery.trim().toLowerCase();

    return baseLeads
      .map((lead) => ({
        lead,
        matches: matchVehiclesForLead(lead, vehicles, 2),
      }))
      .filter(({ lead, matches }) => {
        if (cityFilter !== 'all' && lead.city !== cityFilter) return false;
        if (segment === 'hot' && lead.temperature !== 'Hot') return false;
        if (segment === 'uncontacted' && lead.stage !== 'New Lead') return false;
        if (segment === 'aged-match' && !matches[0]?.isAgedBonus) return false;

        if (!q) return true;
        const searchable = [
          lead.name,
          lead.city,
          lead.phone,
          lead.email,
          lead.searchQuery,
          lead.searchKeywords.join(' '),
          lead.source,
          ...matches.map((m) => `${m.vehicle.year} ${m.vehicle.make} ${m.vehicle.model}`),
        ]
          .join(' ')
          .toLowerCase();

        return q.split(/\s+/).every((token) => searchable.includes(token));
      });
  }, [leads, vehicles, filterVehicle, searchQuery, cityFilter, segment]);

  const totalActiveSearchers = leads.filter(
    (l) => l.stage !== 'Closed Won' && l.stage !== 'Lost'
  ).length;
  const uncontactedCount = leads.filter((l) => l.stage === 'New Lead').length;
  const agedMatchesCount = useMemo(
    () =>
      leads.filter((l) => {
        if (l.stage === 'Closed Won' || l.stage === 'Lost') return false;
        return Boolean(matchVehiclesForLead(l, vehicles, 1)[0]?.isAgedBonus);
      }).length,
    [leads, vehicles]
  );

  const firstUncontactedLead = leads.find((l) => l.stage === 'New Lead') ?? leads[0];

  return (
    <div className="space-y-6">
      {/* Simple 3-Step Day-One Launch Strip */}
      {showQuickStart && (
        <section
          aria-label="Quick start setup"
          className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5"
        >
          <div className="flex flex-wrap items-start justify-between gap-3 mb-3.5">
            <div>
              <h2 className="font-display text-sm font-bold text-slate-900">
                Get Ready to Sell in 3 Quick Steps
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Set your store, upload your lot, and call or text your first matched buyer.
              </p>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={onStartTour}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-blue-700 bg-blue-50/70 border border-blue-200 rounded-lg hover:bg-blue-100/70 transition-colors whitespace-nowrap cursor-pointer"
              >
                <Compass className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{tourCompleted ? 'Replay App Tour' : 'Take 60-Second Tour'}</span>
              </button>
              <button
                type="button"
                onClick={onDismissQuickStart}
                aria-label="Dismiss quick start checklist"
                className="text-xs font-medium text-slate-400 hover:text-slate-700 cursor-pointer shrink-0"
              >
                Hide
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <button
              type="button"
              onClick={onOpenDealerSetup}
              className="flex items-center justify-between gap-3 p-3 text-left rounded-lg border border-slate-200 hover:border-blue-600 hover:bg-blue-50/30 transition-colors cursor-pointer"
            >
              <div className="min-w-0">
                <p className="text-xs font-semibold text-slate-900 flex items-center gap-1.5">
                  {storeConfigured ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" aria-hidden="true" />
                  ) : (
                    <span className="font-mono text-blue-700">1.</span>
                  )}
                  <span className="truncate">Set Your Store &amp; City</span>
                </p>
                <p className="text-xs text-slate-500 mt-0.5 truncate">
                  {dealer.name} · {dealer.city}, {dealer.state}
                </p>
              </div>
              <span className="text-xs font-semibold text-blue-700 shrink-0">
                {storeConfigured ? 'Edit' : 'Set Up'}
              </span>
            </button>

            <button
              type="button"
              onClick={onOpenDataTools}
              className="flex items-center justify-between gap-3 p-3 text-left rounded-lg border border-slate-200 hover:border-blue-600 hover:bg-blue-50/30 transition-colors cursor-pointer"
            >
              <div className="min-w-0">
                <p className="text-xs font-semibold text-slate-900 flex items-center gap-1.5">
                  <span className="font-mono text-blue-700">2.</span>
                  <span className="truncate">Load Your Lot Inventory</span>
                </p>
                <p className="text-xs text-slate-500 mt-0.5 truncate">
                  {vehicles.length} cars loaded · Upload CSV anytime
                </p>
              </div>
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 shrink-0">
                <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                <span>CSV</span>
              </span>
            </button>

            <button
              type="button"
              onClick={() =>
                firstUncontactedLead
                  ? onOpenLeadInCrm(firstUncontactedLead.id)
                  : onOpenAddLead()
              }
              className="flex items-center justify-between gap-3 p-3 text-left rounded-lg border border-slate-200 hover:border-blue-600 hover:bg-blue-50/30 transition-colors cursor-pointer"
            >
              <div className="min-w-0">
                <p className="text-xs font-semibold text-slate-900 flex items-center gap-1.5">
                  <span className="font-mono text-blue-700">3.</span>
                  <span className="truncate">Contact Your First Buyer</span>
                </p>
                <p className="text-xs text-slate-500 mt-0.5 truncate">
                  {firstUncontactedLead
                    ? `${firstUncontactedLead.name} (${firstUncontactedLead.city})`
                    : 'Add your first buyer lead'}
                </p>
              </div>
              <span className="text-xs font-semibold text-blue-700 shrink-0">Open</span>
            </button>
          </div>
        </section>
      )}

      {/* Clean 3-Stat Summary Strip */}
      <section
        aria-label="Buyer summary metrics"
        className="grid grid-cols-1 sm:grid-cols-3 bg-white border border-slate-200 rounded-xl divide-y sm:divide-y-0 sm:divide-x divide-slate-200"
      >
        <div className="p-5">
          <p className="text-xs font-medium text-slate-500">Local Buyers Searching</p>
          <p className="mt-1.5 font-display text-2xl font-bold text-slate-900 tabular-nums">
            {totalActiveSearchers}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Matched to your {dealer.city} lot inventory
          </p>
        </div>

        <div className="p-5">
          <p className="text-xs font-medium text-slate-500">Waiting for First Call</p>
          <p className="mt-1.5 font-display text-2xl font-bold text-blue-700 tabular-nums">
            {uncontactedCount}
          </p>
          <p className="mt-1 text-xs text-slate-500">Reach out first to win the appointment</p>
        </div>

        <div className="p-5">
          <p className="text-xs font-medium text-slate-500">Matched to 60+ Day Cars</p>
          <p className="mt-1.5 font-display text-2xl font-bold text-amber-700 tabular-nums">
            {agedMatchesCount}
          </p>
          <p className="mt-1 text-xs text-slate-500">Priority shoppers for aging lot units</p>
        </div>
      </section>

      {/* Active vehicle reverse-match banner if jumped from Inventory */}
      {filterVehicle && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-blue-50/70 border border-blue-200 rounded-xl px-5 py-3.5">
          <p className="text-sm text-slate-800">
            Showing shoppers looking for a match to your{' '}
            <strong className="font-semibold text-blue-900">
              {filterVehicle.year} {filterVehicle.make} {filterVehicle.model} {filterVehicle.trim}
            </strong>{' '}
            ({formatCurrency(filterVehicle.price)})
          </p>
          <button
            type="button"
            onClick={onClearVehicleFilter}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-800 hover:text-blue-950 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Show all buyers</span>
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left/Main: Searchable Local Buyer List */}
        <section className="xl:col-span-8 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="p-4 sm:p-5 border-b border-slate-200 space-y-3">
            <div>
              <h2 className="font-display text-base font-bold text-slate-900">
                People Searching for Cars Near {dealer.city}, {dealer.state}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Tap Call or Text to reach a shopper immediately with their matched car from {dealer.name}
              </p>
            </div>

            <div className="space-y-2.5">
              <div className="flex flex-col sm:flex-row gap-2.5">
                <div className="relative flex-1 min-w-0">
                  <label htmlFor="radar-search" className="sr-only">
                    Search shoppers by car, keyword, name, or city
                  </label>
                  <Search
                    className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    id="radar-search"
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search by car (SUV, Honda, Audi), buyer name, or phone..."
                    className="w-full pl-10 pr-4 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700"
                  />
                </div>

                <div className="sm:w-48 shrink-0">
                  <label htmlFor="radar-city-filter" className="sr-only">
                    Filter buyers by city
                  </label>
                  <select
                    id="radar-city-filter"
                    value={cityFilter}
                    onChange={(e) => setCityFilter(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700"
                  >
                    <option value="all">All {dealer.state} Area Cities</option>
                    {availableCities.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div
                role="tablist"
                aria-label="Filter buyer list"
                className="grid grid-cols-2 sm:inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg"
              >
                {(
                  [
                    ['all', 'All Buyers'],
                    ['uncontacted', `Not Called Yet (${uncontactedCount})`],
                    ['hot', 'Hot Buyers'],
                    ['aged-match', '60+ Day Car Match'],
                  ] as const
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    role="tab"
                    aria-selected={segment === id}
                    onClick={() => setSegment(id)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 text-center cursor-pointer ${
                      segment === id
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {activeLeadsWithMatches.length === 0 ? (
            <div className="py-14 px-6 text-center">
              <p className="font-display text-base font-semibold text-slate-900">
                No buyers match your current filter
              </p>
              <p className="mt-1 text-sm text-slate-500">
                Reset your filters or add a new buyer lead to start tracking them.
              </p>
              <div className="mt-4 flex items-center justify-center gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setCityFilter('all');
                    setSegment('all');
                    onClearVehicleFilter();
                  }}
                  className="px-4 py-2 text-xs font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 cursor-pointer"
                >
                  Show All Buyers
                </button>
                <button
                  type="button"
                  onClick={onOpenAddLead}
                  className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
                >
                  Add Buyer
                </button>
              </div>
            </div>
          ) : (
            <div className="divide-y divide-slate-200">
              {activeLeadsWithMatches.map(({ lead, matches }) => {
                const topMatch = matches[0];
                const outreach = generateOutreachTemplates(lead, topMatch?.vehicle, dealer);
                const links = buildQuickContactLinks(
                  lead,
                  outreach.sms,
                  outreach.emailSubject,
                  outreach.emailBody
                );

                return (
                  <article key={lead.id} className="p-5 space-y-3.5 hover:bg-slate-50/50 transition-colors">
                    {/* Top Row: Buyer Name, Search, Budget, Status */}
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2.5">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
                          <h3 className="font-display text-base font-bold text-slate-900">
                            {lead.name}
                          </h3>
                          <span className="text-xs text-slate-500">
                            {lead.city} · {lead.searchedAt}
                          </span>
                        </div>
                        <p className="mt-1 text-sm text-slate-800">
                          Looking for:{' '}
                          <span className="font-medium text-slate-900">“{lead.searchQuery}”</span>
                        </p>
                        <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600 tabular-nums">
                          <span className="font-mono">{lead.phone}</span>
                          <span className="font-mono">{lead.email}</span>
                          <span className="text-slate-500">
                            Budget up to{' '}
                            <strong className="font-mono text-slate-800">
                              {formatCurrency(lead.budgetMax)}
                            </strong>
                            {lead.tradeInSummary ? ` · Trade: ${lead.tradeInSummary}` : ''}
                          </span>
                        </div>
                      </div>

                      <div className="flex sm:flex-col items-center sm:items-end gap-1.5 shrink-0">
                        <span
                          className={`text-xs font-semibold whitespace-nowrap ${
                            lead.temperature === 'Hot'
                              ? 'text-red-700'
                              : lead.temperature === 'Warm'
                              ? 'text-amber-700'
                              : 'text-slate-600'
                          }`}
                        >
                          {lead.temperature} · {lead.stage}
                        </span>
                        <span className="text-xs text-slate-500">
                          Prefers {lead.preferredChannel}
                        </span>
                      </div>
                    </div>

                    {/* Matched Car + Direct One-Click Actions */}
                    {topMatch ? (
                      <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5 space-y-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <VehicleThumb vehicle={topMatch.vehicle} size="sm" />
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-semibold text-slate-900 truncate">
                              Best Match: {topMatch.vehicle.year} {topMatch.vehicle.make}{' '}
                              {topMatch.vehicle.model} {topMatch.vehicle.trim}
                            </p>
                            <p className="text-xs text-slate-600 mt-0.5 font-mono tabular-nums flex flex-wrap items-center gap-x-2 gap-y-0.5">
                              <span>
                                {formatCurrency(topMatch.vehicle.price)} ·{' '}
                                {formatNumber(topMatch.vehicle.mileage)} mi ·{' '}
                                {topMatch.vehicle.daysOnLot}d on lot
                              </span>
                              {topMatch.isAgedBonus && (
                                <span className="font-sans font-semibold text-red-700 inline-flex items-center gap-1 whitespace-nowrap">
                                  <AlertTriangle className="w-3 h-3" aria-hidden="true" />
                                  60+ days on lot
                                </span>
                              )}
                            </p>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 pt-2.5 border-t border-slate-200/80">
                          <a
                            href={links.telHref}
                            onClick={() =>
                              onLogQuickContact(
                                lead.id,
                                'call',
                                `Started phone call with ${lead.name} about ${topMatch.vehicle.year} ${topMatch.vehicle.make} ${topMatch.vehicle.model}.`
                              )
                            }
                            aria-label={`Call ${lead.name}`}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-blue-700 rounded-md hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0"
                          >
                            <Phone className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Call</span>
                          </a>

                          <a
                            href={links.smsHref}
                            onClick={() =>
                              onLogQuickContact(
                                lead.id,
                                'sms',
                                `Opened pre-written text message to ${lead.name} for ${topMatch.vehicle.year} ${topMatch.vehicle.make} ${topMatch.vehicle.model}.`
                              )
                            }
                            aria-label={`Text ${lead.name}`}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
                          >
                            <MessageSquare className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Text</span>
                          </a>

                          <button
                            type="button"
                            onClick={() => onOpenLeadInCrm(lead.id)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            <Users className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Work Lead</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => onDeskLeadVehicle(topMatch.vehicle.id, lead)}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            <Calculator className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Payment</span>
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="bg-amber-50/70 border border-amber-200 rounded-lg px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
                        <span className="text-amber-900">
                          No exact match under {formatCurrency(lead.budgetMax)} in stock yet.
                        </span>
                        <div className="flex items-center gap-3">
                          <a
                            href={links.mailtoHref}
                            onClick={() =>
                              onLogQuickContact(
                                lead.id,
                                'email',
                                `Opened email follow-up to ${lead.name}.`
                              )
                            }
                            className="inline-flex items-center gap-1 font-semibold text-slate-700 hover:text-slate-900"
                          >
                            <Mail className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Email</span>
                          </a>
                          <button
                            type="button"
                            onClick={() => onOpenLeadInCrm(lead.id)}
                            className="font-semibold text-blue-700 hover:text-blue-900 whitespace-nowrap cursor-pointer"
                          >
                            Open in Pipeline
                          </button>
                        </div>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* Right Rail: Your Local Market + Top Buyer Searches */}
        <aside className="xl:col-span-4 space-y-6">
          <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-blue-700">
                  <MapPin className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>
                    {dealer.city}, {dealer.state} Market
                  </span>
                </div>
                <h2 className="font-display text-sm font-bold text-slate-900 mt-1 truncate">
                  {dealer.name}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5 truncate">
                  {dealer.streetAddress} · {dealer.phone}
                </p>
              </div>
              <button
                type="button"
                onClick={onOpenDealerSetup}
                className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:text-blue-900 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Building2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Change</span>
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-3 border-t border-slate-100 text-xs">
              <div>
                <span className="text-slate-500 block">Local Sales Tax</span>
                <span className="font-mono font-semibold text-slate-900 tabular-nums mt-0.5 block">
                  {localTax}%
                </span>
              </div>
              <div>
                <span className="text-slate-500 block">Typical Doc Fee</span>
                <span className="font-mono font-semibold text-slate-900 tabular-nums mt-0.5 block">
                  {formatCurrency(localDoc)}
                </span>
              </div>
            </div>

            {market.marketNotes && (
              <p className="text-xs text-slate-600 leading-relaxed pt-3 border-t border-slate-100">
                {market.marketNotes}
              </p>
            )}

            <div className="pt-3 border-t border-slate-100 space-y-1.5">
              <p className="text-xs font-semibold text-slate-600">
                Top Local Search Phrases
              </p>
              <ul className="space-y-1">
                {localSeoKeywords.slice(0, 4).map((kw) => (
                  <li key={kw} className="text-xs text-slate-700 truncate">
                    • {kw}
                  </li>
                ))}
              </ul>
            </div>

            {market.groundingSources && market.groundingSources.length > 0 && (
              <div className="pt-3 border-t border-slate-100 space-y-1">
                <p className="text-xs font-semibold text-slate-600">Verified Sources</p>
                <div className="space-y-1">
                  {market.groundingSources.slice(0, 3).map((src) => (
                    <a
                      key={src.uri}
                      href={src.uri}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-1.5 text-xs text-blue-700 hover:underline truncate"
                    >
                      <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
                      <span className="truncate">{src.title}</span>
                    </a>
                  ))}
                </div>
              </div>
            )}
          </section>

          <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200">
              <h2 className="font-display text-base font-bold text-slate-900">
                What Buyers Are Searching
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Click any term to filter matching shoppers
              </p>
            </div>
            <div className="divide-y divide-slate-100">
              {demandInsights.map((item) => (
                <button
                  key={item.keyword}
                  type="button"
                  onClick={() =>
                    setSearchQuery((prev) => (prev === item.keyword ? '' : item.keyword))
                  }
                  className="w-full px-5 py-3 flex items-center justify-between gap-3 text-left hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  <div>
                    <p className="text-sm font-semibold text-slate-900 capitalize">
                      {item.keyword}
                    </p>
                    <p className="text-xs text-slate-500 tabular-nums mt-0.5">
                      {item.searcherCount} {item.searcherCount === 1 ? 'buyer' : 'buyers'} ·{' '}
                      {item.matchingStockCount} in stock
                    </p>
                  </div>
                  <span
                    className={`text-xs font-semibold whitespace-nowrap ${
                      item.status === 'Inventory Gap'
                        ? 'text-red-700'
                        : item.status === 'High Demand'
                        ? 'text-blue-700'
                        : 'text-emerald-700'
                    }`}
                  >
                    {item.status}
                  </span>
                </button>
              ))}
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}
