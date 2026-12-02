import type { DealCalculation, DealInput, TermComparisonRow } from '../types/dealership';
import { DAILY_HOLDING_COST } from './inventoryUtils';

export const STANDARD_TERMS = [36, 48, 60, 72] as const;

export function calculateMonthlyPayment(
  principal: number,
  annualAprPercent: number,
  termMonths: number
): number {
  const safePrincipal = Math.max(0, principal);
  const safeMonths = Math.max(1, Math.round(termMonths));
  if (safePrincipal === 0) return 0;

  const monthlyRate = Math.max(0, annualAprPercent) / 100 / 12;
  if (monthlyRate === 0) {
    return safePrincipal / safeMonths;
  }

  const factor = Math.pow(1 + monthlyRate, safeMonths);
  return (safePrincipal * (monthlyRate * factor)) / (factor - 1);
}

export function calculateDeal(input: DealInput): DealCalculation {
  const vehiclePrice = Math.max(0, input.vehiclePrice);
  const dealerCost = Math.max(0, input.dealerCost);
  const downPayment = Math.max(0, input.downPayment);
  const tradeInValue = Math.max(0, input.tradeInValue);
  const tradeInPayoff = Math.max(0, input.tradeInPayoff);
  const taxRate = Math.max(0, input.taxRatePercent) / 100;
  const docAndTitleFees = Math.max(0, input.docAndTitleFees);
  const backendGross = Math.max(0, input.backendGross);
  const dailyHoldingCost = input.dailyHoldingCost ?? DAILY_HOLDING_COST;

  // Most US states credit trade-in value against taxable price
  const taxableAmount = Math.max(0, vehiclePrice - tradeInValue);
  const salesTax = Math.round(taxableAmount * taxRate);

  // Out-the-door (OTD) total price before down payment / financing
  const outTheDoorPrice = Math.round(vehiclePrice + salesTax + docAndTitleFees);

  // Net trade equity can be positive or negative (upside-down loan payoff)
  const netTradeEquity = Math.round(tradeInValue - tradeInPayoff);

  // Amount financed = OTD - Down Payment - Net Trade Equity
  const amountFinanced = Math.max(0, Math.round(outTheDoorPrice - downPayment - netTradeEquity));

  const exactMonthly = calculateMonthlyPayment(amountFinanced, input.apr, input.termMonths);
  const monthlyPayment = Math.round(exactMonthly);
  const totalOfPayments = Math.round(exactMonthly * input.termMonths);
  const totalInterest = Math.max(0, Math.round(totalOfPayments - amountFinanced));

  // Dealer profitability math
  const holdingCost = Math.max(0, Math.round(input.daysOnLot * dailyHoldingCost));
  const frontEndGross = Math.round(vehiclePrice - dealerCost);
  const frontEndGrossAfterHold = Math.round(frontEndGross - holdingCost);
  const totalDealerGross = Math.round(frontEndGrossAfterHold + backendGross);
  const grossMarginPercent =
    vehiclePrice > 0 ? Number(((totalDealerGross / vehiclePrice) * 100).toFixed(1)) : 0;

  return {
    taxableAmount,
    salesTax,
    outTheDoorPrice,
    netTradeEquity,
    amountFinanced,
    monthlyPayment,
    totalInterest,
    totalOfPayments,
    holdingCost,
    frontEndGross,
    frontEndGrossAfterHold,
    backendGross,
    totalDealerGross,
    grossMarginPercent,
  };
}

export function buildTermComparison(
  amountFinanced: number,
  annualAprPercent: number,
  terms: readonly number[] = STANDARD_TERMS
): TermComparisonRow[] {
  return terms.map((termMonths) => {
    const exactMonthly = calculateMonthlyPayment(amountFinanced, annualAprPercent, termMonths);
    const totalOfPayments = Math.round(exactMonthly * termMonths);
    const totalInterest = Math.max(0, Math.round(totalOfPayments - amountFinanced));
    return {
      termMonths,
      monthlyPayment: Math.round(exactMonthly),
      totalInterest,
      totalOfPayments,
    };
  });
}
