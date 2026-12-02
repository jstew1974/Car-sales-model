import test from 'node:test';
import assert from 'node:assert/strict';
import { INITIAL_VEHICLES } from '../data/inventory';
import { INITIAL_LEADS } from '../data/leads';
import type { DealerProfile } from '../types/dealership';
import {
  MARKET_PRESETS,
  buildLocalSeoKeywords,
  getDealerDocFee,
  getDealerTaxRate,
  getLocalMarketDefaults,
  inferFranchiseBrandsFromName,
  isFranchiseBrandMatch,
  localizeLeadsForDealer,
} from './marketLocalization';

test('returns accurate Phoenix AZ and Tempe AZ tax rates, doc fees, and feeder suburbs', () => {
  const phoenix = getLocalMarketDefaults('Phoenix', 'AZ');
  const tempe = getLocalMarketDefaults('Tempe', 'AZ');

  assert.equal(phoenix.salesTaxRate, 8.6);
  assert.equal(phoenix.docFeeTypical, 599);
  assert.equal(phoenix.areaCode, '602');
  assert.ok(phoenix.nearbyCities.some((c) => c.includes('Scottsdale')));

  assert.equal(tempe.salesTaxRate, 8.1);
  assert.equal(tempe.docFeeTypical, 599);
  assert.equal(tempe.areaCode, '480');
  assert.ok(tempe.nearbyCities.some((c) => c.includes('Tempe, AZ')));
  assert.ok(tempe.nearbyCities.some((c) => c.includes('Chandler, AZ')));
});

test('localizes seeded SEO buyer leads to exact dealership location while preserving custom leads', () => {
  const tempePreset = MARKET_PRESETS.find((p) => p.id === 'tempe-az')!;
  const dealer: DealerProfile = {
    name: 'Tempe Honda',
    salespersonName: 'Jordan Cole',
    websiteUrl: 'https://www.tempehonda.com',
    phone: '(480) 555-0199',
    streetAddress: '8030 S Autoplex Loop',
    city: 'Tempe',
    state: 'AZ',
    postalCode: '85284',
    market: tempePreset.market,
  };

  const customLead = {
    ...INITIAL_LEADS[0],
    id: 'lead-custom-999',
    name: 'Custom Buyer',
    city: 'Flagstaff, AZ',
    phone: '(928) 555-0101',
    searchQuery: 'used Honda CR-V Flagstaff',
  };

  const localized = localizeLeadsForDealer([customLead, ...INITIAL_LEADS], dealer);

  // Custom lead untouched
  assert.equal(localized[0].city, 'Flagstaff, AZ');
  assert.equal(localized[0].phone, '(928) 555-0101');

  // Seeded leads localized to Tempe/East Valley & 480 area code
  assert.equal(localized[1].city, 'Tempe, AZ');
  assert.ok(localized[1].phone.startsWith('(480)'));
  assert.ok(localized[1].searchQuery.includes('Tempe'));
  assert.ok(localized[1].searchQuery.includes('AZ'));
});

test('detects franchise brand matches from exact dealership name and generates local SEO keywords', () => {
  const brands = inferFranchiseBrandsFromName('Bell Ford Phoenix');
  assert.deepEqual(brands, ['Ford']);

  const dealer: DealerProfile = {
    name: 'Bell Ford',
    salespersonName: 'Samira Cruz',
    websiteUrl: 'https://www.bellford.com',
    phone: '(602) 555-0123',
    streetAddress: '2401 W Bell Rd',
    city: 'Phoenix',
    state: 'AZ',
    postalCode: '85022',
    market: getLocalMarketDefaults('Phoenix', 'AZ'),
  };

  assert.equal(getDealerTaxRate(dealer), 8.6);
  assert.equal(getDealerDocFee(dealer), 599);

  const f150 = INITIAL_VEHICLES.find((v) => v.make === 'Ford')!;
  const macan = INITIAL_VEHICLES.find((v) => v.make === 'Porsche')!;
  assert.equal(isFranchiseBrandMatch(f150, dealer), true);
  assert.equal(isFranchiseBrandMatch(macan, dealer), false);

  const keywords = buildLocalSeoKeywords(dealer, INITIAL_VEHICLES);
  assert.ok(keywords.some((k) => k.includes('Bell Ford') && k.includes('Phoenix')));
});
