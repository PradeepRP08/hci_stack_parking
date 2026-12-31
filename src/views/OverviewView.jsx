import React, { useState } from 'react';
import {
  ArrowRight,
  ArrowUpDown,
  CreditCard,
  Grid,
  IndianRupee,
  LogOut,
  PlusCircle,
  Search,
  ShieldAlert,
  Ticket,
  Zap,
  AlertTriangle,
  CarFront,
  Wrench,
} from 'lucide-react';
import { useTower } from '../state/TowerStore';
import { formatCurrency } from '../core/towerRules';
import { StatusBadge } from '../ui/StatusBadge';

export default function OverviewView() {
  const {
    session,
    metrics,
    setView,
    activeTicket,
    pendingCheckout,
    revenueToday,
    activityLog,
    emergencyLock,
    lift,
    bays,
    jogLift,
    searchOccupied,
    searchReserved,
    dispatchRetrieve,
    checkInReservation,
  } = useTower();

  const [quickQuery, setQuickQuery] = useState('');
  const isOperator = session.role === 'operator';
  const recentLogs = activityLog.slice(0, 5);
  const suvTotal = bays.filter((b) => b.supportsSuv).length;
  const evTotal = bays.filter((b) => b.hasEvCharger).length;
  const quickOccupied = quickQuery.trim() ? searchOccupied(quickQuery) : [];
  const quickReserved = quickQuery.trim() ? searchReserved(quickQuery) : [];

  return (
    <div className="space-y-6">
      {/* Contextual alert strip */}
      {emergencyLock && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-red-300 bg-red-50 px-5 py-4">
          <div className="flex items-center gap-3">
            <AlertTriangle className="h-5 w-5 text-red-600" />
            <div>
              <div className="text-sm font-extrabold text-red-900">Emergency Stop Interlock Active</div>
              <p className="text-xs text-red-700">
                All automated and manual carrier drives are suspended until a Tower Operator clears the lock.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setView('safety')}
            className="rounded-xl bg-red-600 px-4 py-2 text-xs font-bold text-white hover:bg-red-700"
          >
            Open Safety Console
          </button>
        </div>
      )}

      {/* Pending Exit Checkout Banner for Driver */}
      {!isOperator && pendingCheckout && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-300 bg-amber-50 px-5 py-4">
          <div className="flex items-center gap-3">
            <CreditCard className="h-5 w-5 text-amber-700" />
            <div>
              <div className="text-sm font-extrabold text-amber-950">
                Vehicle {pendingCheckout.vehicle.plate} is waiting at Ground Bay G
              </div>
              <p className="text-xs text-amber-800">
                Total due {formatCurrency(pendingCheckout.invoice.total)} (incl. 18% GST). Pay to lift exit barrier.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setView('checkout')}
            className="inline-flex items-center gap-1.5 rounded-xl bg-amber-600 px-4 py-2 text-xs font-bold text-white hover:bg-amber-700"
          >
            Pay Now <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* KPI Metrics Row */}
      <div className={`grid grid-cols-2 gap-4 ${isOperator ? 'lg:grid-cols-4' : 'lg:grid-cols-4'}`}>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 hc-card">
          <div className="text-xs font-semibold text-slate-500 hc-text-muted">Available Bays</div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="font-mono text-3xl font-extrabold text-emerald-700">{metrics.open}</span>
            <span className="font-mono text-xs text-slate-400">/ {metrics.total}</span>
          </div>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-emerald-500"
              style={{ width: `${(metrics.open / metrics.total) * 100}%` }}
            />
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 hc-card">
          <div className="text-xs font-semibold text-slate-500 hc-text-muted">SUV-Ready Open</div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="font-mono text-3xl font-extrabold text-slate-900 hc-ink">{metrics.openSuv}</span>
            <span className="font-mono text-xs text-slate-400">of {suvTotal} (L1–L3)</span>
          </div>
          <p className="mt-2 text-[11px] text-slate-500">2.05m ceiling · 2500kg</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 hc-card">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 hc-text-muted">
            <span>EV Chargers Open</span>
            <Zap className="h-3.5 w-3.5 text-indigo-600" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="font-mono text-3xl font-extrabold text-indigo-700">{metrics.openEv}</span>
            <span className="font-mono text-xs text-slate-400">of {evTotal} (Bay C)</span>
          </div>
          <p className="mt-2 text-[11px] text-slate-500">Auto-assigned for EVs</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 hc-card">
          {isOperator ? (
            <>
              <div className="flex items-center justify-between text-xs font-semibold text-slate-500 hc-text-muted">
                <span>Revenue Today</span>
                <IndianRupee className="h-3.5 w-3.5 text-blue-700" />
              </div>
              <div className="mt-2 font-mono text-3xl font-extrabold text-slate-900 hc-ink">
                {formatCurrency(revenueToday)}
              </div>
              <p className="mt-2 text-[11px] text-slate-500">{metrics.occupancyRate}% occupancy right now</p>
            </>
          ) : (
            <>
              <div className="text-xs font-semibold text-slate-500 hc-text-muted">Carrier Position</div>
              <div className="mt-2 font-mono text-3xl font-extrabold text-blue-700">
                {lift.currentLevel === 0 ? 'BAY G' : `LVL ${lift.currentLevel}`}
              </div>
              <p className="mt-2 truncate text-[11px] text-slate-500">
                {lift.running ? 'Moving now' : 'Standing by'}
              </p>
            </>
          )}
        </div>
      </div>

      {/* Quick Vehicle Locator */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 hc-card">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-extrabold text-slate-900 hc-ink flex items-center gap-2">
              <Search className="h-4 w-4 text-blue-700" />
              Quick Vehicle Locator
            </h2>
            <p className="text-xs text-slate-500 hc-text-muted">
              Instant lookup across parked vehicles and active reservations
            </p>
          </div>
          <button
            type="button"
            onClick={() => setView('retrieve')}
            className="text-xs font-bold text-blue-700 hover:underline shrink-0"
          >
            All Active ({metrics.occupied}) →
          </button>
        </div>

        <input
          type="text"
          value={quickQuery}
          onChange={(e) => setQuickQuery(e.target.value)}
          placeholder="Search plate, bay ID, owner, or ticket (e.g., TN-38-KJ-4821, L2-A, SB-4112)..."
          className="mt-3 w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 font-mono text-xs font-semibold text-slate-900 placeholder:font-sans placeholder:font-normal focus:border-blue-600 focus:bg-white focus:outline-none"
        />

        {quickQuery.trim() && (
          <div className="mt-3 space-y-2">
            {quickOccupied.length === 0 && quickReserved.length === 0 ? (
              <p className="text-xs text-slate-500">No parked vehicle or reservation matches “{quickQuery}”.</p>
            ) : (
              <>
                {quickOccupied.map((bay) => (
                  <div
                    key={bay.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 hc-subtle"
                  >
                    <div className="min-w-0">
                      <span className="font-mono text-xs font-extrabold text-slate-900 hc-ink">
                        {bay.vehicle.plate}
                      </span>
                      <span className="ml-2 rounded bg-slate-900 px-1.5 py-0.5 font-mono text-[10px] font-bold text-white">
                        {bay.id}
                      </span>
                      <span className="ml-2 hidden text-xs text-slate-500 sm:inline">{bay.vehicle.owner}</span>
                    </div>
                    <button
                      type="button"
                      disabled={emergencyLock || lift.running}
                      onClick={() => dispatchRetrieve(bay.id)}
                      className="rounded-lg bg-blue-700 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-blue-800 disabled:opacity-40"
                    >
                      {isOperator ? 'Dispatch' : 'Retrieve'}
                    </button>
                  </div>
                ))}
                {quickReserved.map((bay) => (
                  <div
                    key={bay.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5"
                  >
                    <div className="min-w-0">
                      <span className="font-mono text-xs font-extrabold text-amber-950">
                        {bay.reservation.plate}
                      </span>
                      <span className="ml-2 rounded bg-amber-200 px-1.5 py-0.5 font-mono text-[10px] font-bold text-amber-950">
                        {bay.id} · Booked
                      </span>
                    </div>
                    <button
                      type="button"
                      disabled={emergencyLock || lift.running}
                      onClick={() => checkInReservation(bay.id)}
                      className="rounded-lg bg-amber-600 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-amber-700 disabled:opacity-40"
                    >
                      Check-In
                    </button>
                  </div>
                ))}
              </>
            )}
          </div>
        )}
      </section>

      {/* Role-Specific Action Deck */}
      {isOperator ? (
        <div className="grid gap-5 lg:grid-cols-12">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-7 hc-card">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-extrabold text-slate-900 hc-ink">Tower Status Breakdown</h2>
                <p className="text-xs text-slate-500 hc-text-muted">Real-time bay state counts across Levels 1–6</p>
              </div>
              <button
                type="button"
                onClick={() => setView('bays')}
                className="inline-flex items-center gap-1 text-xs font-bold text-blue-700 hover:underline"
              >
                Manage Bays <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                { label: 'Open', value: metrics.open, status: 'available' },
                { label: 'Occupied', value: metrics.occupied, status: 'occupied' },
                { label: 'Reserved', value: metrics.reserved, status: 'reserved' },
                { label: 'Service Lock', value: metrics.maintenance, status: 'maintenance' },
              ].map((cell) => (
                <div
                  key={cell.label}
                  className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 hc-subtle"
                >
                  <StatusBadge status={cell.status} compact />
                  <div className="mt-2 font-mono text-2xl font-extrabold text-slate-900 hc-ink">
                    {cell.value}
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-5 flex flex-wrap gap-2.5 border-t border-slate-100 pt-4">
              <button
                type="button"
                onClick={() => setView('shaft')}
                className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-bold text-white hover:bg-slate-800"
              >
                <ArrowUpDown className="h-4 w-4" /> Open Lift Console
              </button>
              <button
                type="button"
                onClick={() => setView('bays')}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-bold text-slate-800 hover:bg-slate-50"
              >
                <Wrench className="h-4 w-4" /> Relocate / Maintenance
              </button>
              <button
                type="button"
                onClick={() => setView('safety')}
                className="inline-flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-bold text-red-700 hover:bg-red-100"
              >
                <ShieldAlert className="h-4 w-4" /> Diagnostics
              </button>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-5 hc-card">
            <h2 className="text-base font-extrabold text-slate-900 hc-ink">Quick Carrier Commands</h2>
            <p className="text-xs text-slate-500 hc-text-muted">Direct manual hoist position controls</p>
            <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4 font-mono text-xs hc-subtle">
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Current Level</span>
                <span className="font-bold text-blue-700">
                  {lift.currentLevel === 0 ? 'Ground Bay G' : `Level ${lift.currentLevel}`}
                </span>
              </div>
              <p className="mt-1.5 text-[11px] text-slate-600 hc-text-muted">{lift.statusText}</p>
            </div>
            <div className="mt-4 grid grid-cols-3 gap-2">
              <button
                type="button"
                disabled={emergencyLock}
                onClick={() => jogLift('up')}
                className="rounded-xl border border-slate-200 bg-white py-2.5 text-xs font-bold text-slate-800 hover:border-blue-400 hover:text-blue-700 disabled:opacity-40"
              >
                Send L6
              </button>
              <button
                type="button"
                disabled={emergencyLock}
                onClick={() => jogLift('home')}
                className="rounded-xl bg-blue-700 py-2.5 text-xs font-bold text-white hover:bg-blue-800 disabled:opacity-40"
              >
                Home G
              </button>
              <button
                type="button"
                disabled={emergencyLock}
                onClick={() => jogLift('down')}
                className="rounded-xl border border-slate-200 bg-white py-2.5 text-xs font-bold text-slate-800 hover:border-blue-400 hover:text-blue-700 disabled:opacity-40"
              >
                Send G
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-3">
          <button
            type="button"
            onClick={() => setView('checkin')}
            className="group rounded-2xl border-2 border-blue-700 bg-blue-700 p-6 text-left text-white shadow-sm transition hover:bg-blue-800"
          >
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/15">
              <PlusCircle className="h-6 w-6" />
            </div>
            <h2 className="mt-4 text-lg font-extrabold">Check-In Vehicle</h2>
            <p className="mt-1 text-xs text-blue-100">
              Auto-check dimensions, assign the lowest compatible bay, and watch the lift stack it.
            </p>
            <div className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold">
              Start Check-In <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
            </div>
          </button>

          <button
            type="button"
            onClick={() => setView('bays')}
            className="group rounded-2xl border border-slate-200 bg-white p-6 text-left transition hover:border-blue-400 hc-card"
          >
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
              <Grid className="h-6 w-6" />
            </div>
            <h2 className="mt-4 text-lg font-extrabold text-slate-900 hc-ink">Browse & Reserve</h2>
            <p className="mt-1 text-xs text-slate-500 hc-text-muted">
              Inspect all 18 bays, check SUV/EV limits, and reserve a slot for upcoming arrival.
            </p>
            <div className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-blue-700">
              Open Bay Matrix <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
            </div>
          </button>

          <button
            type="button"
            onClick={() => setView('retrieve')}
            className="group rounded-2xl border border-slate-200 bg-white p-6 text-left transition hover:border-slate-900 hc-card"
          >
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
              <LogOut className="h-6 w-6" />
            </div>
            <h2 className="mt-4 text-lg font-extrabold text-slate-900 hc-ink">Retrieve & Exit</h2>
            <p className="mt-1 text-xs text-slate-500 hc-text-muted">
              Find your car by plate or ticket, preview charges first, and bring it to Ground Bay G.
            </p>
            <div className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700">
              Find Vehicle <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
            </div>
          </button>
        </div>
      )}

      {/* Active Ticket + Recent Activity Feed */}
      <div className="grid gap-5 lg:grid-cols-12">
        {!isOperator && activeTicket && (
          <div className="rounded-2xl border border-blue-200 bg-blue-50/70 p-6 lg:col-span-4 hc-card">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-blue-700">
              <Ticket className="h-4 w-4" /> Latest Parking Ticket
            </div>
            <div className="mt-3 font-mono text-2xl font-extrabold text-slate-900 hc-ink">
              {activeTicket.ticketId}
            </div>
            <div className="mt-3 space-y-1.5 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">Plate</span>
                <span className="font-mono font-bold text-slate-900 hc-ink">{activeTicket.plate}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Assigned Bay</span>
                <span className="font-mono font-bold text-blue-700">{activeTicket.bayId}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Issued At</span>
                <span className="font-mono font-semibold text-slate-700 hc-text-muted">{activeTicket.issuedAt}</span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setView('retrieve')}
              className="mt-4 flex w-full items-center justify-center gap-1.5 rounded-xl bg-blue-700 py-2 text-xs font-bold text-white hover:bg-blue-800"
            >
              <CarFront className="h-3.5 w-3.5" /> Go to Retrieval
            </button>
          </div>
        )}

        <div
          className={`rounded-2xl border border-slate-200 bg-white p-6 hc-card ${
            !isOperator && activeTicket ? 'lg:col-span-8' : 'lg:col-span-12'
          }`}
        >
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-extrabold text-slate-900 hc-ink">Recent Tower Movements</h2>
              <p className="text-xs text-slate-500 hc-text-muted">Latest arrivals, bookings, relocations, and exits</p>
            </div>
            <button
              type="button"
              onClick={() => setView('activity')}
              className="inline-flex items-center gap-1 text-xs font-bold text-blue-700 hover:underline"
            >
              Full Log <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="mt-4 divide-y divide-slate-100">
            {recentLogs.map((row) => (
              <div key={row.id} className="flex items-center justify-between gap-3 py-2.5 text-xs">
                <div className="flex min-w-0 items-center gap-3">
                  <span
                    className={`rounded-md px-2 py-0.5 font-bold ${
                      row.event === 'Parked'
                        ? 'bg-emerald-50 text-emerald-800'
                        : row.event === 'Exited'
                          ? 'bg-blue-50 text-blue-800'
                          : row.event === 'Reserved'
                            ? 'bg-amber-50 text-amber-800'
                            : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {row.event}
                  </span>
                  <span className="font-mono font-bold text-slate-900 hc-ink">{row.plate}</span>
                  <span className="hidden truncate font-mono text-slate-500 sm:inline">{row.bayId}</span>
                </div>
                <div className="flex shrink-0 items-center gap-3 font-mono text-[11px]">
                  {row.amount != null && (
                    <span className="font-bold text-emerald-700">{formatCurrency(row.amount)}</span>
                  )}
                  <span className="text-slate-400">{row.timestamp}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
