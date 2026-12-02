import type { CrmStage, SalesLead } from '../types/dealership';

export const CRM_STAGES: CrmStage[] = [
  'New Lead',
  'Contacted',
  'Appointment Set',
  'Test Drive',
  'Desking',
  'Closed Won',
  'Lost',
];

export interface CrmSummary {
  totalLeads: number;
  activePipelineCount: number;
  uncontactedHotCount: number;
  pendingTasksCount: number;
  appointmentsAndDemosCount: number;
  closedWonCount: number;
  pipelineVolume: number;
}

export function computeCrmSummary(leads: SalesLead[]): CrmSummary {
  let activePipelineCount = 0;
  let uncontactedHotCount = 0;
  let pendingTasksCount = 0;
  let appointmentsAndDemosCount = 0;
  let closedWonCount = 0;
  let pipelineVolume = 0;

  for (const lead of leads) {
    const isClosed = lead.stage === 'Closed Won' || lead.stage === 'Lost';
    if (!isClosed) {
      activePipelineCount += 1;
      pipelineVolume += lead.budgetMax;
    }
    if (lead.stage === 'New Lead' && lead.temperature === 'Hot') {
      uncontactedHotCount += 1;
    }
    if (lead.stage === 'Appointment Set' || lead.stage === 'Test Drive') {
      appointmentsAndDemosCount += 1;
    }
    if (lead.stage === 'Closed Won') {
      closedWonCount += 1;
    }
    for (const task of lead.tasks) {
      if (!task.completed) pendingTasksCount += 1;
    }
  }

  return {
    totalLeads: leads.length,
    activePipelineCount,
    uncontactedHotCount,
    pendingTasksCount,
    appointmentsAndDemosCount,
    closedWonCount,
    pipelineVolume,
  };
}

export function filterLeads(
  leads: SalesLead[],
  query: string,
  stageFilter: 'all' | CrmStage,
  tempFilter: 'all' | SalesLead['temperature'] = 'all'
): SalesLead[] {
  const q = query.trim().toLowerCase();

  return leads.filter((lead) => {
    if (stageFilter !== 'all' && lead.stage !== stageFilter) return false;
    if (tempFilter !== 'all' && lead.temperature !== tempFilter) return false;
    if (!q) return true;

    const haystack = [
      lead.name,
      lead.phone,
      lead.email,
      lead.city,
      lead.searchQuery,
      lead.searchKeywords.join(' '),
      lead.source,
      lead.stage,
      lead.tradeInSummary ?? '',
    ]
      .join(' ')
      .toLowerCase();

    return q.split(/\s+/).every((token) => haystack.includes(token));
  });
}

export function getNextStage(current: CrmStage): CrmStage | null {
  const progression: CrmStage[] = [
    'New Lead',
    'Contacted',
    'Appointment Set',
    'Test Drive',
    'Desking',
    'Closed Won',
  ];
  const idx = progression.indexOf(current);
  if (idx === -1 || idx >= progression.length - 1) return null;
  return progression[idx + 1];
}
