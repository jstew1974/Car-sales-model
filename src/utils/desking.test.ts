import test from 'node:test';
import assert from 'node:assert/strict';
import { buildTermComparison, calculateDeal, calculateMonthlyPayment } from './desking';

test('calculates standard and 0% APR monthly amortization payments accurately', () => {
  // 0% APR: $36,000 over 36 months = $1,000/mo
  assert.equal(Math.round(calculateMonthlyPayment(36000, 0, 36)), 1000);

  // Standard 6% APR: $30,000 over 60 months ≈ $579.98 -> $580
  const standard = calculateMonthlyPayment(30000, 6.0, 60);
  assert.ok(Math.abs(standard - 579.98) < 0.1, `Expected ~579.98, got ${standard}`);
});

test('calculates out-the-door price, trade-in tax credit, and dealer gross profit', () => {
  const result = calculateDeal({
    vehiclePrice: 50000,
    dealerCost: 45000,
    daysOnLot: 20, // 20 * 45 = $900 holding cost
    downPayment: 5000,
    tradeInValue: 10000,
    tradeInPayoff: 2000, // net trade equity = +$8,000
    apr: 6.0,
    termMonths: 60,
    taxRatePercent: 8.0,
    docAndTitleFees: 500,
    backendGross: 1200,
    dailyHoldingCost: 45,
  });

  // Taxable = 50,000 - 10,000 = 40,000 -> Sales Tax @ 8% = 3,200
  assert.equal(result.taxableAmount, 40000);
  assert.equal(result.salesTax, 3200);
  // OTD = 50,000 + 3,200 + 500 = 53,700
  assert.equal(result.outTheDoorPrice, 53700);
  // Amount Financed = 53,700 - 5,000 - 8,000 = 40,700
  assert.equal(result.amountFinanced, 40700);
  // Front-End = 50,000 - 45,000 = 5,000; Holding = 900; After Hold = 4,100; Total = 4,100 + 1,200 = 5,300
  assert.equal(result.frontEndGross, 5000);
  assert.equal(result.holdingCost, 900);
  assert.equal(result.frontEndGrossAfterHold, 4100);
  assert.equal(result.totalDealerGross, 5300);
  assert.ok(result.monthlyPayment > 780 && result.monthlyPayment < 795);
});

test('builds 36-72 month term comparison with monotonically decreasing monthly payments', () => {
  const rows = buildTermComparison(40000, 6.5);
  assert.equal(rows.length, 4);
  assert.deepEqual(
    rows.map((r) => r.termMonths),
    [36, 48, 60, 72]
  );
  for (let i = 1; i < rows.length; i++) {
    assert.ok(rows[i].monthlyPayment < rows[i - 1].monthlyPayment);
    assert.ok(rows[i].totalInterest > rows[i - 1].totalInterest);
  }
});
