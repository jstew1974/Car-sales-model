import { useMemo, useState } from 'react';
import {
  ArrowRight,
  Calculator,
  CalendarCheck,
  Check,
  CheckSquare,
  Copy,
  Mail,
  MessageSquare,
  Phone,
  Plus,
  Search,
  Square,
  UserPlus,
} from 'lucide-react';
import type {
  CrmStage,
  DealerProfile,
  LeadActivity,
  SalesLead,
  Vehicle,
} from '../types/dealership';
import {
  CRM_STAGES,
  computeCrmSummary,
  filterLeads,
  getNextStage,
} from '../utils/crmUtils';
import { buildQuickContactLinks } from '../utils/csvTransfer';
import {
  generateOutreachTemplates,
  matchVehiclesForLead,
} from '../utils/leadMatcher';
import { formatCurrency, formatNumber } from '../utils/inventoryUtils';
import { VehicleThumb } from './VehicleThumb';

interface CrmViewProps {
  leads: SalesLead[];
  vehicles: Vehicle[];
  dealer: DealerProfile;
  selectedLeadId: string;
  onSelectLeadId: (id: string) => void;
  onUpdateLeadStage: (leadId: string, stage: CrmStage) => void;
  onLogLeadActivity: (
    leadId: string,
    type: LeadActivity['type'],
    summary: string,
    autoAdvanceContacted?: boolean
  ) => void;
  onToggleTask: (leadId: string, taskId: string) => void;
  onAddTask: (leadId: string, title: string, dueLabel: string) => void;
  onDeskLeadVehicle: (vehicleId: string, lead: SalesLead) => void;
  onBookAppointmentForLead: (lead: SalesLead, vehicle?: Vehicle) => void;
  onOpenAddLead: () => void;
}

