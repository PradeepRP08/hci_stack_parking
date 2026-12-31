import React, { useState } from 'react';
import { AlertTriangle, Clock, FastForward, LogIn, LogOut, RotateCcw, Search, X } from 'lucide-react';
import { useTower } from '../state/TowerStore';
import {
  VEHICLE_CATALOG,
  computeParkingInvoice,
  formatClockTime,
  formatCountdown,
  formatCurrency,
  formatOffsetBadge,
  formatTimer,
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
    nowMs,
    simOffsetMs,
    advanceTime,
    resetSimTime,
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

  const confirmInvoice = confirmBay?.vehicle ? computeParkingInvoice(confirmBay.vehicle, nowMs) : null;
  const confirmSpec = confirmBay?.vehicle
    ? VEHICLE_CATALOG[confirmBay.vehicle.type] || VEHICLE_CATALOG.sedan
    : null;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="font-mono text-xs uppercase tracking-[0.18em] ink-muted">
            Exit &amp; Live Billing Queue
          </span>
          <h1 className="mt-1 text-3xl sm:text-4xl font-semibold tracking-tight ink-1">
            Retrieve Vehicle
          </h1>
        </div>
        <span className="btn-ghost rounded-full px-3.5 py-1.5 font-mono text-xs ink-2 tabular">
          {allOccupied.length} PARKED · {allReserved.length} BOOKED
        </span>
      </div>

      {/* Live Clock & Time Jump Simulator */}
      <section className="glass-panel flex flex-wrap items-center justify-between gap-3 rounded-2xl px-5 py-3.5">
        <div className="flex flex-wrap items-center gap-3 font-mono text-sm tabular">
          <span className="inline-flex items-center gap-2 font-semibold ink-1">
            <Clock className="h-4 w-4 txt-occ" />
            <span>{formatClockTime(nowMs)}</span>
          </span>
          <span
            className={`rounded-full border px-2.5 py-0.5 text-[11px] uppercase font-medium ${
              simOffsetMs > 0 ? 'state-reserved' : 'state-open'
            }`}
          >
            {simOffsetMs > 0 ? `Simulated ${formatOffsetBadge(simOffsetMs)}` : 'Live Real-Time'}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 inline-flex items-center gap-1 font-mono text-[11px] uppercase ink-dim">
            <FastForward className="h-3.5 w-3.5" /> Test Duration
          </span>
          {[
            { label: '+15m', ms: 15 * 60 * 1000 },
            { label: '+1h', ms: 60 * 60 * 1000 },
            { label: '+3h', ms: 3 * 60 * 60 * 1000 },
          ].map((btn) => (
            <button
              key={btn.label}
              type="button"
              onClick={() => advanceTime(btn.ms)}
              className="btn-ghost rounded-lg px-2.5 py-1.5 font-mono text-xs font-semibold"
            >
              {btn.label}
            </button>
          ))}
          {simOffsetMs > 0 && (
            <button
              type="button"
              onClick={resetSimTime}
              className="state-danger inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 font-mono text-xs font-semibold"
            >
              <RotateCcw className="h-3 w-3" /> Reset
            </button>
          )}
        </div>
      </section>

      {pendingCheckout && (
        <div className="state-occupied flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-5 py-4 text-sm">
          <span>
            <strong className="font-mono">{pendingCheckout.vehicle.plate}</strong> is docked at Ground Bay G awaiting payment.
          </span>
          <button
            type="button"
            onClick={() => setView('checkout')}
            className="cta-solid rounded-xl px-4 py-2 text-xs font-semibold"
          >
            Checkout
          </button>
        </div>
      )}

      <section className="glass-panel rounded-3xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap gap-2">
          {allOccupied.map((b) => (
            <button
              key={b.id}
              type="button"
              onClick={() => setQuery(b.vehicle.plate)}
              className={`rounded-xl border px-3 py-1.5 font-mono text-xs font-medium transition ${
                qUpper === b.vehicle.plate
                  ? 'border-[#4c7eff] bg-[#4c7eff] text-white'
                  : 'btn-ghost'
              }`}
            >
              {b.id} · {b.vehicle.plate}
            </button>
          ))}
          {allReserved.map((b) => (
            <button
              key={b.id}
              type="button"
              onClick={() => setQuery(b.reservation.plate)}
              className={`rounded-xl border px-3 py-1.5 font-mono text-xs font-medium transition ${
                qUpper === b.reservation.plate
                  ? 'border-amber-400 bg-amber-400 text-slate-950'
                  : 'state-reserved'
              }`}
            >
              {b.id} · {b.reservation.plate} (HOLD)
            </button>
          ))}
        </div>

        <div className="relative">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 ink-dim" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search plate, bay ID, owner, or ticket number..."
            className="glass-inset w-full rounded-2xl py-3.5 pl-11 pr-16 font-mono text-sm placeholder:font-sans focus:border-[#4c7eff] focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="absolute right-4 top-1/2 -translate-y-1/2 font-mono text-xs uppercase ink-muted hover:opacity-80"
            >
              Clear
            </button>
          )}
        </div>

        {qUpper &&
          (primaryOccupied ? (
            <div className="state-occupied flex items-center justify-between rounded-xl border px-4 py-3 text-sm">
              <span className="font-mono font-semibold ink-1">
                {primaryOccupied.id} · {primaryOccupied.vehicle.plate}
              </span>
              <span className="font-mono text-xs uppercase font-medium">Occupied</span>
            </div>
          ) : primaryReserved ? (
            <div className="state-reserved flex items-center justify-between rounded-xl border px-4 py-3 text-sm">
              <span className="font-mono font-semibold">
                {primaryReserved.id} · {primaryReserved.reservation.plate}
              </span>
              <span className="font-mono text-xs uppercase font-medium">Reserved</span>
            </div>
          ) : (
            <div className="state-danger flex items-center gap-2 rounded-xl border px-4 py-3 text-sm">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span>
                No match for “{query}”. Try <strong className="font-mono">{suggestionText || 'L1-B'}</strong>.
              </span>
            </div>
          ))}

        <button
          type="button"
          disabled={emergencyLock || lift.running || (!primaryOccupied && !primaryReserved)}
          onClick={() => {
            if (primaryOccupied) setConfirmBay(primaryOccupied);
            else if (primaryReserved) checkInReservation(primaryReserved.id);
          }}
          className="cta-solid w-full rounded-xl py-3.5 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-35"
        >
          {primaryOccupied
            ? `Retrieve Vehicle (${primaryOccupied.id})`
            : primaryReserved
              ? `Check-In Booking (${primaryReserved.id})`
              : 'Select or Search a Vehicle Above'}
        </button>
      </section>

      {reservedMatches.length > 0 && (
        <div className="space-y-2.5">
          {reservedMatches.map((bay) => (
            <div
              key={bay.id}
              className="state-reserved flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-4"
            >
              <div>
                <div className="font-mono text-base font-semibold">
                  {bay.reservation.plate} <span className="ml-2 text-xs opacity-80">{bay.id}</span>
                </div>
                <div className="text-sm opacity-85">
                  {bay.reservation.owner} · {bay.reservation.window}
                </div>
              </div>
              <button
                type="button"
                disabled={emergencyLock || lift.running}
                onClick={() => checkInReservation(bay.id)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-4 py-2 text-sm font-semibold text-slate-950 disabled:opacity-35"
              >
                <LogIn className="h-4 w-4" /> Check-In
              </button>
            </div>
          ))}
        </div>
      )}

      <div className="grid gap-3">
        {results.length === 0 && reservedMatches.length === 0 ? (
          <div className="glass-panel rounded-3xl p-12 text-center text-sm ink-muted">
            No matching vehicles found.
          </div>
        ) : (
          results.map((bay) => {
            const car = bay.vehicle;
            const spec = VEHICLE_CATALOG[car.type] || VEHICLE_CATALOG.sedan;
            const invoice = computeParkingInvoice(car, nowMs);
            return (
              <div
                key={bay.id}
                className="glass-panel glass-hover grid gap-4 rounded-2xl p-5 md:grid-cols-[120px_1fr_auto] md:items-center"
              >
                <div className="flex items-center gap-3 md:flex-col md:items-start md:gap-1.5">
                  <span className="state-occupied rounded-lg border px-2.5 py-0.5 font-mono text-xs font-semibold">
                    {bay.id}
                  </span>
                  <CarSilhouette type={car.type} className="h-8 w-20 shrink-0" />
                </div>

                <div className="grid gap-3 sm:grid-cols-3 sm:items-center tabular">
                  <div>
                    <div className="font-mono text-lg font-semibold tracking-wider ink-1">
                      {car.plate}
                    </div>
                    <div className="text-xs ink-muted">
                      {car.owner} · {spec.name}
                    </div>
                    <div className="mt-0.5 font-mono text-[11px] ink-dim">
                      In: {formatClockTime(car.parkedAt)}
                    </div>
                  </div>
                  <div className="font-mono">
                    <div className="flex items-center gap-1 text-[11px] uppercase ink-dim">
                      <Clock className="h-3 w-3 txt-occ" /> Live Time Parked
                    </div>
                    <div className="mt-0.5 text-base font-semibold ink-1">
                      {formatTimer(invoice.elapsedMs)}
                    </div>
                    <div className="text-[11px] ink-dim">
                      {invoice.billableHours}h slab · next +{formatCurrency(spec.hourlyRate)} in {formatCountdown(invoice.nextSlabSec)}
                    </div>
                  </div>
                  <div className="font-mono">
                    <div className="text-[11px] uppercase ink-dim">Live Bill (incl. GST)</div>
                    <div className="mt-0.5 text-2xl font-semibold txt-open">
                      {formatCurrency(invoice.total)}
                    </div>
                    <div className="text-[11px] ink-dim">
                      Base {formatCurrency(invoice.baseFee)} + Time {formatCurrency(invoice.extraTimeFee)}
                      {invoice.evFee > 0 ? ` + EV ${formatCurrency(invoice.evFee)}` : ''}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={emergencyLock || lift.running}
                  onClick={() => setConfirmBay(bay)}
                  className="btn-ghost inline-flex items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold disabled:opacity-35 shrink-0"
                >
                  <LogOut className="h-4 w-4" /> Dispatch Exit
                </button>
              </div>
            );
          })
        )}
      </div>

      {confirmBay && confirmBay.vehicle && confirmInvoice && (
        <div
          className="modal-backdrop fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="glass-panel w-full max-w-md rounded-3xl p-6 space-y-5">
            <div className="flex items-start justify-between">
              <div>
                <span className="font-mono text-xs uppercase tracking-wider txt-occ">
                  Confirm Dispatch
                </span>
                <h2 className="mt-1 text-xl font-semibold ink-1">
                  Retrieve {confirmBay.vehicle.plate}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setConfirmBay(null)}
                className="btn-ghost rounded-lg p-1.5"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="glass-inset space-y-2.5 rounded-2xl p-4 font-mono text-sm tabular">
              <div className="flex justify-between">
                <span className="ink-muted">Route</span>
                <span className="ink-1 font-medium">{confirmBay.id} → Dock G</span>
              </div>
              <div className="flex justify-between">
                <span className="ink-muted">Parked Time</span>
                <span className="ink-1 font-semibold">{formatTimer(confirmInvoice.elapsedMs)}</span>
              </div>
              <div className="flex justify-between">
                <span className="ink-muted">Billable Slab</span>
                <span className="ink-1 font-medium">{confirmInvoice.billableHours} hr ({confirmSpec?.name})</span>
              </div>
              <div className="flex justify-between text-xs ink-dim">
                <span>Base + Extra{confirmInvoice.evFee > 0 ? ' + EV' : ''} + 18% GST</span>
                <span>
                  {formatCurrency(confirmInvoice.baseFee)} + {formatCurrency(confirmInvoice.extraTimeFee)}
                  {confirmInvoice.evFee > 0 ? ` + ${formatCurrency(confirmInvoice.evFee)}` : ''} + {formatCurrency(confirmInvoice.gst)}
                </span>
              </div>
              <div className="hairline-t flex justify-between pt-3 text-base font-semibold">
                <span className="ink-1">Total Payable</span>
                <span className="txt-open">{formatCurrency(confirmInvoice.total)}</span>
              </div>
            </div>

            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmBay(null)}
                className="btn-ghost flex-1 rounded-xl py-2.5 text-sm font-semibold"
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
                className="cta-solid flex-1 rounded-xl py-2.5 text-sm font-semibold"
              >
                Confirm Dispatch
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
