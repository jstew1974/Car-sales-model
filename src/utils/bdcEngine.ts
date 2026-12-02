import type { Appointment, BdcMessage, DealerProfile, Vehicle } from '../types/dealership';
import { calculateDeal } from './desking';
import { formatCurrency, formatNumber } from './inventoryUtils';
import { getDealerDocFee, getDealerTaxRate } from './marketLocalization';

export interface BdcResponseResult {
  replyText: string;
  matchedVehicleIds: string[];
  suggestedAppointment?: BdcMessage['suggestedAppointment'];
  createdAppointment?: Omit<Appointment, 'id'>;
}

function parsePriceCap(text: string): number | null {
  // Matches "under $45,000", "under 45k", "below $50k", "max 60000", "< 40k"
  const match = text.match(/(?:under|below|less than|max|budget|around|up to|<)\s*\$?\s*(\d{2,3}(?:,\d{3})*|\d+(?:\.\d+)?)\s*(k)?/i);
  if (!match) return null;
  const raw = Number(match[1].replace(/,/g, ''));
  if (Number.isNaN(raw)) return null;
  if (match[2] || raw < 300) {
    return Math.round(raw * 1000);
  }
  return Math.round(raw);
}

function parseDownPayment(text: string): number | null {
  const match = text.match(/\$?\s*(\d{1,3}(?:,\d{3})*|\d+(?:\.\d+)?)\s*(k)?\s*(?:down|deposit)/i);
  if (!match) return null;
  const raw = Number(match[1].replace(/,/g, ''));
  if (Number.isNaN(raw)) return null;
  return match[2] || raw < 100 ? Math.round(raw * 1000) : Math.round(raw);
}

function extractTime(text: string): string {
  const timeMatch = text.match(/\b(\d{1,2})(?::(\d{2}))?\s*(am|pm)\b/i);
  if (timeMatch) {
    const hour = timeMatch[1];
    const mins = timeMatch[2] ?? '00';
    const meridiem = timeMatch[3].toUpperCase();
    return `${hour}:${mins} ${meridiem}`;
  }
  if (/morning/i.test(text)) return '10:30 AM';
  if (/afternoon/i.test(text)) return '2:00 PM';
  if (/evening/i.test(text)) return '5:30 PM';
  return '2:00 PM';
}

