import test from 'node:test';
import assert from 'node:assert/strict';
import { generateBdcReply } from './bdcEngine';
import { DEFAULT_DEALER_PROFILE, INITIAL_VEHICLES } from '../data/inventory';

test('finds matching in-stock SUVs under a budget cap', () => {
  const res = generateBdcReply('Show me SUVs under $45,000', INITIAL_VEHICLES, DEFAULT_DEALER_PROFILE);
  assert.ok(res.matchedVehicleIds.length > 0);
  for (const id of res.matchedVehicleIds) {
    const v = INITIAL_VEHICLES.find((x) => x.id === id)!;
    assert.ok(v.price <= 45000);
    assert.ok(v.bodyStyle.toLowerCase().includes('suv'));
  }
});

test('surfaces aged 60+ day vehicles when asked for best deals', () => {
  const res = generateBdcReply('What are your best deals on aged inventory?', INITIAL_VEHICLES, DEFAULT_DEALER_PROFILE);
  assert.ok(res.matchedVehicleIds.length > 0);
  for (const id of res.matchedVehicleIds) {
    const v = INITIAL_VEHICLES.find((x) => x.id === id)!;
    assert.ok(v.daysOnLot >= 60);
  }
});

test('estimates monthly payments using desking math for a mentioned vehicle', () => {
  const res = generateBdcReply(
    'What is the monthly payment on the Ford F-150 with $10,000 down?',
    INITIAL_VEHICLES,
    DEFAULT_DEALER_PROFILE
  );
  assert.ok(res.replyText.includes('F-150'));
  assert.ok(res.replyText.includes('/mo'));
  assert.equal(res.matchedVehicleIds[0], 'veh-102');
});

test('books a confirmed showroom appointment directly when customer provides name and contact', () => {
  const res = generateBdcReply(
    'Book a test drive on the Porsche Macan tomorrow at 3:00 pm. My name is Jordan Lee, phone 512-555-0192',
    INITIAL_VEHICLES,
    DEFAULT_DEALER_PROFILE
  );
  assert.ok(res.createdAppointment);
  assert.equal(res.createdAppointment?.customerName, 'Jordan Lee');
  assert.equal(res.createdAppointment?.contact, '512-555-0192');
  assert.equal(res.createdAppointment?.dateLabel, 'Tomorrow');
  assert.equal(res.createdAppointment?.timeLabel, '3:00 PM');
  assert.equal(res.createdAppointment?.vehicleId, 'veh-101');
});
