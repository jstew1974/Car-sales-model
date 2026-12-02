import test from 'node:test';
import assert from 'node:assert/strict';
import { computeCrmSummary, filterLeads, getNextStage } from './crmUtils';
import { INITIAL_LEADS } from '../data/leads';

test('computes Day-One CRM pipeline metrics accurately', () => {
  const summary = computeCrmSummary(INITIAL_LEADS);
  assert.equal(summary.totalLeads, INITIAL_LEADS.length);
  assert.equal(summary.closedWonCount, 1);
  assert.equal(summary.activePipelineCount, INITIAL_LEADS.length - 1);
  assert.ok(summary.uncontactedHotCount >= 2);
  assert.ok(summary.pendingTasksCount >= 5);
  assert.ok(summary.pipelineVolume > 300000);
});

test('filters leads by stage, temperature, and search query', () => {
  const hotNew = filterLeads(INITIAL_LEADS, '', 'New Lead', 'Hot');
  assert.ok(hotNew.length >= 2);
  assert.ok(hotNew.every((l) => l.stage === 'New Lead' && l.temperature === 'Hot'));

  const byKeyword = filterLeads(INITIAL_LEADS, 'rivian', 'all');
  assert.equal(byKeyword.length, 1);
  assert.equal(byKeyword[0].name, 'Elena Rostova');
});

test('advances CRM stages cleanly along the sales funnel', () => {
  assert.equal(getNextStage('New Lead'), 'Contacted');
  assert.equal(getNextStage('Contacted'), 'Appointment Set');
  assert.equal(getNextStage('Desking'), 'Closed Won');
  assert.equal(getNextStage('Closed Won'), null);
});