function extractDate(text: string): string {
  if (/today/i.test(text)) return 'Today';
  if (/tomorrow/i.test(text)) return 'Tomorrow';
  const dayMatch = text.match(/\b(monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b/i);
  if (dayMatch) {
    return dayMatch[1].charAt(0).toUpperCase() + dayMatch[1].slice(1).toLowerCase();
  }
  return 'Tomorrow';
}

function extractCustomerName(text: string): string | null {
  const match = text.match(/(?:my name is|i'm|i am|this is|name:\s*)\s*([A-Z][a-z]+(?:\s+[A-Z][a-z]+)?)/i);
  if (!match) return null;
  const candidate = match[1].trim();
  // Exclude common non-name words
  if (/^(interested|looking|calling|coming|available|free|ready|booking)$/i.test(candidate)) {
    return null;
  }
  return candidate
    .split(/\s+/)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join(' ');
}

function extractContact(text: string): string | null {
  const email = text.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i);
  if (email) return email[0];
  const phone = text.match(/(?:\+?1[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}/);
  if (phone) return phone[0];
  return null;
}

function findMentionedVehicles(text: string, vehicles: Vehicle[]): Vehicle[] {
  const lower = text.toLowerCase();

  // Check exact VIN or stock number first
  const direct = vehicles.filter(
    (v) =>
      lower.includes(v.vin.toLowerCase()) ||
      lower.includes(v.stockNumber.toLowerCase())
  );
  if (direct.length > 0) return direct;

  // Match by make or model tokens
  return vehicles.filter((v) => {
    const makeLower = v.make.toLowerCase();
    const modelLower = v.model.toLowerCase();
    const modelCompact = modelLower.replace(/[-\s]/g, '');
    const lowerCompact = lower.replace(/[-\s]/g, '');
    return (
      lower.includes(makeLower) ||
      lower.includes(modelLower) ||
      (modelCompact.length >= 3 && lowerCompact.includes(modelCompact))
    );
  });
}

export function generateBdcReply(
  userInput: string,
  vehicles: Vehicle[],
  dealer: DealerProfile,
  activeVehicleId?: string
): BdcResponseResult {
  const text = userInput.trim();
  const lower = text.toLowerCase();

  const mentioned = findMentionedVehicles(text, vehicles);
  const contextVehicle =
    mentioned[0] ?? (activeVehicleId ? vehicles.find((v) => v.id === activeVehicleId) : undefined);

  // 1. Booking / Showroom Appointment intent
  const isBookingIntent =
    /\b(book|schedule|appointment|test drive|come in|visit|stop by|reserve|see it|viewing)\b/i.test(lower);

  if (isBookingIntent) {
    const target = contextVehicle ?? vehicles[0];
    const dateLabel = extractDate(text);
    const timeLabel = extractTime(text);
    const customerName = extractCustomerName(text);
    const contact = extractContact(text);
    const vehicleLabel = target
      ? `${target.year} ${target.make} ${target.model} ${target.trim}`
      : 'Showroom Consultation';

    if (customerName && contact) {
      return {
        replyText: `You're all set, ${customerName}! I've reserved the ${vehicleLabel} for your VIP showroom test drive ${dateLabel} at ${timeLabel} (${dealer.streetAddress}, ${dealer.city}). A confirmation has been logged to ${contact}. Ask for Elena at the front desk—we'll have the keys and a transparent out-the-door quote pulled up and waiting.`,
        matchedVehicleIds: target ? [target.id] : [],
        createdAppointment: {
          customerName,
          contact,
          vehicleId: target?.id,
          vehicleLabel,
          dateLabel,
          timeLabel,
          status: 'Confirmed',
          source: 'AI BDC',
          notes: `Booked directly via 24/7 AI BDC chat: "${text}"`,
        },
      };
    }

    return {
      replyText: `I can lock in a VIP test drive for the ${vehicleLabel} (${dateLabel} at ${timeLabel}) right now. Click "Confirm Appointment" below to enter your name and phone/email, or reply with your name and contact info and I'll finalize it immediately.`,
      matchedVehicleIds: target ? [target.id] : [],
      suggestedAppointment: {
        vehicleId: target?.id,
        vehicleLabel,
        dateLabel,
        timeLabel,
      },
    };
  }

  // 2. Payment / Financing estimate intent
  const isPaymentIntent =
    /\b(monthly|payment|finance|financing|apr|down payment|out the door|otd|loan|term|afford)\b/i.test(lower);

  if (isPaymentIntent) {
    const target = contextVehicle ?? vehicles[0];
    if (target) {
      const downPayment = parseDownPayment(text) ?? Math.round(target.price * 0.15);
      const localTax = getDealerTaxRate(dealer);
      const localDoc = getDealerDocFee(dealer);
      const deal60 = calculateDeal({
        vehiclePrice: target.price,
        dealerCost: target.dealerCost,
        daysOnLot: target.daysOnLot,
        downPayment,
        tradeInValue: 0,
        tradeInPayoff: 0,
        apr: 6.49,
        termMonths: 60,
        taxRatePercent: localTax,
        docAndTitleFees: localDoc,
        backendGross: 0,
      });
      const deal72 = calculateDeal({
        vehiclePrice: target.price,
        dealerCost: target.dealerCost,
        daysOnLot: target.daysOnLot,
        downPayment,
        tradeInValue: 0,
        tradeInPayoff: 0,
        apr: 6.79,
        termMonths: 72,
        taxRatePercent: localTax,
        docAndTitleFees: localDoc,
        backendGross: 0,
      });

      return {
        replyText: `Here's a quick financing estimate on the ${target.year} ${target.make} ${target.model} ${target.trim} listed at ${formatCurrency(target.price)} with ${formatCurrency(downPayment)} down (${localTax}% ${dealer.city} est. tax + ${formatCurrency(localDoc)} doc/title -> ${formatCurrency(deal60.outTheDoorPrice)} OTD):\n• 60 months @ 6.49% APR: ~${formatCurrency(deal60.monthlyPayment)}/mo\n• 72 months @ 6.79% APR: ~${formatCurrency(deal72.monthlyPayment)}/mo\nYou can click "Desk This Vehicle" below to add a trade-in or fine-tune your APR, or ask me to schedule a test drive at ${dealer.name}.`,
        matchedVehicleIds: [target.id],
      };
    }
  }

  // 3. Aged Inventory / Best Deals / Discount Hunters
  if (/\b(best deal|discount|negotiable|aged|oldest|longest|markdown|clearance|special)\b/i.test(lower)) {
    const aged = [...vehicles]
      .filter((v) => v.daysOnLot >= 60)
      .sort((a, b) => b.daysOnLot - a.daysOnLot)
      .slice(0, 3);

    const picks = aged.length > 0 ? aged : [...vehicles].sort((a, b) => b.daysOnLot - a.daysOnLot).slice(0, 3);
    const listText = picks
      .map(
        (v) =>
          `• ${v.year} ${v.make} ${v.model} ${v.trim} — ${formatCurrency(v.price)} (${formatNumber(v.mileage)} mi, ${v.daysOnLot} days on lot)`
      )
      .join('\n');

    return {
      replyText: `Great timing—our management team is especially motivated on these ${picks.length} aged units that have been on our lot 60+ days:\n${listText}\nWould you like me to run an out-the-door payment quote on one of these or reserve a showroom visit?`,
      matchedVehicleIds: picks.map((v) => v.id),
    };
  }

  // 4. Trade-in appraisal inquiry
  if (/\b(trade|trade-in|trade in|appraise|appraisal|my current car)\b/i.test(lower)) {
    return {
      replyText: `We accept all makes and models on trade—even if you still have a loan payoff! Your trade-in value also reduces your taxable purchase price here in ${dealer.state}. Tell me the year, model, and approximate mileage of your current vehicle, or schedule a 15-minute in-person appraisal during a test drive.`,
      matchedVehicleIds: contextVehicle ? [contextVehicle.id] : [],
      suggestedAppointment: {
        vehicleId: contextVehicle?.id,
        vehicleLabel: contextVehicle
          ? `${contextVehicle.year} ${contextVehicle.make} ${contextVehicle.model} + Trade Appraisal`
          : '15-Min Trade-In Appraisal & Showroom Visit',
        dateLabel: 'Tomorrow',
        timeLabel: '1:30 PM',
      },
    };
  }

  // 5. Hours / Location / Contact
  if (/\b(hours|open|location|address|where are you|phone|call)\b/i.test(lower)) {
    return {
      replyText: `${dealer.name} is located at ${dealer.streetAddress}, ${dealer.city}, ${dealer.state} ${dealer.postalCode}. Our showroom is open Monday–Saturday 9:00 AM – 8:00 PM and Sunday 11:00 AM – 6:00 PM, and our Digital BDC team answers 24/7. You can also call ${dealer.phone} or book an appointment right in this chat.`,
      matchedVehicleIds: [],
    };
  }

  // 6. Specific vehicle / body style / fuel / budget inventory search
  const priceCap = parsePriceCap(text);
  const wantsSuv = /\b(suv|crossover|family)\b/i.test(lower);
  const wantsTruck = /\b(truck|pickup|4wd|towing|tow)\b/i.test(lower);
  const wantsSedan = /\b(sedan|car|commuter)\b/i.test(lower);
  const wantsElectric = /\b(ev|electric|tesla|rivian)\b/i.test(lower);
  const wantsHybrid = /\b(hybrid|mpg|fuel efficient)\b/i.test(lower);
  const wantsLowMiles = /\b(low mile|low mileage|new|under 10k miles)\b/i.test(lower);

  let results = mentioned.length > 0 ? [...mentioned] : [...vehicles];

  if (wantsSuv) {
    results = results.filter((v) => v.bodyStyle.toLowerCase().includes('suv'));
  }
  if (wantsTruck) {
    results = results.filter((v) => v.bodyStyle === 'Truck');
  }
  if (wantsSedan) {
    results = results.filter((v) => v.bodyStyle === 'Sedan');
  }
  if (wantsElectric) {
    results = results.filter((v) => v.fuelType === 'Electric');
  }
  if (wantsHybrid) {
    results = results.filter((v) => v.fuelType === 'Hybrid');
  }
  if (priceCap !== null) {
    results = results.filter((v) => v.price <= priceCap);
  }
  if (wantsLowMiles) {
    results = results.filter((v) => v.mileage <= 12000);
  }

  const hasFilterCriteria =
    mentioned.length > 0 ||
    priceCap !== null ||
    wantsSuv ||
    wantsTruck ||
    wantsSedan ||
    wantsElectric ||
    wantsHybrid ||
    wantsLowMiles ||
    /\b(inventory|in stock|available|show me|what do you have|vehicles|cars)\b/i.test(lower);

  if (hasFilterCriteria) {
    if (results.length === 0) {
      const closest = [...vehicles].sort((a, b) => a.price - b.price).slice(0, 2);
      return {
        replyText: `I checked our live lot (${vehicles.length} vehicles in stock) and didn't find an exact match for those criteria${priceCap ? ` under ${formatCurrency(priceCap)}` : ''}. Here are our closest value options currently available—would you like to see payment options on either of these?`,
        matchedVehicleIds: closest.map((v) => v.id),
      };
    }

    const topMatches = results.sort((a, b) => a.price - b.price).slice(0, 3);
    const summaryLines = topMatches
      .map(
        (v) =>
          `• ${v.year} ${v.make} ${v.model} ${v.trim} (${v.exteriorColor}) — ${formatCurrency(v.price)} · ${formatNumber(v.mileage)} mi · VIN ${v.vin}`
      )
      .join('\n');

    return {
      replyText: `I checked our live inventory and found ${results.length} matching vehicle${results.length === 1 ? '' : 's'}${topMatches.length < results.length ? ` (showing top ${topMatches.length})` : ''}:\n${summaryLines}\nWould you like a monthly payment estimate or a test drive appointment on any of these?`,
      matchedVehicleIds: topMatches.map((v) => v.id),
    };
  }

  // 7. Helpful conversational fallback
  const minPrice = Math.min(...vehicles.map((v) => v.price));
  const maxPrice = Math.max(...vehicles.map((v) => v.price));
  return {
    replyText: `I'm Elena, your 24/7 Digital Showroom Specialist at ${dealer.name} in ${dealer.city}, ${dealer.state}. We currently have ${vehicles.length} vehicles in live inventory ranging from ${formatCurrency(minPrice)} to ${formatCurrency(maxPrice)}. Ask me to search by body style or budget (e.g., "SUVs under $45,000"), calculate monthly payments with ${dealer.city} taxes, highlight our best aged-lot deals, or book a showroom test drive!`,
    matchedVehicleIds: [],
  };
}
