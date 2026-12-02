import { useEffect, useRef, useState } from 'react';
import {
  Calculator,
  CalendarCheck,
  CheckCircle2,
  RotateCcw,
  Send,
  XCircle,
} from 'lucide-react';
import type { Appointment, BdcMessage, DealerProfile, Vehicle } from '../types/dealership';
import { generateBdcReply } from '../utils/bdcEngine';
import { formatCurrency, formatNumber } from '../utils/inventoryUtils';
import { VehicleThumb } from './VehicleThumb';

interface BdcChatViewProps {
  vehicles: Vehicle[];
  dealer: DealerProfile;
  messages: BdcMessage[];
  onAppendMessages: (newMessages: BdcMessage[]) => void;
  onResetChat: () => void;
  appointments: Appointment[];
  onCreateAppointment: (apt: Omit<Appointment, 'id'>) => Appointment;
  onUpdateAppointmentStatus: (id: string, status: Appointment['status']) => void;
  onDeskVehicle: (vehicleId: string) => void;
  focusVehicleId?: string;
}

const QUICK_PROMPTS = [
  'Show me SUVs under $45,000',
  'What are your best deals on aged inventory?',
  'Monthly payment on the Ford F-150 with $10k down',
  'Book a test drive on the Porsche Macan tomorrow at 2:00 PM',
];

