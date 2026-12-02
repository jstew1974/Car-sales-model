import { useEffect, useMemo, useState } from 'react';
import { AddLeadModal } from './components/AddLeadModal';
import { AddVehicleModal } from './components/AddVehicleModal';
import { BdcChatView } from './components/BdcChatView';
import { CrmView } from './components/CrmView';
import { DataToolsModal } from './components/DataToolsModal';
import { DealerSetupModal } from './components/DealerSetupModal';
import { DeskingView } from './components/DeskingView';
import { InventoryView } from './components/InventoryView';
import { SchemaModal } from './components/SchemaModal';
import { SeoHubView } from './components/SeoHubView';
import { SeoRadarView } from './components/SeoRadarView';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { WalkthroughTour } from './components/WalkthroughTour';
import {
  DEFAULT_DEALER_PROFILE,
  INITIAL_APPOINTMENTS,
  INITIAL_VEHICLES,
} from './data/inventory';
import { INITIAL_LEADS } from './data/leads';
import type {
  ActiveView,
  Appointment,
  BdcMessage,
  CrmStage,
  DealerProfile,
  LeadActivity,
  SalesLead,
  SavedPencil,
  Vehicle,
} from './types/dealership';
import { computeCrmSummary } from './utils/crmUtils';
import { computeInventorySummary } from './utils/inventoryUtils';
import {
  getLocalMarketDefaults,
  localizeLeadsForDealer,
} from './utils/marketLocalization';
import { buildStandaloneHtml } from './utils/standaloneExporter';
import {
  WALKTHROUGH_STEPS,
  type WalkthroughActionType,
} from './utils/walkthroughSteps';

const STORAGE_KEYS = {
  dealer: 'meridian_dealer_v1',
  vehicles: 'meridian_vehicles_v1',
  leads: 'meridian_leads_v1',
  appointments: 'meridian_appointments_v1',
  pencils: 'meridian_pencils_v1',
  quickStartDismissed: 'meridian_quickstart_dismissed_v1',
  storeConfigured: 'meridian_store_configured_v1',
  tourCompleted: 'meridian_tour_completed_v1',
};

function loadStored<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function createInitialBdcMessages(dealer: DealerProfile, count: number): BdcMessage[] {
  return [
    {
      id: 'msg-welcome',
      sender: 'ai',
      text: `Hi! I'm Elena Vance, your 24/7 Digital Showroom Specialist at ${dealer.name} in ${dealer.city}, ${dealer.state}. I have live access to all ${count} vehicles on our lot—ask me to search by budget or body style, estimate monthly payments with ${dealer.city} taxes, highlight aged-lot specials, or book a showroom test drive.`,
      timestamp: '24/7 Live',
    },
  ];
}

