import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildVehicleJsonLdObject,
  generateCatalogJsonLdString,
  generateVehicleJsonLdString,
  generateVehicleScriptTag,
  validateVehicleSchema,
} from './schemaGenerator';
import { DEFAULT_DEALER_PROFILE, INITIAL_VEHICLES } from '../data/inventory';

test('generates valid schema.org/Vehicle JSON-LD with required Google listing fields', () => {
  const vehicle = INITIAL_VEHICLES[0];
  const raw = generateVehicleJsonLdString(vehicle, DEFAULT_DEALER_PROFILE);
  const parsed = JSON.parse(raw);

  assert.equal(parsed['@context'], 'https://schema.org');
  assert.deepEqual(parsed['@type'], ['Vehicle', 'Car']);
  assert.equal(parsed.vehicleIdentificationNumber, vehicle.vin);
  assert.equal(parsed.offers.price, vehicle.price);
  assert.equal(parsed.offers.priceCurrency, 'USD');
  assert.equal(parsed.mileageFromOdometer.unitCode, 'SMI');
  assert.equal(parsed.mileageFromOdometer.value, vehicle.mileage);
  assert.equal(parsed.offers.seller['@type'], 'AutoDealer');
});

test('wraps JSON-LD cleanly inside script tag and builds ItemList catalog', () => {
  const vehicle = INITIAL_VEHICLES[1]; // New Ford F-150
  const obj = buildVehicleJsonLdObject(vehicle, DEFAULT_DEALER_PROFILE);
  assert.equal(obj.itemCondition, 'https://schema.org/NewCondition');

  const tag = generateVehicleScriptTag(vehicle, DEFAULT_DEALER_PROFILE);
  assert.ok(tag.startsWith('<script type="application/ld+json">'));
  assert.ok(tag.endsWith('</script>'));

  const catalog = JSON.parse(generateCatalogJsonLdString(INITIAL_VEHICLES, DEFAULT_DEALER_PROFILE));
  assert.equal(catalog['@type'], 'ItemList');
  assert.equal(catalog.numberOfItems, INITIAL_VEHICLES.length);

  const checks = validateVehicleSchema(vehicle, DEFAULT_DEALER_PROFILE);
  assert.ok(checks.every((c) => c.valid));
});
