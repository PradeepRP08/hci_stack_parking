import React, { useState } from 'react';
import {
  CalendarClock,
  Clock,
  KeyRound,
  LogIn,
  LogOut,
  Search,
  Ticket,
  AlertTriangle,
  X,
} from 'lucide-react';
import { useTower } from '../state/TowerStore';
import {
  VEHICLE_CATALOG,
  computeParkingInvoice,
  formatCurrency,
  formatDuration,
} from '../core/towerRules';
import { CarSilhouette } from '../ui/CarSilhouette';

export default function RetrievalView() {
  const {
    bays,
    searchOccupied,
    searchReserved,
    dispatchRetrieve,
    checkInReservation,
    emergencyLock,
    lift,
    pendingCheckout,
    setView,
  } = useTower();

  const [query, setQuery] = useState('');
  const [confirmBay, setConfirmBay] = useState(null);

  const allOccupied = bays.filter((b) => b.status === 'occupied' && b.vehicle);
  const allReserved = bays.filter((b) => b.status === 'reserved' && b.reservation);
  const results = searchOccupied(query);
  const qUpper = query.trim().toUpperCase();
  const reservedMatches = qUpper ? searchReserved(qUpper) : [];

  const primaryOccupied = qUpper ? results[0] || null : null;
  const primaryReserved = qUpper && !primaryOccupied ? reservedMatches[0] || null : null;
  const suggestionText = allOccupied
    .slice(0, 2)
    .map((b) => b.vehicle.plate)
    .concat(allReserved.slice(0, 1).map((b) => b.reservation.plate))
    .join(', ');

  const confirmInvoice = confirmBay?.vehicle ? computeParkingInvoice(confirmBay.vehicle) : null;

  const handlePrimaryAction = () => {
    if (primaryOccupied) {
      setConfirmBay(primaryOccupied);
    } else if (primaryReserved) {
      checkInReservation(primaryReserved.id);
    }
  };

  return (
    <div className="space-y-5">
      {pendingCheckout && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-300 bg-amber-50 px-5 py-3.5 text-xs font-semibold text-amber-900">
          <span>
            <strong className="font-mono">{pendingCheckout.vehicle.plate}</strong> is already waiting at Ground Bay G for payment.
          </span>
          <button
            type="button"
            onClick={() => setView('checkout')}
            className="rounded-lg bg-amber-600 px-3 py-1.5 font-bold text-white hover:bg-amber-700"
          >
            Go to Checkout
          </button>
        </div>
      )}

      {/* Search + Quick-Tap Chips + Direct Action Card */}
      <div className="space-y-3.5 rounded-2xl border border-slate-200 bg-white p-5 hc-card">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label htmlFor="retrieve-search" className="text-xs font-bold text-slate-700 hc-text-muted">
            Search by license plate, bay ID, owner, or ticket number (includes reservations)
          </label>
          <span className="rounded-full bg-blue-50 px-2.5 py-0.5 font-mono text-[11px] font-bold text-blue-800">
            {allOccupied.length} Parked · {allReserved.length} Booked
          </span>
        </div>

        {/* Quick-Tap Occupied & Reserved Chips */}
        {(allOccupied.length > 0 || allReserved.length > 0) && (
          <div className="flex flex-wrap gap-1.5">
            {allOccupied.map((b) => (
              <button
                key={b.id}
                type="button"
                onClick={() => setQuery(b.vehicle.plate)}
                className={`rounded-lg border px-2.5 py-1 font-mono text-[10px] font-bold transition ${
                  qUpper === b.vehicle.plate
                    ? 'border-blue-700 bg-blue-700 text-white'
                    : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-blue-400'
                }`}
              >
                {b.id}: {b.vehicle.plate}
              </button>
            ))}
            {allReserved.map((b) => (
              <button
                key={b.id}
                type="button"
                onClick={() => setQuery(b.reservation.plate)}
                className={`rounded-lg border px-2.5 py-1 font-mono text-[10px] font-bold transition ${
                  qUpper === b.reservation.plate
                    ? 'border-amber-500 bg-amber-500 text-slate-950'
                    : 'border-amber-200 bg-amber-50 text-amber-900 hover:border-amber-400'
                }`}
              >
                {b.id}: {b.reservation.plate} (Booked)
              </button>
            ))}
          </div>
        )}

        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            id="retrieve-search"
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="e.g., TN-38-KJ-4821, L2-A, L3-B, Harish, or SB-4112"
            className="w-full rounded-xl border border-slate-300 bg-slate-50 py-3 pl-10 pr-4 font-mono text-sm font-semibold text-slate-900 placeholder:font-sans placeholder:font-normal focus:border-blue-600 focus:bg-white focus:outline-none"
          />
        </div>

        {/* Live Match Preview */}
        {qUpper && (
          primaryOccupied ? (
            <div className="flex items-center justify-between rounded-xl border border-blue-200 bg-blue-50 px-4 py-2.5 text-xs">
              <span className="font-mono font-bold text-slate-900">
                {primaryOccupied.id} · {primaryOccupied.vehicle.plate}
              </span>
              <span className="font-bold text-blue-800">Occupied</span>
            </div>
          ) : primaryReserved ? (
            <div className="flex items-center justify-between rounded-xl border border-amber-300 bg-amber-50 px-4 py-2.5 text-xs">
              <span className="font-mono font-bold text-amber-950">
                {primaryReserved.id} · {primaryReserved.reservation.plate}
              </span>
              <span className="font-bold text-amber-800">Reserved Booking</span>
            </div>
          ) : (
            <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs text-red-700">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>
                No parked car or booking found for “{query}”. Try{' '}
                <strong className="font-mono">{suggestionText || 'L1-B'}</strong>.
              </span>
            </div>
          )
        )}

        <button
          type="button"
          disabled={emergencyLock || lift.running || (!primaryOccupied && !primaryReserved)}
          onClick={handlePrimaryAction}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-700 py-3 text-xs font-extrabold text-white transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {primaryReserved ? <LogIn className="h-4 w-4" /> : <KeyRound className="h-4 w-4" />}
          <span>
            {primaryOccupied
              ? `Retrieve Vehicle (${primaryOccupied.id})`
              : primaryReserved
                ? `Check-In Booking (${primaryReserved.id})`
                : 'Select or Search a Vehicle Above'}
          </span>
        </button>
      </div>

      {/* Matching Reservations List */}
      {reservedMatches.length > 0 && (
        <div className="space-y-2.5">
          {reservedMatches.map((bay) => (
            <div
              key={bay.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4"
            >
              <div className="flex items-center gap-3">
                <CalendarClock className="h-5 w-5 text-amber-700" />
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-sm font-extrabold text-amber-950">
                      {bay.reservation.plate}
                    </span>
                    <span className="rounded bg-amber-200 px-2 py-0.5 font-mono text-[10px] font-bold text-amber-950">
                      {bay.id}
                    </span>
                  </div>
                  <div className="text-xs text-amber-800">
                    Booked by {bay.reservation.owner} · {bay.reservation.window}
                  </div>
                </div>
              </div>
              <button
                type="button"
                disabled={emergencyLock || lift.running}
                onClick={() => checkInReservation(bay.id)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-amber-600 px-4 py-2 text-xs font-bold text-white hover:bg-amber-700 disabled:opacity-40"
              >
                <LogIn className="h-4 w-4" /> Check-In Now
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Results Grid */}
      {results.length === 0 && reservedMatches.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center hc-card">
          <p className="text-sm font-bold text-slate-700 hc-ink">No matching vehicles found in the tower.</p>
          <p className="mt-1 text-xs text-slate-500">Try clearing the search query or check the Activity Log.</p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {results.map((bay) => {
            const car = bay.vehicle;
            const spec = VEHICLE_CATALOG[car.type] || VEHICLE_CATALOG.sedan;
            const invoice = computeParkingInvoice(car);
            return (
              <div
                key={bay.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition hover:border-blue-300 hc-card"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="rounded-lg bg-slate-900 px-2.5 py-1 font-mono text-xs font-extrabold text-white">
                          {bay.id}
                        </span>
                        <span className="text-xs font-semibold text-slate-500">{spec.name}</span>
                      </div>
                      <div className="mt-2 font-mono text-xl font-extrabold tracking-wider text-slate-900 hc-ink">
                        {car.plate}
                      </div>
                      <div className="text-xs text-slate-500">Driver: {car.owner}</div>
                    </div>
                    <CarSilhouette type={car.type} className="h-10 w-20 shrink-0" />
                  </div>

                  <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3 text-center font-mono hc-subtle">
                    <div>
                      <div className="flex items-center justify-center gap-1 text-[9px] uppercase text-slate-400">
                        <Clock className="h-2.5 w-2.5" /> Stay
                      </div>
                      <div className="mt-0.5 text-xs font-bold text-slate-900 hc-ink">
                        {formatDuration(invoice.minutes)}
                      </div>
                    </div>
                    <div>
                      <div className="flex items-center justify-center gap-1 text-[9px] uppercase text-slate-400">
                        <Ticket className="h-2.5 w-2.5" /> Ticket
                      </div>
                      <div className="mt-0.5 text-xs font-bold text-slate-900 hc-ink">
                        {car.ticketId || '—'}
                      </div>
                    </div>
                    <div>
                      <div className="text-[9px] uppercase text-slate-400">Est. Total</div>
                      <div className="mt-0.5 text-xs font-extrabold text-emerald-700">
                        {formatCurrency(invoice.total)}
                      </div>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={emergencyLock || lift.running}
                  onClick={() => setConfirmBay(bay)}
                  className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-blue-700 py-2.5 text-xs font-extrabold text-white transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-45"
                >
                  <LogOut className="h-4 w-4" /> Dispatch Retrieval to Bay G
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* Confirmation Modal (Error Prevention) */}
      {confirmBay && confirmBay.vehicle && confirmInvoice && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-retrieve-title"
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl hc-card">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-2.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-100 text-amber-800">
                  <AlertTriangle className="h-5 w-5" />
                </div>
                <div>
                  <h2 id="confirm-retrieve-title" className="text-base font-extrabold text-slate-900 hc-ink">
                    Confirm Retrieval
                  </h2>
                  <p className="text-xs text-slate-500">This will dispatch the lift immediately.</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setConfirmBay(null)}
                aria-label="Cancel dialog"
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-4 font-mono text-xs hc-subtle">
              <div className="flex justify-between">
                <span className="text-slate-500">Vehicle</span>
                <span className="font-bold text-slate-900 hc-ink">{confirmBay.vehicle.plate}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">From Bay</span>
                <span className="font-bold text-blue-700">{confirmBay.id} → Ground G</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Duration</span>
                <span className="font-bold text-slate-900 hc-ink">{formatDuration(confirmInvoice.minutes)}</span>
              </div>
              <div className="flex justify-between border-t border-slate-200 pt-2 text-sm">
                <span className="font-sans font-bold text-slate-900 hc-ink">Estimated Due</span>
                <span className="font-extrabold text-emerald-700">{formatCurrency(confirmInvoice.total)}</span>
              </div>
            </div>

            <div className="mt-5 flex gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmBay(null)}
                className="flex-1 rounded-xl border border-slate-300 bg-white py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  const id = confirmBay.id;
                  setConfirmBay(null);
                  dispatchRetrieve(id);
                }}
                className="flex-1 rounded-xl bg-blue-700 py-2.5 text-xs font-extrabold text-white hover:bg-blue-800"
              >
                Yes, Retrieve Car
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