export function BdcChatView({
  vehicles,
  dealer,
  messages,
  onAppendMessages,
  onResetChat,
  appointments,
  onCreateAppointment,
  onUpdateAppointmentStatus,
  onDeskVehicle,
  focusVehicleId,
}: BdcChatViewProps) {
  const [input, setInput] = useState('');
  const [activeBookingDraft, setActiveBookingDraft] = useState<{
    vehicleId?: string;
    vehicleLabel: string;
    dateLabel: string;
    timeLabel: string;
  } | null>(null);
  const [guestName, setGuestName] = useState('');
  const [guestContact, setGuestContact] = useState('');
  const [bookingError, setBookingError] = useState('');

  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, activeBookingDraft]);

  const sendMessage = (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed) return;

    const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const buyerMsg: BdcMessage = {
      id: `msg-buyer-${Date.now()}`,
      sender: 'buyer',
      text: trimmed,
      timestamp: now,
    };

    const result = generateBdcReply(trimmed, vehicles, dealer, focusVehicleId);

    let bookedId: string | undefined;
    if (result.createdAppointment) {
      const created = onCreateAppointment(result.createdAppointment);
      bookedId = created.id;
      setActiveBookingDraft(null);
    } else if (result.suggestedAppointment) {
      setActiveBookingDraft(result.suggestedAppointment);
    }

    const aiMsg: BdcMessage = {
      id: `msg-ai-${Date.now() + 1}`,
      sender: 'ai',
      text: result.replyText,
      timestamp: now,
      matchedVehicleIds: result.matchedVehicleIds,
      suggestedAppointment: result.suggestedAppointment,
      bookedAppointmentId: bookedId,
    };

    onAppendMessages([buyerMsg, aiMsg]);
    setInput('');
  };

  const handleConfirmBookingForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeBookingDraft) return;
    if (!guestName.trim() || !guestContact.trim()) {
      setBookingError('Please enter both buyer name and phone number or email.');
      return;
    }

    const created = onCreateAppointment({
      customerName: guestName.trim(),
      contact: guestContact.trim(),
      vehicleId: activeBookingDraft.vehicleId,
      vehicleLabel: activeBookingDraft.vehicleLabel,
      dateLabel: activeBookingDraft.dateLabel,
      timeLabel: activeBookingDraft.timeLabel,
      status: 'Confirmed',
      source: 'AI BDC',
      notes: 'Confirmed via interactive AI BDC booking card.',
    });

    const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    onAppendMessages([
      {
        id: `msg-confirm-${Date.now()}`,
        sender: 'ai',
        text: `Appointment confirmed for ${created.customerName}! We have the ${created.vehicleLabel} reserved for ${created.dateLabel} at ${created.timeLabel}. Confirmation sent to ${created.contact}.`,
        timestamp: now,
        bookedAppointmentId: created.id,
      },
    ]);

    setGuestName('');
    setGuestContact('');
    setBookingError('');
    setActiveBookingDraft(null);
  };

  const openQuickBookingForVehicle = (vehicle: Vehicle) => {
    setActiveBookingDraft({
      vehicleId: vehicle.id,
      vehicleLabel: `${vehicle.year} ${vehicle.make} ${vehicle.model} ${vehicle.trim}`,
      dateLabel: 'Tomorrow',
      timeLabel: '2:00 PM',
    });
    setBookingError('');
  };

  const confirmedCount = appointments.filter((a) => a.status === 'Confirmed').length;

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
      {/* Main AI BDC Chat Window */}
      <section
        aria-label="AI BDC showroom chat simulator"
        className="xl:col-span-8 bg-white border border-slate-200 rounded-xl flex flex-col overflow-hidden"
      >
        {/* Chat Header */}
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-base font-bold text-slate-900">
              Elena Vance — 24/7 AI BDC Showroom Specialist
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Connected to {vehicles.length} live inventory units · Instant payment quotes &amp; showroom booking
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              onResetChat();
              setActiveBookingDraft(null);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-600 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Reset Chat</span>
          </button>
        </div>

        {/* Suggested Buyer Scenarios */}
        <div className="px-5 py-3 bg-slate-50/70 border-b border-slate-200 flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-slate-500 mr-1">Try buyer prompt:</span>
          {QUICK_PROMPTS.map((prompt) => (
            <button
              key={prompt}
              type="button"
              onClick={() => sendMessage(prompt)}
              className="px-2.5 py-1 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:border-blue-600 hover:text-blue-700 transition-colors cursor-pointer"
            >
              {prompt}
            </button>
          ))}
        </div>

        {/* Message Stream */}
        <div
          aria-live="polite"
          className="p-5 space-y-4 overflow-y-auto h-[460px] bg-slate-50/40"
        >
          {messages.map((msg) => {
            const matchedVehicles = (msg.matchedVehicleIds ?? [])
              .map((id) => vehicles.find((v) => v.id === id))
              .filter((v): v is Vehicle => Boolean(v));

            return (
              <div
                key={msg.id}
                className={`flex flex-col ${
                  msg.sender === 'buyer' ? 'items-end' : 'items-start'
                }`}
              >
                <div
                  className={`max-w-[88%] rounded-xl px-4 py-3 text-sm leading-relaxed whitespace-pre-line ${
                    msg.sender === 'buyer'
                      ? 'bg-blue-700 text-white'
                      : 'bg-white text-slate-800 border border-slate-200'
                  }`}
                >
                  <div className="flex items-center justify-between gap-4 mb-1 text-[11px]">
                    <span
                      className={`font-semibold ${
                        msg.sender === 'buyer' ? 'text-blue-100' : 'text-slate-500'
                      }`}
                    >
                      {msg.sender === 'buyer' ? 'Prospective Buyer' : 'Elena Vance · AI BDC'}
                    </span>
                    <span
                      className={`font-mono tabular-nums ${
                        msg.sender === 'buyer' ? 'text-blue-200' : 'text-slate-400'
                      }`}
                    >
                      {msg.timestamp}
                    </span>
                  </div>
                  <p>{msg.text}</p>

                  {msg.bookedAppointmentId && (
                    <div className="mt-2.5 pt-2.5 border-t border-slate-100 flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                      <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>Logged to Showroom Appointment Schedule</span>
                    </div>
                  )}
                </div>

                {/* Live Matched Vehicle Action Cards */}
                {matchedVehicles.length > 0 && (
                  <div className="mt-2.5 w-full max-w-[88%] space-y-2">
                    {matchedVehicles.map((vehicle) => (
                      <div
                        key={vehicle.id}
                        className="bg-white border border-slate-200 rounded-lg p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <VehicleThumb vehicle={vehicle} size="sm" />
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-slate-900 truncate">
                              {vehicle.year} {vehicle.make} {vehicle.model} {vehicle.trim}
                            </p>
                            <p className="text-xs text-slate-500 font-mono tabular-nums mt-0.5">
                              {formatCurrency(vehicle.price)} · {formatNumber(vehicle.mileage)} mi ·{' '}
                              {vehicle.daysOnLot}d on lot
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => onDeskVehicle(vehicle.id)}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap cursor-pointer"
                          >
                            <Calculator className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Desk Vehicle</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => openQuickBookingForVehicle(vehicle)}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-white bg-blue-700 rounded-md hover:bg-blue-800 transition-colors whitespace-nowrap cursor-pointer"
                          >
                            <CalendarCheck className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Book Test Drive</span>
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}

          {/* Inline Interactive Appointment Confirmation Card */}
          {activeBookingDraft && (
            <form
              onSubmit={handleConfirmBookingForm}
              className="bg-white border border-blue-200 rounded-xl p-4 space-y-3 max-w-lg"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900">
                  Confirm Showroom Appointment
                </h3>
                <button
                  type="button"
                  onClick={() => setActiveBookingDraft(null)}
                  className="text-xs text-slate-500 hover:text-slate-800 cursor-pointer"
                >
                  Dismiss
                </button>
              </div>
              <p className="text-xs text-slate-600">
                Vehicle: <strong className="text-slate-900">{activeBookingDraft.vehicleLabel}</strong>
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="bdc-guest-name" className="block text-xs font-medium text-slate-600 mb-1">
                    Buyer Full Name
                  </label>
                  <input
                    id="bdc-guest-name"
                    type="text"
                    value={guestName}
                    onChange={(e) => {
                      setGuestName(e.target.value);
                      setBookingError('');
                    }}
                    placeholder="e.g. Morgan Ellis"
                    className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700"
                  />
                </div>
                <div>
                  <label htmlFor="bdc-guest-contact" className="block text-xs font-medium text-slate-600 mb-1">
                    Phone or Email
                  </label>
                  <input
                    id="bdc-guest-contact"
                    type="text"
                    value={guestContact}
                    onChange={(e) => {
                      setGuestContact(e.target.value);
                      setBookingError('');
                    }}
                    placeholder="(512) 555-0199"
                    className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700"
                  />
                </div>
                <div>
                  <label htmlFor="bdc-date-select" className="block text-xs font-medium text-slate-600 mb-1">
                    Preferred Day
                  </label>
                  <select
                    id="bdc-date-select"
                    value={activeBookingDraft.dateLabel}
                    onChange={(e) =>
                      setActiveBookingDraft({ ...activeBookingDraft, dateLabel: e.target.value })
                    }
                    className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded-md bg-white"
                  >
                    <option value="Today">Today</option>
                    <option value="Tomorrow">Tomorrow</option>
                    <option value="Wednesday">Wednesday</option>
                    <option value="Thursday">Thursday</option>
                    <option value="Friday">Friday</option>
                    <option value="Saturday">Saturday</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="bdc-time-select" className="block text-xs font-medium text-slate-600 mb-1">
                    Preferred Time
                  </label>
                  <select
                    id="bdc-time-select"
                    value={activeBookingDraft.timeLabel}
                    onChange={(e) =>
                      setActiveBookingDraft({ ...activeBookingDraft, timeLabel: e.target.value })
                    }
                    className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded-md bg-white"
                  >
                    <option value="10:00 AM">10:00 AM</option>
                    <option value="11:30 AM">11:30 AM</option>
                    <option value="1:30 PM">1:30 PM</option>
                    <option value="2:00 PM">2:00 PM</option>
                    <option value="3:30 PM">3:30 PM</option>
                    <option value="5:00 PM">5:00 PM</option>
                  </select>
                </div>
              </div>

              {bookingError && <p className="text-xs font-medium text-red-700">{bookingError}</p>}

              <div className="flex justify-end">
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors cursor-pointer"
                >
                  <CalendarCheck className="w-4 h-4" aria-hidden="true" />
                  <span>Confirm Appointment</span>
                </button>
              </div>
            </form>
          )}

          <div ref={chatEndRef} />
        </div>

        {/* Message Input Bar */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage(input);
          }}
          className="p-4 border-t border-slate-200 bg-white flex items-center gap-2.5"
        >
          <label htmlFor="bdc-chat-input" className="sr-only">
            Type a buyer message to the AI BDC assistant
          </label>
          <input
            id="bdc-chat-input"
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about in-stock vehicles, monthly payments, trade-ins, or book a test drive..."
            className="flex-1 px-4 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700"
          />
          <button
            type="submit"
            disabled={!input.trim()}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 disabled:opacity-45 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Send className="w-4 h-4" aria-hidden="true" />
            <span>Send</span>
          </button>
        </form>
      </section>

      {/* Right Rail: Scheduled Showroom Appointments */}
      <aside
        aria-label="Scheduled showroom appointments"
        className="xl:col-span-4 bg-white border border-slate-200 rounded-xl overflow-hidden"
      >
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h2 className="font-display text-base font-bold text-slate-900">
              Showroom Appointments
            </h2>
            <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
              {confirmedCount} confirmed · {appointments.length} total logged
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              const first = vehicles[0];
              setActiveBookingDraft({
                vehicleId: first?.id,
                vehicleLabel: first
                  ? `${first.year} ${first.make} ${first.model} ${first.trim}`
                  : 'Showroom Consultation',
                dateLabel: 'Tomorrow',
                timeLabel: '2:00 PM',
              });
            }}
            className="text-xs font-semibold text-blue-700 hover:text-blue-900 whitespace-nowrap cursor-pointer"
          >
            + Quick Book
          </button>
        </div>

        <div className="divide-y divide-slate-100 max-h-[540px] overflow-y-auto">
          {appointments.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              No appointments booked yet. Ask Elena to schedule a test drive in the chat.
            </div>
          ) : (
            appointments.map((apt) => (
              <div key={apt.id} className="p-4 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{apt.customerName}</p>
                    <p className="text-xs text-slate-500 font-mono tabular-nums mt-0.5">
                      {apt.dateLabel} · {apt.timeLabel} · {apt.contact}
                    </p>
                  </div>
                  <span
                    className={`text-xs font-semibold whitespace-nowrap ${
                      apt.status === 'Confirmed'
                        ? 'text-emerald-700'
                        : apt.status === 'Completed'
                        ? 'text-blue-700'
                        : 'text-slate-400 line-through'
                    }`}
                  >
                    {apt.status}
                  </span>
                </div>

                <p className="text-xs font-medium text-slate-700">{apt.vehicleLabel}</p>
                {apt.notes && <p className="text-xs text-slate-500">{apt.notes}</p>}

                {apt.status === 'Confirmed' && (
                  <div className="pt-1 flex items-center gap-3 text-xs">
                    <button
                      type="button"
                      onClick={() => onUpdateAppointmentStatus(apt.id, 'Completed')}
                      className="inline-flex items-center gap-1 font-medium text-emerald-700 hover:text-emerald-900 cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Mark Showed</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onUpdateAppointmentStatus(apt.id, 'Cancelled')}
                      className="inline-flex items-center gap-1 font-medium text-slate-500 hover:text-red-700 cursor-pointer"
                    >
                      <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Cancel</span>
                    </button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </aside>
    </div>
  );
}
