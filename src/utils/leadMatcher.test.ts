import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildSeoDemandInsights,
  findMatchingLeadsForVehicle,
  generateOutreachTemplates,
  matchVehiclesForLead,
} from './leadMatcher';
import { DEFAULT_DEALER_PROFILE, INITIAL_VEHICLES } from '../data/inventory';
import { INITIAL_LEADS } from '../data/leads';

test('matches SEO buyer search intent to exact in-stock vehicle and flags aged-lot priority', () => {
  const audiBuyer = INITIAL_LEADS.find((l) => l.id === 'lead-201')!;
  const matches = matchVehiclesForLead(audiBuyer, INITIAL_VEHICLES, 3);

  assert.ok(matches.length > 0);
  assert.equal(matches[0].vehicle.make, 'Audi');
  assert.equal(matches[0].vehicle.model, 'Q5');
  assert.equal(matches[0].isAgedBonus, true);
  assert.ok(matches[0].score >= 80);
});

test('reverse-matches active searchers for a specific vehicle on the lot', () => {
  const f150 = INITIAL_VEHICLES.find((v) => v.id === 'veh-102')!;
  const buyers = findMatchingLeadsForVehicle(f150, INITIAL_LEADS);

  assert.ok(buyers.length > 0);
  assert.equal(buyers[0].lead.name, 'Hannah Lindholm');
});

test('builds SEO keyword demand insights across active leads and inventory', () => {
  const insights = buildSeoDemandInsights(INITIAL_LEADS, INITIAL_VEHICLES);
  assert.ok(insights.length > 0);
  const suvInsight = insights.find((i) => i.keyword === 'suv');
  assert.ok(suvInsight);
  assert.ok(suvInsight.searcherCount >= 2);
  assert.ok(suvInsight.matchingStockCount >= 2);
});

test('generates personalized SMS, email, and call scripts with live vehicle pricing and monthly payment', () => {
  const buyer = INITIAL_LEADS[0];
  const audiQ5 = INITIAL_VEHICLES.find((v) => v.id === 'veh-106')!;
  const templates = generateOutreachTemplates(buyer, audiQ5, DEFAULT_DEALER_PROFILE);

  assert.ok(templates.sms.includes('Marcus'));
  assert.ok(templates.sms.includes('Audi Q5'));
  assert.ok(templates.sms.includes('/mo'));
  assert.ok(templates.emailBody.includes(audiQ5.vin));
  assert.ok(templates.callScript.includes('79 days'));
});