export function CrmView({
  leads,
  vehicles,
  dealer,
  selectedLeadId,
  onSelectLeadId,
  onUpdateLeadStage,
  onLogLeadActivity,
  onToggleTask,
  onAddTask,
  onDeskLeadVehicle,
  onBookAppointmentForLead,
  onOpenAddLead,
}: CrmViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [stageFilter, setStageFilter] = useState<'all' | CrmStage>('all');
  const [scriptTab, setScriptTab] = useState<'call' | 'sms' | 'email'>('sms');
  const [copiedScript, setCopiedScript] = useState(false);

  const [newNote, setNewNote] = useState('');
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskDue, setNewTaskDue] = useState('Today · 5:00 PM');
  const [bookingConfirmedFor, setBookingConfirmedFor] = useState<string | null>(null);

  const summary = useMemo(() => computeCrmSummary(leads), [leads]);

  const visibleLeads = useMemo(
    () => filterLeads(leads, searchQuery, stageFilter),
    [leads, searchQuery, stageFilter]
  );

  const activeLead = useMemo(
    () =>
      leads.find((l) => l.id === selectedLeadId) ??
      visibleLeads[0] ??
      leads[0] ??
      null,
    [leads, selectedLeadId, visibleLeads]
  );

  const matchedVehicles = useMemo(
    () => (activeLead ? matchVehiclesForLead(activeLead, vehicles, 3) : []),
    [activeLead, vehicles]
  );

  const topVehicle = matchedVehicles[0]?.vehicle;

  const templates = useMemo(
    () =>
      activeLead
        ? generateOutreachTemplates(activeLead, topVehicle, dealer)
        : null,
    [activeLead, topVehicle, dealer]
  );

  const quickLinks = useMemo(
    () =>
      activeLead && templates
        ? buildQuickContactLinks(
            activeLead,
            templates.sms,
            templates.emailSubject,
            templates.emailBody
          )
        : null,
    [activeLead, templates]
  );

  const handleCopyAndLogOutreach = async () => {
    if (!activeLead || !templates) return;
    const textToCopy =
      scriptTab === 'sms'
        ? templates.sms
        : scriptTab === 'call'
        ? templates.callScript
        : `Subject: ${templates.emailSubject}\n\n${templates.emailBody}`;

    try {
      await navigator.clipboard.writeText(textToCopy);
    } catch {
      // ignore clipboard errors
    }

    const label =
      scriptTab === 'sms'
        ? 'Sent personalized SMS'
        : scriptTab === 'call'
        ? 'Placed outbound call using talk track'
        : `Sent email: "${templates.emailSubject}"`;

    onLogLeadActivity(
      activeLead.id,
      scriptTab,
      `${label}${topVehicle ? ` regarding ${topVehicle.year} ${topVehicle.make} ${topVehicle.model}` : ''}.`,
      true
    );

    setCopiedScript(true);
    setTimeout(() => setCopiedScript(false), 1800);
  };

  const handleAddNoteSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeLead || !newNote.trim()) return;
    onLogLeadActivity(activeLead.id, 'note', newNote.trim(), false);
    setNewNote('');
  };

  const handleAddTaskSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeLead || !newTaskTitle.trim()) return;
    onAddTask(activeLead.id, newTaskTitle.trim(), newTaskDue);
    setNewTaskTitle('');
  };

  const handleQuickBookShowroom = () => {
    if (!activeLead) return;
    onBookAppointmentForLead(activeLead, topVehicle);
    setBookingConfirmedFor(activeLead.id);
    setTimeout(() => setBookingConfirmedFor(null), 2500);
  };

  const nextStage = activeLead ? getNextStage(activeLead.stage) : null;

  const pipelineTabs: ('all' | CrmStage)[] = [
    'all',
    'New Lead',
    'Contacted',
    'Appointment Set',
    'Test Drive',
    'Desking',
    'Closed Won',
  ];

  return (
    <div className="space-y-6">
      {/* Day-One Salesman KPI Strip */}
      <section
        aria-label="CRM pipeline metrics"
        className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 bg-white border border-slate-200 rounded-xl divide-y sm:divide-y-0 sm:divide-x divide-slate-200"
      >
        <div className="p-5">
          <p className="text-xs font-medium text-slate-500">Active Opportunities</p>
          <p className="mt-1.5 font-display text-2xl font-bold text-slate-900 tabular-nums">
            {summary.activePipelineCount}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            Est. buyer budget volume {formatCurrency(summary.pipelineVolume)}
          </p>
        </div>

        <div className="p-5">
          <p className="text-xs font-medium text-slate-500">Uncontacted Hot Leads</p>
          <p className="mt-1.5 font-display text-2xl font-bold text-red-700 tabular-nums">
            {summary.uncontactedHotCount}
          </p>
          <p className="mt-1 text-xs text-red-700">Priority day-one outreach queue</p>
        </div>

        <div className="p-5">
          <p className="text-xs font-medium text-slate-500">Open Follow-Up Tasks</p>
          <p className="mt-1.5 font-display text-2xl font-bold text-amber-700 tabular-nums">
            {summary.pendingTasksCount}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            {summary.appointmentsAndDemosCount} appointments &amp; demos active
          </p>
        </div>

        <div className="p-5">
          <p className="text-xs font-medium text-slate-500">Closed Won Deals</p>
          <p className="mt-1.5 font-display text-2xl font-bold text-emerald-700 tabular-nums">
            {summary.closedWonCount}
          </p>
          <p className="mt-1 text-xs text-slate-500">Funded &amp; delivered units</p>
        </div>
      </section>

      {/* Pipeline Filter Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Filter CRM pipeline by stage"
          className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto"
        >
          {pipelineTabs.map((stage) => {
            const active = stageFilter === stage;
            const count =
              stage === 'all'
                ? leads.length
                : leads.filter((l) => l.stage === stage).length;
            return (
              <button
                key={stage}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setStageFilter(stage)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {stage === 'all' ? `All (${count})` : `${stage} (${count})`}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onOpenAddLead}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0 self-start lg:self-center cursor-pointer"
        >
          <UserPlus className="w-3.5 h-3.5" aria-hidden="true" />
          <span>New Lead</span>
        </button>
      </div>

      {/* Master-Detail Salesman CRM Workspace */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left: Lead Queue */}
        <section
          aria-label="CRM lead list"
          className="xl:col-span-4 bg-white border border-slate-200 rounded-xl overflow-hidden"
        >
          <div className="p-3.5 border-b border-slate-200">
            <div className="relative">
              <label htmlFor="crm-search" className="sr-only">
                Search CRM leads
              </label>
              <Search
                className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="crm-search"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search buyer, phone, or car..."
                className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700"
              />
            </div>
          </div>

          <div className="divide-y divide-slate-100 max-h-[680px] overflow-y-auto">
            {visibleLeads.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500">
                No leads match this filter.
              </div>
            ) : (
              visibleLeads.map((lead) => {
                const isSelected = activeLead?.id === lead.id;
                const openTasks = lead.tasks.filter((t) => !t.completed).length;
                return (
                  <button
                    key={lead.id}
                    type="button"
                    onClick={() => onSelectLeadId(lead.id)}
                    className={`w-full p-4 text-left transition-colors cursor-pointer ${
                      isSelected ? 'bg-blue-50/70' : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p
                        className={`text-sm font-semibold truncate ${
                          isSelected ? 'text-blue-900' : 'text-slate-900'
                        }`}
                      >
                        {lead.name}
                      </p>
                      <span
                        className={`text-xs font-semibold whitespace-nowrap ${
                          lead.stage === 'Closed Won'
                            ? 'text-emerald-700'
                            : lead.stage === 'New Lead'
                            ? 'text-red-700'
                            : 'text-slate-600'
                        }`}
                      >
                        {lead.stage}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-600 truncate">
                      “{lead.searchQuery}”
                    </p>
                    <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-500 font-mono tabular-nums">
                      <span>{lead.phone}</span>
                      <span className="font-sans">
                        {formatCurrency(lead.budgetMax)}
                        {openTasks > 0 ? ` · ${openTasks} task` : ''}
                      </span>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </section>

        {/* Right: Active Lead Workbench */}
        {activeLead ? (
          <section
            aria-label="Selected buyer CRM workbench"
            className="xl:col-span-8 space-y-5"
          >
            {/* Buyer Profile & Stage Controls */}
            <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4">
              <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                    <h2 className="font-display text-xl font-bold text-slate-900">
                      {activeLead.name}
                    </h2>
                    <span
                      className={`text-xs font-semibold ${
                        activeLead.temperature === 'Hot'
                          ? 'text-red-700'
                          : activeLead.temperature === 'Warm'
                          ? 'text-amber-700'
                          : 'text-slate-600'
                      }`}
                    >
                      {activeLead.temperature} Priority · {activeLead.source}
                    </span>
                  </div>
                  <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-700 font-mono tabular-nums">
                    <span className="inline-flex items-center gap-1.5">
                      <Phone className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                      {activeLead.phone}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Mail className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                      {activeLead.email}
                    </span>
                    <span className="font-sans text-slate-500">
                      {activeLead.city} · Prefers {activeLead.preferredChannel}
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <label htmlFor="crm-stage-select" className="sr-only">
                    Pipeline stage
                  </label>
                  <select
                    id="crm-stage-select"
                    value={activeLead.stage}
                    onChange={(e) =>
                      onUpdateLeadStage(activeLead.id, e.target.value as CrmStage)
                    }
                    className="px-3 py-1.5 text-xs font-semibold text-slate-800 bg-white border border-slate-300 rounded-lg"
                  >
                    {CRM_STAGES.map((stage) => (
                      <option key={stage} value={stage}>
                        {stage}
                      </option>
                    ))}
                  </select>

                  {nextStage && (
                    <button
                      type="button"
                      onClick={() => onUpdateLeadStage(activeLead.id, nextStage)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <span>Move to {nextStage}</span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={handleQuickBookShowroom}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <CalendarCheck className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>
                      {bookingConfirmedFor === activeLead.id ? 'Booked!' : 'Book Showroom Visit'}
                    </span>
                  </button>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                <div>
                  <span className="text-slate-500 block">Captured SEO Search Query</span>
                  <span className="font-mono font-medium text-slate-900 mt-0.5 block">
                    “{activeLead.searchQuery}”
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block">Target Budget</span>
                  <span className="font-mono font-semibold text-slate-900 mt-0.5 block tabular-nums">
                    Up to {formatCurrency(activeLead.budgetMax)}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block">Trade-In Profile</span>
                  <span className="font-medium text-slate-900 mt-0.5 block">
                    {activeLead.tradeInSummary
                      ? `${activeLead.tradeInSummary} (~${formatCurrency(activeLead.estimatedTradeValue ?? 0)})`
                      : 'No trade-in listed yet'}
                  </span>
                </div>
              </div>
            </div>

            {/* Matched Inventory for This Buyer */}
            <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-sm font-bold text-slate-900">
                  Inventory Matches for {activeLead.name}
                </h3>
                <span className="text-xs text-slate-500">
                  Ranked by search keyword, budget &amp; lot age
                </span>
              </div>

              {matchedVehicles.length === 0 ? (
                <p className="text-xs text-slate-500 py-2">
                  No direct lot matches within budget right now.
                </p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {matchedVehicles.map((match) => (
                    <div
                      key={match.vehicle.id}
                      className="py-3 first:pt-1 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <VehicleThumb vehicle={match.vehicle} size="sm" />
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-slate-900 truncate">
                            {match.vehicle.year} {match.vehicle.make} {match.vehicle.model}{' '}
                            {match.vehicle.trim}
                          </p>
                          <p className="text-xs text-slate-500 font-mono tabular-nums mt-0.5">
                            {formatCurrency(match.vehicle.price)} ·{' '}
                            {formatNumber(match.vehicle.mileage)} mi · {match.vehicle.daysOnLot}d
                            on lot ·{' '}
                            <span className="text-emerald-700 font-semibold">
                              {match.score}% match
                            </span>
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onDeskLeadVehicle(match.vehicle.id, activeLead)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-blue-700 rounded-md hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0 self-start sm:self-center cursor-pointer"
                      >
                        <Calculator className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Desk with Trade-In</span>
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Ready-to-Send Quick Message Scripts */}
            {templates && quickLinks && (
              <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3.5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="font-display text-sm font-bold text-slate-900">
                      Ready-to-Send Message Scripts
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Written with {activeLead.name}&apos;s car search, your store info &amp; monthly payment
                    </p>
                  </div>

                  <div className="inline-flex p-0.5 bg-slate-100 rounded-lg">
                    {(
                      [
                        ['sms', 'Text', MessageSquare],
                        ['call', 'Call Script', Phone],
                        ['email', 'Email', Mail],
                      ] as const
                    ).map(([id, label, Icon]) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setScriptTab(id)}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                          scriptTab === id
                            ? 'bg-white text-slate-900 shadow-xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 text-sm text-slate-800 whitespace-pre-line leading-relaxed">
                  {scriptTab === 'sms' && templates.sms}
                  {scriptTab === 'call' && templates.callScript}
                  {scriptTab === 'email' && (
                    <>
                      <span className="block text-xs font-semibold text-slate-500 mb-2">
                        Subject: {templates.emailSubject}
                      </span>
                      {templates.emailBody}
                    </>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <span className="text-xs text-slate-500">
                    Opens your phone/text/email app directly or copies the script and logs it automatically
                  </span>
                  <div className="flex items-center gap-2 shrink-0">
                    <a
                      href={
                        scriptTab === 'sms'
                          ? quickLinks.smsHref
                          : scriptTab === 'call'
                          ? quickLinks.telHref
                          : quickLinks.mailtoHref
                      }
                      onClick={() =>
                        onLogLeadActivity(
                          activeLead.id,
                          scriptTab,
                          scriptTab === 'sms'
                            ? `Opened pre-filled SMS to ${activeLead.name}.`
                            : scriptTab === 'call'
                            ? `Dialed ${activeLead.name} (${activeLead.phone}).`
                            : `Opened pre-filled email to ${activeLead.name}.`,
                          true
                        )
                      }
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors whitespace-nowrap"
                    >
                      {scriptTab === 'sms' ? (
                        <>
                          <MessageSquare className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Send Text</span>
                        </>
                      ) : scriptTab === 'call' ? (
                        <>
                          <Phone className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Call Now</span>
                        </>
                      ) : (
                        <>
                          <Mail className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Send Email</span>
                        </>
                      )}
                    </a>
                    <button
                      type="button"
                      onClick={handleCopyAndLogOutreach}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap cursor-pointer"
                    >
                      {copiedScript ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                          <span>Copied &amp; Logged</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Copy &amp; Log</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Bottom 2-Column Split: Follow-Up Tasks + Activity Timeline */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {/* Follow-Up Tasks */}
              <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3.5">
                <h3 className="font-display text-sm font-bold text-slate-900">
                  Follow-Up Tasks ({activeLead.tasks.filter((t) => !t.completed).length} open)
                </h3>

                <div className="space-y-2">
                  {activeLead.tasks.map((task) => (
                    <button
                      key={task.id}
                      type="button"
                      onClick={() => onToggleTask(activeLead.id, task.id)}
                      className="w-full flex items-start gap-2.5 text-left py-1.5 hover:bg-slate-50 rounded px-1.5 -mx-1.5 transition-colors cursor-pointer"
                    >
                      {task.completed ? (
                        <CheckSquare
                          className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5"
                          aria-hidden="true"
                        />
                      ) : (
                        <Square
                          className="w-4 h-4 text-slate-400 shrink-0 mt-0.5"
                          aria-hidden="true"
                        />
                      )}
                      <div className="min-w-0">
                        <p
                          className={`text-xs font-medium ${
                            task.completed
                              ? 'text-slate-400 line-through'
                              : 'text-slate-800'
                          }`}
                        >
                          {task.title}
                        </p>
                        <p className="text-[11px] text-slate-500 mt-0.5">{task.dueLabel}</p>
                      </div>
                    </button>
                  ))}
                </div>

                <form onSubmit={handleAddTaskSubmit} className="pt-2 border-t border-slate-100 space-y-2">
                  <label htmlFor="crm-new-task" className="sr-only">
                    Add follow-up task
                  </label>
                  <input
                    id="crm-new-task"
                    type="text"
                    value={newTaskTitle}
                    onChange={(e) => setNewTaskTitle(e.target.value)}
                    placeholder="Add next follow-up step..."
                    className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-md"
                  />
                  <div className="flex items-center gap-2">
                    <select
                      aria-label="Task due time"
                      value={newTaskDue}
                      onChange={(e) => setNewTaskDue(e.target.value)}
                      className="flex-1 px-2.5 py-1.5 text-xs border border-slate-300 rounded-md bg-white"
                    >
                      <option value="Today · 5:00 PM">Today · 5:00 PM</option>
                      <option value="Tomorrow · 10:00 AM">Tomorrow · 10:00 AM</option>
                      <option value="In 2 Days">In 2 Days</option>
                      <option value="This Weekend">This Weekend</option>
                    </select>
                    <button
                      type="submit"
                      disabled={!newTaskTitle.trim()}
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-white bg-slate-900 rounded-md hover:bg-slate-800 disabled:opacity-40 cursor-pointer whitespace-nowrap"
                    >
                      <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Add Task</span>
                    </button>
                  </div>
                </form>
              </div>

              {/* Activity Timeline */}
              <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3.5">
                <h3 className="font-display text-sm font-bold text-slate-900">
                  Activity Timeline ({activeLead.activities.length})
                </h3>

                <form onSubmit={handleAddNoteSubmit} className="flex items-center gap-2">
                  <label htmlFor="crm-new-note" className="sr-only">
                    Log call summary or note
                  </label>
                  <input
                    id="crm-new-note"
                    type="text"
                    value={newNote}
                    onChange={(e) => setNewNote(e.target.value)}
                    placeholder="Log call outcome or showroom note..."
                    className="flex-1 px-3 py-1.5 text-xs border border-slate-300 rounded-md"
                  />
                  <button
                    type="submit"
                    disabled={!newNote.trim()}
                    className="px-3 py-1.5 text-xs font-medium text-white bg-slate-900 rounded-md hover:bg-slate-800 disabled:opacity-40 cursor-pointer whitespace-nowrap"
                  >
                    Log Note
                  </button>
                </form>

                <div className="divide-y divide-slate-100 max-h-56 overflow-y-auto">
                  {activeLead.activities.map((act) => (
                    <div key={act.id} className="py-2.5 text-xs">
                      <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500">
                        <span className="font-semibold uppercase tracking-wide text-slate-700">
                          {act.type}
                        </span>
                        <span className="font-mono tabular-nums">{act.timestamp}</span>
                      </div>
                      <p className="mt-1 text-slate-700 leading-relaxed">{act.summary}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </section>
        ) : (
          <div className="xl:col-span-8 bg-white border border-slate-200 rounded-xl p-12 text-center text-sm text-slate-500">
            Select a lead on the left or click &ldquo;New Lead&rdquo; to start working your pipeline.
          </div>
        )}
      </div>
    </div>
  );
}
