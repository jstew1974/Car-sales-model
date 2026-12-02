import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildQuickContactLinks,
  getInventoryCsvTemplate,
  parseInventoryCsv,
  serializeInventoryToCsv,
  serializeLeadsToCsv,
} from './csvTransfer';
import { INITIAL_VEHICLES } from '../data/inventory';
import { INITIAL_LEADS } from '../data/leads';

test('parses inventory CSV template cleanly with accurate numeric fields', () => {
  const template = getInventoryCsvTemplate();
  const result = parseInventoryCsv(template);

  assert.equal(result.errors.length, 0);
  assert.equal(result.vehicles.length, 2);
  assert.equal(result.vehicles[0].make, 'Honda');
  assert.equal(result.vehicles[0].model, 'CR-V');
  assert.equal(result.vehicles[0].price, 34900);
  assert.equal(result.vehicles[0].daysOnLot, 18);
  assert.equal(result.vehicles[1].make, 'Toyota');
  assert.equal(result.vehicles[1].daysOnLot, 64);
});

test('handles quoted currency values and reports invalid rows without crashing', () => {
  const raw = [
    'Year,Make,Model,Price,Mileage',
    '2024,Ford,"F-150, Lariat","$52,500","12,300"',
    'badyear,Honda,Civic,$22000,15000',
  ].join('\n');

  const result = parseInventoryCsv(raw);
  assert.equal(result.vehicles.length, 1);
  assert.equal(result.vehicles[0].model, 'F-150, Lariat');
  assert.equal(result.vehicles[0].price, 52500);
  assert.equal(result.vehicles[0].mileage, 12300);
  assert.equal(result.errors.length, 1);
  assert.match(result.errors[0], /Row 3/);
});

test('serializes inventory and leads to RFC-4180 CSV cleanly', () => {
  const invCsv = serializeInventoryToCsv(INITIAL_VEHICLES.slice(0, 2));
  assert.match(invCsv, /^StockNumber,VIN,Year,Make,Model/);
  assert.equal(invCsv.split('\n').length, 3);

  const leadsCsv = serializeLeadsToCsv(INITIAL_LEADS.slice(0, 2));
  assert.match(leadsCsv, /^Name,Phone,Email,City,Stage/);
  assert.equal(leadsCsv.split('\n').length, 3);
});

test('builds working tel, sms, and mailto quick-contact links', () => {
  const links = buildQuickContactLinks(
    { phone: '(480) 555-0142', email: 'buyer@example.com' },
    'Hi Marcus, your car is ready!',
    'Your 2024 Honda CR-V',
    'Let me know when you want to stop by.'
  );

  assert.equal(links.telHref, 'tel:4805550142');
  assert.ok(links.smsHref.startsWith('sms:4805550142?&body='));
  assert.ok(links.smsHref.includes(encodeURIComponent('Hi Marcus, your car is ready!')));
  assert.ok(links.mailtoHref.startsWith('mailto:buyer@example.com?subject='));
});