export default function App() {
  const [activeView, setActiveView] = useState<ActiveView>('radar');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const [dealer, setDealer] = useState<DealerProfile>(() =>
    loadStored(STORAGE_KEYS.dealer, DEFAULT_DEALER_PROFILE)
  );
  const [vehicles, setVehicles] = useState<Vehicle[]>(() =>
    loadStored(STORAGE_KEYS.vehicles, INITIAL_VEHICLES)
  );
  const [leads, setLeads] = useState<SalesLead[]>(() =>
    loadStored(STORAGE_KEYS.leads, INITIAL_LEADS)
  );
  const [appointments, setAppointments] = useState<Appointment[]>(() =>
    loadStored(STORAGE_KEYS.appointments, INITIAL_APPOINTMENTS)
  );
  const [savedPencils, setSavedPencils] = useState<SavedPencil[]>(() =>
    loadStored(STORAGE_KEYS.pencils, [])
  );

  const [selectedDeskVehicleId, setSelectedDeskVehicleId] = useState<string>(
    vehicles[0]?.id ?? INITIAL_VEHICLES[0].id
  );
  const [deskLeadId, setDeskLeadId] = useState<string | null>(null);
  const [selectedCrmLeadId, setSelectedCrmLeadId] = useState<string>(
    leads[0]?.id ?? INITIAL_LEADS[0].id
  );
  const [radarVehicleFilterId, setRadarVehicleFilterId] = useState<string | null>(null);

  const [bdcMessages, setBdcMessages] = useState<BdcMessage[]>(() =>
    createInitialBdcMessages(
      loadStored(STORAGE_KEYS.dealer, DEFAULT_DEALER_PROFILE),
      vehicles.length
    )
  );
  const [bdcFocusVehicleId, setBdcFocusVehicleId] = useState<string | undefined>(undefined);

  const [schemaVehicle, setSchemaVehicle] = useState<Vehicle | null>(null);
  const [addVehicleOpen, setAddVehicleOpen] = useState(false);
  const [addLeadOpen, setAddLeadOpen] = useState(false);
  const [dealerSetupOpen, setDealerSetupOpen] = useState(false);
  const [dataToolsOpen, setDataToolsOpen] = useState(false);
  const [quickStartDismissed, setQuickStartDismissed] = useState<boolean>(() =>
    loadStored(STORAGE_KEYS.quickStartDismissed, false)
  );
  const [storeConfigured, setStoreConfigured] = useState<boolean>(() =>
    loadStored(STORAGE_KEYS.storeConfigured, false)
  );
  const [tourOpen, setTourOpen] = useState(false);
  const [tourStepIndex, setTourStepIndex] = useState(0);
  const [tourCompleted, setTourCompleted] = useState<boolean>(() =>
    loadStored(STORAGE_KEYS.tourCompleted, false)
  );

  // Persist salesman workspace state to localStorage
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.dealer, JSON.stringify(dealer));
    } catch {
      // ignore
    }
  }, [dealer]);
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.vehicles, JSON.stringify(vehicles));
    } catch {
      // ignore storage quota errors
    }
  }, [vehicles]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.leads, JSON.stringify(leads));
    } catch {
      // ignore
    }
  }, [leads]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.appointments, JSON.stringify(appointments));
    } catch {
      // ignore
    }
  }, [appointments]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.pencils, JSON.stringify(savedPencils));
    } catch {
      // ignore
    }
  }, [savedPencils]);

  const inventorySummary = useMemo(() => computeInventorySummary(vehicles), [vehicles]);
  const crmSummary = useMemo(() => computeCrmSummary(leads), [leads]);
  const activeDeskLead = useMemo(
    () => (deskLeadId ? leads.find((l) => l.id === deskLeadId) ?? null : null),
    [deskLeadId, leads]
  );

  const handleUpdateDealerProfile = (nextDealer: DealerProfile) => {
    const locationChanged =
      nextDealer.city.toLowerCase() !== dealer.city.toLowerCase() ||
      nextDealer.state.toLowerCase() !== dealer.state.toLowerCase() ||
      nextDealer.name !== dealer.name;

    setDealer(nextDealer);
    setStoreConfigured(true);
    try {
      window.localStorage.setItem(STORAGE_KEYS.storeConfigured, JSON.stringify(true));
    } catch {
      // ignore
    }
    if (locationChanged) {
      setLeads((prev) => localizeLeadsForDealer(prev, nextDealer));
      setBdcMessages(createInitialBdcMessages(nextDealer, vehicles.length));
    }
  };

  const handleDismissQuickStart = () => {
    setQuickStartDismissed(true);
    try {
      window.localStorage.setItem(STORAGE_KEYS.quickStartDismissed, JSON.stringify(true));
    } catch {
      // ignore
    }
  };

  const handleImportVehicles = (imported: Vehicle[], mode: 'append' | 'replace') => {
    if (mode === 'replace') {
      setVehicles(imported);
      if (imported[0]) setSelectedDeskVehicleId(imported[0].id);
    } else {
      setVehicles((prev) => [...imported, ...prev]);
      if (imported[0]) setSelectedDeskVehicleId(imported[0].id);
    }
  };

  const handleClearAllData = () => {
    setVehicles([]);
    setLeads([]);
    setAppointments([]);
    setSavedPencils([]);
    setDeskLeadId(null);
    setRadarVehicleFilterId(null);
  };

  const handleRestoreSampleData = () => {
    setVehicles(INITIAL_VEHICLES);
    setLeads(localizeLeadsForDealer(INITIAL_LEADS, dealer));
    setAppointments(INITIAL_APPOINTMENTS);
    setSelectedDeskVehicleId(INITIAL_VEHICLES[0].id);
    setSelectedCrmLeadId(INITIAL_LEADS[0].id);
  };

  const handleStartTour = () => {
    setTourStepIndex(0);
    setActiveView(WALKTHROUGH_STEPS[0].view);
    setTourOpen(true);
  };

  const handleChangeTourStep = (nextIndex: number) => {
    const clamped = Math.max(0, Math.min(WALKTHROUGH_STEPS.length - 1, nextIndex));
    setTourStepIndex(clamped);
    const step = WALKTHROUGH_STEPS[clamped];
    if (step) {
      setActiveView(step.view);
    }
  };

  const handleCloseTour = (completed: boolean) => {
    setTourOpen(false);
    if (completed) {
      setTourCompleted(true);
      try {
        window.localStorage.setItem(STORAGE_KEYS.tourCompleted, JSON.stringify(true));
      } catch {
        // ignore
      }
    }
  };

  const handleTourAction = (action: WalkthroughActionType) => {
    if (action === 'open-store-setup') {
      setDealerSetupOpen(true);
    } else if (action === 'open-data-tools') {
      setDataToolsOpen(true);
    }
  };

  const handleDeskVehicle = (vehicleId: string) => {
    setDeskLeadId(null);
    setSelectedDeskVehicleId(vehicleId);
    setActiveView('desking');
  };

  const handleDeskLeadVehicle = (vehicleId: string, lead: SalesLead) => {
    setDeskLeadId(lead.id);
    setSelectedDeskVehicleId(vehicleId);
    setActiveView('desking');
  };

  const handleOpenLeadInCrm = (leadId: string) => {
    setSelectedCrmLeadId(leadId);
    setActiveView('crm');
  };

  const handleViewMatchingBuyers = (vehicleId: string) => {
    setRadarVehicleFilterId(vehicleId);
    setActiveView('radar');
  };

  const handleAskBdcAboutVehicle = (vehicle: Vehicle) => {
    setBdcFocusVehicleId(vehicle.id);
    const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    setBdcMessages((prev) => [
      ...prev,
      {
        id: `msg-ctx-${Date.now()}`,
        sender: 'ai',
        text: `I pulled up the ${vehicle.year} ${vehicle.make} ${vehicle.model} ${vehicle.trim} (Stock ${vehicle.stockNumber}, listed at $${vehicle.price.toLocaleString('en-US')}). Would you like a monthly payment estimate, trade-in credit breakdown, or a showroom test drive slot?`,
        timestamp: now,
        matchedVehicleIds: [vehicle.id],
      },
    ]);
    setActiveView('bdc');
  };

  const handleAddVehicle = (vehicle: Vehicle) => {
    setVehicles((prev) => [vehicle, ...prev]);
    setSelectedDeskVehicleId(vehicle.id);
  };

  const handleAddLead = (lead: SalesLead) => {
    setLeads((prev) => [lead, ...prev]);
    setSelectedCrmLeadId(lead.id);
  };

  const handleUpdateLeadStage = (leadId: string, stage: CrmStage) => {
    const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    setLeads((prev) =>
      prev.map((lead) => {
        if (lead.id !== leadId) return lead;
        return {
          ...lead,
          stage,
          activities: [
            {
              id: `act-stage-${Date.now()}`,
              type: 'stage',
              summary: `Moved pipeline stage from ${lead.stage} to ${stage}.`,
              timestamp: `Today, ${now}`,
            },
            ...lead.activities,
          ],
        };
      })
    );
  };

  const handleLogLeadActivity = (
    leadId: string,
    type: LeadActivity['type'],
    summaryText: string,
    autoAdvanceContacted = false
  ) => {
    const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    setLeads((prev) =>
      prev.map((lead) => {
        if (lead.id !== leadId) return lead;
        const nextStage =
          autoAdvanceContacted && lead.stage === 'New Lead' ? 'Contacted' : lead.stage;
        return {
          ...lead,
          stage: nextStage,
          activities: [
            {
              id: `act-${Date.now()}`,
              type,
              summary: summaryText,
              timestamp: `Today, ${now}`,
            },
            ...lead.activities,
          ],
        };
      })
    );
  };

  const handleToggleTask = (leadId: string, taskId: string) => {
    setLeads((prev) =>
      prev.map((lead) => {
        if (lead.id !== leadId) return lead;
        return {
          ...lead,
          tasks: lead.tasks.map((t) =>
            t.id === taskId ? { ...t, completed: !t.completed } : t
          ),
        };
      })
    );
  };

  const handleAddTask = (leadId: string, title: string, dueLabel: string) => {
    setLeads((prev) =>
      prev.map((lead) => {
        if (lead.id !== leadId) return lead;
        return {
          ...lead,
          tasks: [
            {
              id: `task-${Date.now()}`,
              title,
              dueLabel,
              completed: false,
            },
            ...lead.tasks,
          ],
        };
      })
    );
  };

  const handleCreateAppointment = (apt: Omit<Appointment, 'id'>): Appointment => {
    const created: Appointment = {
      ...apt,
      id: `apt-${Date.now()}`,
    };
    setAppointments((prev) => [created, ...prev]);
    return created;
  };

  const handleBookAppointmentForLead = (lead: SalesLead, vehicle?: Vehicle) => {
    const vehicleLabel = vehicle
      ? `${vehicle.year} ${vehicle.make} ${vehicle.model} ${vehicle.trim}`
      : lead.searchQuery;
    handleCreateAppointment({
      customerName: lead.name,
      contact: lead.phone,
      vehicleId: vehicle?.id,
      vehicleLabel,
      dateLabel: 'Tomorrow',
      timeLabel: '2:00 PM',
      status: 'Confirmed',
      source: 'Manual',
      notes: `Scheduled from Sales CRM (Source: ${lead.source}).`,
    });
    handleUpdateLeadStage(lead.id, 'Appointment Set');
    handleLogLeadActivity(
      lead.id,
      'appointment',
      `Booked VIP showroom visit for Tomorrow at 2:00 PM on ${vehicleLabel}.`,
      false
    );
  };

  const handleUpdateAppointmentStatus = (id: string, status: Appointment['status']) => {
    setAppointments((prev) =>
      prev.map((apt) => (apt.id === id ? { ...apt, status } : apt))
    );
  };

  const handleExportStandaloneHtml = () => {
    const html = buildStandaloneHtml(vehicles, appointments, dealer, leads);
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'meridian-auto-desk-standalone.html';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900">
      <Sidebar
        activeView={activeView}
        onSelectView={(v) => {
          setActiveView(v);
          if (v !== 'radar') setRadarVehicleFilterId(null);
        }}
        inventoryCount={vehicles.length}
        agingRiskCount={inventorySummary.agingRiskCount}
        activeLeadCount={crmSummary.activePipelineCount}
        uncontactedHotCount={crmSummary.uncontactedHotCount}
        appointmentCount={appointments.filter((a) => a.status === 'Confirmed').length}
        dealer={dealer}
        onOpenDealerSetup={() => setDealerSetupOpen(true)}
        onOpenDataTools={() => setDataToolsOpen(true)}
        onStartTour={handleStartTour}
        mobileOpen={mobileNavOpen}
        onCloseMobile={() => setMobileNavOpen(false)}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <TopBar
          activeView={activeView}
          dealer={dealer}
          onOpenDealerSetup={() => setDealerSetupOpen(true)}
          onOpenMobileNav={() => setMobileNavOpen(true)}
          onOpenAddVehicle={() => setAddVehicleOpen(true)}
          onOpenAddLead={() => setAddLeadOpen(true)}
          onOpenDataTools={() => setDataToolsOpen(true)}
        />

        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 max-w-[1360px] w-full mx-auto">
          {activeView === 'radar' && (
            <SeoRadarView
              leads={leads}
              vehicles={vehicles}
              dealer={dealer}
              storeConfigured={storeConfigured}
              showQuickStart={!quickStartDismissed}
              tourCompleted={tourCompleted}
              onStartTour={handleStartTour}
              onDismissQuickStart={handleDismissQuickStart}
              filterVehicleId={radarVehicleFilterId}
              onClearVehicleFilter={() => setRadarVehicleFilterId(null)}
              onOpenLeadInCrm={handleOpenLeadInCrm}
              onDeskLeadVehicle={handleDeskLeadVehicle}
              onOpenAddLead={() => setAddLeadOpen(true)}
              onOpenDealerSetup={() => setDealerSetupOpen(true)}
              onOpenDataTools={() => setDataToolsOpen(true)}
              onLogQuickContact={(leadId, channel, summary) =>
                handleLogLeadActivity(leadId, channel, summary, true)
              }
            />
          )}

          {activeView === 'crm' && (
            <CrmView
              leads={leads}
              vehicles={vehicles}
              dealer={dealer}
              selectedLeadId={selectedCrmLeadId}
              onSelectLeadId={setSelectedCrmLeadId}
              onUpdateLeadStage={handleUpdateLeadStage}
              onLogLeadActivity={handleLogLeadActivity}
              onToggleTask={handleToggleTask}
              onAddTask={handleAddTask}
              onDeskLeadVehicle={handleDeskLeadVehicle}
              onBookAppointmentForLead={handleBookAppointmentForLead}
              onOpenAddLead={() => setAddLeadOpen(true)}
            />
          )}

          {activeView === 'inventory' && (
            <InventoryView
              vehicles={vehicles}
              leads={leads}
              dealer={dealer}
              onDeskVehicle={handleDeskVehicle}
              onOpenSchema={setSchemaVehicle}
              onAskBdcAboutVehicle={handleAskBdcAboutVehicle}
              onViewMatchingBuyers={handleViewMatchingBuyers}
              onOpenAddVehicle={() => setAddVehicleOpen(true)}
              onOpenDataTools={() => setDataToolsOpen(true)}
            />
          )}

          {activeView === 'desking' && (
            <DeskingView
              vehicles={vehicles}
              dealer={dealer}
              selectedVehicleId={selectedDeskVehicleId}
              onSelectVehicleId={setSelectedDeskVehicleId}
              activeLead={activeDeskLead}
              onClearActiveLead={() => setDeskLeadId(null)}
              savedPencils={savedPencils}
              onSavePencil={(pencil) => setSavedPencils((prev) => [pencil, ...prev])}
              onOpenSchema={setSchemaVehicle}
            />
          )}

          {activeView === 'bdc' && (
            <BdcChatView
              vehicles={vehicles}
              dealer={dealer}
              messages={bdcMessages}
              onAppendMessages={(newMsgs) => setBdcMessages((prev) => [...prev, ...newMsgs])}
              onResetChat={() =>
                setBdcMessages(createInitialBdcMessages(dealer, vehicles.length))
              }
              appointments={appointments}
              onCreateAppointment={handleCreateAppointment}
              onUpdateAppointmentStatus={handleUpdateAppointmentStatus}
              onDeskVehicle={handleDeskVehicle}
              focusVehicleId={bdcFocusVehicleId}
            />
          )}

          {activeView === 'seo' && (
            <SeoHubView
              vehicles={vehicles}
              dealer={dealer}
              onUpdateDealer={handleUpdateDealerProfile}
              onOpenDealerSetup={() => setDealerSetupOpen(true)}
            />
          )}
        </main>
      </div>

      <SchemaModal
        vehicle={schemaVehicle}
        dealer={dealer}
        onUpdateDealer={handleUpdateDealerProfile}
        onClose={() => setSchemaVehicle(null)}
      />

      <AddVehicleModal
        open={addVehicleOpen}
        onClose={() => setAddVehicleOpen(false)}
        onAddVehicle={handleAddVehicle}
      />

      <AddLeadModal
        open={addLeadOpen}
        defaultCity={`${dealer.city}, ${dealer.state}`}
        defaultAreaCode={
          dealer.market?.areaCode ?? getLocalMarketDefaults(dealer.city, dealer.state).areaCode
        }
        onClose={() => setAddLeadOpen(false)}
        onAddLead={handleAddLead}
      />

      <DealerSetupModal
        open={dealerSetupOpen}
        dealer={dealer}
        onClose={() => setDealerSetupOpen(false)}
        onSaveDealer={handleUpdateDealerProfile}
      />

      <DataToolsModal
        open={dataToolsOpen}
        vehicles={vehicles}
        leads={leads}
        onClose={() => setDataToolsOpen(false)}
        onImportVehicles={handleImportVehicles}
        onExportStandaloneHtml={handleExportStandaloneHtml}
        onClearAllData={handleClearAllData}
        onRestoreSampleData={handleRestoreSampleData}
      />

      <WalkthroughTour
        open={tourOpen}
        stepIndex={tourStepIndex}
        onChangeStep={handleChangeTourStep}
        onTriggerAction={handleTourAction}
        onClose={handleCloseTour}
      />
    </div>
  );
}
