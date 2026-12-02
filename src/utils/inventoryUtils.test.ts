import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeInventorySummary,
  estimateHoldingCost,
  filterAndSortVehicles,
  getLotAgeStatus,
  isValidVin,
} from './inventoryUtils';
import { INITIAL_VEHICLES } from '../data/inventory';

test('classifies Days on Lot age tiers accurately', () => {
  assert.equal(getLotAgeStatus(0), 'fresh');
  assert.equal(getLotAgeStatus(30), 'fresh');
  assert.equal(getLotAgeStatus(31), 'aging');
  assert.equal(getLotAgeStatus(59), 'aging');
  assert.equal(getLotAgeStatus(60), 'risk');
  assert.equal(getLotAgeStatus(88), 'risk');
});

test('computes inventory summary KPIs and aging depreciation drag', () => {
  const summary = computeInventorySummary(INITIAL_VEHICLES);
  assert.equal(summary.totalUnits, INITIAL_VEHICLES.length);
  assert.ok(summary.totalLotValue > 400000);
  const expectedRisk = INITIAL_VEHICLES.filter((v) => v.daysOnLot >= 60).length;
  assert.equal(summary.agingRiskCount, expectedRisk);
  assert.ok(summary.totalAgingHoldingCost > 0);
  assert.equal(estimateHoldingCost(60, 45), 2700);
});

test('filters vehicles by VIN, model, and age risk and sorts accurately', () => {
  const riskOnly = filterAndSortVehicles(INITIAL_VEHICLES, '', 'risk', 'daysOnLot', 'desc');
  assert.ok(riskOnly.length > 0);
  assert.ok(riskOnly.every((v) => v.daysOnLot >= 60));
  assert.ok(riskOnly[0].daysOnLot >= riskOnly[riskOnly.length - 1].daysOnLot);

  const byVin = filterAndSortVehicles(INITIAL_VEHICLES, 'WP1AB2A59RLB41822', 'all', 'price', 'asc');
  assert.equal(byVin.length, 1);
  assert.equal(byVin[0].model, 'Macan');
});

test('validates 17-character automotive VIN format', () => {
  assert.equal(isValidVin('WP1AB2A59RLB41822'), true);
  assert.equal(isValidVin('INVALID_VIN'), false);
  assert.equal(isValidVin('1FTFW5L83RFA6291O'), false); // O is illegal in VIN
});
