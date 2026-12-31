import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpDown,
  ArrowUpRight,
  Clock,
  Grid,
  IndianRupee,
  LogOut,
  PlusCircle,
  Search,
  ShieldAlert,
  Ticket,
  Zap,
} from 'lucide-react';
import { useTower } from '../state/TowerStore';
import { computeParkingInvoice, formatCurrency, formatTimer } from '../core/towerRules';

function CapacityRing({ open, total, occupancyPct }) {
  const radius = 58;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - occupancyPct / 100);

  return (
    <div className="relative flex h-40 w-40 shrink-0 items-center justify-center">
      <svg viewBox="0 0 144 144" className="h-full w-full -rotate-90">
        <defs>
          <linearGradient id="capGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#4c7eff" />
            <stop offset="100%" stopColor="#0ea5e9" />
          </linearGradient>
        </defs>
        <circle cx="72" cy="72" r={radius} fill="none" stroke="var(--ring-track)" strokeWidth="10" />
        <circle
          cx="72"
          cy="72"
          r={radius}
          fill="none"
          stroke="url(#capGrad)"
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          style={{ transition: 'stroke-dashoffset 600ms cubic-bezier(0.22, 1, 0.36, 1)' }}
        />
      </svg>
      <div className="absolute text-center tabular">
        <div className="text-4xl font-semibold tracking-tight ink-1 leading-none">{open}</div>
        <div className="mt-1 font-mono text-xs ink-muted">of {total} open</div>
      </div>
    </div>
  );
}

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
    nowMs,
    jogLift,
    searchOccupied,
    searchReserved,
    dispatchRetrieve,
    checkInReservation,
  } = useTower();

  const [quickQuery, setQuickQuery] = useState('');
  const isOperator = session.role === 'operator';
  const recentLogs = activityLog.slice(0, 6);
  const suvTotal = bays.filter((b) => b.supportsSuv).length;
  const evTotal = bays.filter((b) => b.hasEvCharger).length;
  const quickOccupied = quickQuery.trim() ? searchOccupied(quickQuery) : [];
  const quickReserved = quickQuery.trim() ? searchReserved(quickQuery) : [];

  const cards = isOperator
    ? [
        { id: 'shaft', title: 'Lift Shaft Control', sub: 'Jog, step, halt & relocate cars', icon: ArrowUpDown, accent: 'txt-occ' },
        { id: 'bays', title: 'Bay Matrix & Locks', sub: `${metrics.maintenance} locked · 18 bays`, icon: Grid, accent: 'txt-ev' },
        { id: 'retrieve', title: 'Dispatch Exit', sub: `${metrics.occupied} active vehicles`, icon: LogOut, accent: 'txt-open' },
        { id: 'safety', title: 'Safety Diagnostics', sub: emergencyLock ? 'E-Stop active' : '185 BAR nominal', icon: ShieldAlert, accent: 'txt-danger' },
      ]
    : [
        { id: 'checkin', title: 'Check-In Vehicle', sub: 'Auto-size & optimal bay pick', icon: PlusCircle, accent: 'txt-occ' },
        { id: 'bays', title: 'Browse & Reserve', sub: `${metrics.openSuv} SUV · ${metrics.openEv} EV open`, icon: Grid, accent: 'txt-ev' },
        { id: 'retrieve', title: 'Retrieve / Exit', sub: 'Fee preview & instant lift', icon: LogOut, accent: 'txt-open' },
        { id: 'shaft', title: 'Live Lift View', sub: lift.running ? 'Moving now' : 'Carrier at Dock G', icon: ArrowUpDown, accent: 'txt-res' },
      ];

  return (
    <div className="space-y-5">
      {/* Contextual Alert Banners */}
      {emergencyLock && (
        <div className="state-danger flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-5 py-4 backdrop-blur-xl">
          <div className="flex items-center gap-3">
            <AlertTriangle className="h-5 w-5 shrink-0" />
            <div>
              <div className="text-[15px] font-semibold ink-1">Emergency Stop Interlock Engaged</div>
              <p className="text-sm opacity-90">All hoist drives are locked until an Operator clears the circuit.</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setView('safety')}
            className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-500"
          >
            Open Safety
          </button>
        </div>
      )}

      {!isOperator && pendingCheckout && (
        <div className="state-occupied flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-5 py-4 backdrop-blur-xl">
          <div>
            <div className="text-[15px] font-semibold ink-1">
              <span className="font-mono">{pendingCheckout.vehicle.plate}</span> is ready at Ground Dock G
            </div>
            <p className="text-sm opacity-90">
              Pay {formatCurrency(pendingCheckout.invoice.total)} (incl. 18% GST) to open exit barrier.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setView('checkout')}
            className="cta-solid inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-sm font-semibold"
          >
            Settle Bill <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Bento Hero Row */}
      <div className="grid gap-4 lg:grid-cols-12 items-stretch">
        <section className="glass-panel rounded-3xl p-6 sm:p-8 lg:col-span-7 flex flex-col justify-between gap-6">
          <div className="flex flex-wrap items-center justify-between gap-6">
            <div>
              <span className="font-mono text-xs uppercase tracking-[0.18em] ink-muted">
                {isOperator ? 'Operations Desk · Tower A1' : 'Driver Terminal · Tower A1'}
              </span>
              <h1 className="mt-2 text-3xl sm:text-4xl font-semibold tracking-tight ink-1">
                {metrics.occupancyRate}% tower utilization
              </h1>
              <p className="mt-2 text-[15px] ink-muted">
                {metrics.occupied} parked, {metrics.reserved} reserved, {metrics.maintenance} locked for service.
              </p>

              <div className="mt-6 flex flex-wrap gap-2.5">
                {isOperator ? (
                  <>
                    <button
                      type="button"
                      disabled={emergencyLock}
                      onClick={() => jogLift('home')}
                      className="cta-solid rounded-xl px-5 py-2.5 text-sm font-semibold disabled:opacity-40"
                    >
                      Home Carrier G
                    </button>
                    <button
                      type="button"
                      onClick={() => setView('shaft')}
                      className="btn-ghost rounded-xl px-5 py-2.5 text-sm font-semibold"
                    >
                      Open Hoist Console
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => setView('checkin')}
                      className="cta-solid inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold"
                    >
                      Check-In Vehicle <ArrowRight className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setView('retrieve')}
                      className="btn-ghost rounded-xl px-5 py-2.5 text-sm font-semibold"
                    >
                      Retrieve Car
                    </button>
                  </>
                )}
              </div>
            </div>

            <CapacityRing open={metrics.open} total={metrics.total} occupancyPct={metrics.occupancyRate} />
          </div>
        </section>

        {/* Right KPI Mini-Grid */}
        <div className="grid grid-cols-2 gap-4 lg:col-span-5">
          <div className="glass-panel rounded-3xl p-5 flex flex-col justify-between tabular">
            <span className="font-mono text-xs uppercase tracking-wider ink-muted">SUV Bays (L1–L3)</span>
            <div className="mt-3">
              <div className="text-3xl font-semibold ink-1">{metrics.openSuv}</div>
              <div className="mt-1 text-xs ink-muted">of {suvTotal} · 2.05m ceiling</div>
            </div>
            <div className="mt-3 h-2 w-full rounded-full overflow-hidden" style={{ backgroundColor: 'var(--ring-track)' }}>
              <div className="h-full rounded-full bg-amber-400" style={{ width: `${(metrics.openSuv / suvTotal) * 100}%` }} />
            </div>
          </div>

          <div className="glass-panel rounded-3xl p-5 flex flex-col justify-between tabular">
            <span className="flex items-center justify-between font-mono text-xs uppercase tracking-wider ink-muted">
              <span>EV Bays</span>
              <Zap className="h-4 w-4 txt-ev" />
            </span>
            <div className="mt-3">
              <div className="text-3xl font-semibold txt-ev">{metrics.openEv}</div>
              <div className="mt-1 text-xs ink-muted">of {evTotal} · Bay C chargers</div>
            </div>
            <div className="mt-3 h-2 w-full rounded-full overflow-hidden" style={{ backgroundColor: 'var(--ring-track)' }}>
              <div className="h-full rounded-full bg-sky-500" style={{ width: `${(metrics.openEv / evTotal) * 100}%` }} />
            </div>
          </div>

          <div className="glass-panel rounded-3xl p-5 flex flex-col justify-between tabular">
            <span className="font-mono text-xs uppercase tracking-wider ink-muted">Carrier Level</span>
            <div className="mt-3 font-mono text-2xl font-semibold txt-occ">
              {lift.currentLevel === 0 ? 'DOCK G' : `LEVEL ${lift.currentLevel}`}
            </div>
            <div className="mt-1 text-xs ink-muted truncate">
              {lift.running ? 'In transit' : 'Standing by'}
            </div>
          </div>

          <div className="glass-panel rounded-3xl p-5 flex flex-col justify-between tabular">
            <span className="flex items-center justify-between font-mono text-xs uppercase tracking-wider ink-muted">
              <span>{isOperator ? 'Revenue' : 'Base Rate'}</span>
              <IndianRupee className="h-4 w-4 txt-open" />
            </span>
            <div className="mt-3 font-mono text-2xl font-semibold ink-1">
              {isOperator ? formatCurrency(revenueToday) : '₹40'}
            </div>
            <div className="mt-1 text-xs ink-muted">
              {isOperator ? 'Collected today' : 'First hour + GST'}
            </div>
          </div>
        </div>
      </div>

      {/* Quick Locator Bar */}
      <section className="glass-panel rounded-3xl p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2 text-sm font-medium ink-1">
            <Search className="h-4 w-4 txt-occ" />
            <span>Quick Vehicle &amp; Booking Locator</span>
          </div>
          <button
            type="button"
            onClick={() => setView('retrieve')}
            className="font-mono text-xs txt-occ hover:underline"
          >
            All active ({metrics.occupied}) →
          </button>
        </div>

        <input
          type="text"
          value={quickQuery}
          onChange={(e) => setQuickQuery(e.target.value)}
          placeholder="Search license plate, bay ID (L2-A), owner, or ticket number..."
          className="glass-inset w-full rounded-xl px-4 py-3.5 font-mono text-sm placeholder:font-sans focus:border-[#4c7eff] focus:outline-none"
        />

        {quickQuery.trim() && (
          <div className="mt-3 space-y-2">
            {quickOccupied.length === 0 && quickReserved.length === 0 ? (
              <p className="px-1 text-sm ink-muted">No match found for “{quickQuery}”.</p>
            ) : (
              <>
                {quickOccupied.map((bay) => (
                  <div
                    key={bay.id}
                    className="btn-ghost flex items-center justify-between gap-3 rounded-xl px-4 py-3 text-sm"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="state-occupied rounded-lg border px-2.5 py-0.5 font-mono text-xs font-semibold">
                        {bay.id}
                      </span>
                      <span className="font-mono font-semibold ink-1">{bay.vehicle.plate}</span>
                      <span className="hidden sm:inline ink-muted">{bay.vehicle.owner}</span>
                    </div>
                    <button
                      type="button"
                      disabled={emergencyLock || lift.running}
                      onClick={() => dispatchRetrieve(bay.id)}
                      className="cta-solid rounded-lg px-3.5 py-1.5 text-xs font-semibold disabled:opacity-40"
                    >
                      {isOperator ? 'Dispatch' : 'Retrieve'}
                    </button>
                  </div>
                ))}
                {quickReserved.map((bay) => (
                  <div
                    key={bay.id}
                    className="state-reserved flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm"
                  >
                    <div className="flex items-center gap-3">
                      <span className="rounded-lg bg-amber-400/25 px-2.5 py-0.5 font-mono text-xs font-semibold">
                        {bay.id}
                      </span>
                      <span className="font-mono font-semibold ink-1">{bay.reservation.plate}</span>
                      <span className="font-mono text-xs">RESERVED</span>
                    </div>
                    <button
                      type="button"
                      disabled={emergencyLock || lift.running}
                      onClick={() => checkInReservation(bay.id)}
                      className="rounded-lg bg-amber-400 px-3.5 py-1.5 text-xs font-semibold text-slate-950 disabled:opacity-40"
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

      {/* Workflows Bento + Activity Feed */}
      <div className="grid gap-4 lg:grid-cols-12 items-stretch">
        <div className="flex flex-col gap-4 lg:col-span-5">
          <div className="grid flex-1 grid-cols-2 gap-3">
            {cards.map((c) => {
              const Icon = c.icon;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setView(c.id)}
                  className="glass-panel glass-hover group flex h-full flex-col justify-between rounded-2xl p-5 text-left min-h-[136px]"
                >
                  <div className="flex items-center justify-between">
                    <div className="btn-ghost flex h-10 w-10 items-center justify-center rounded-xl">
                      <Icon className={`h-5 w-5 ${c.accent}`} />
                    </div>
                    <ArrowUpRight className="h-4 w-4 ink-dim transition" />
                  </div>
                  <div className="mt-4">
                    <div className="text-[15px] font-semibold ink-1">{c.title}</div>
                    <div className="mt-1 text-xs ink-muted">{c.sub}</div>
                  </div>
                </button>
              );
            })}
          </div>

          {!isOperator && activeTicket && (() => {
            const ticketBay = bays.find(
              (b) => b.status === 'occupied' && b.vehicle?.plate === activeTicket.plate
            );
            const liveInv = ticketBay?.vehicle ? computeParkingInvoice(ticketBay.vehicle, nowMs) : null;
            return (
              <div className="glass-panel pass-shimmer rounded-2xl p-5 space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-1.5 font-mono text-xs uppercase tracking-wider txt-open">
                      <Ticket className="h-3.5 w-3.5" /> Latest Ticket · {activeTicket.ticketId}
                    </div>
                    <div className="mt-1 font-mono text-lg font-semibold ink-1">{activeTicket.plate}</div>
                  </div>
                  <div className="state-occupied rounded-xl border px-3.5 py-2 font-mono text-sm font-semibold">
                    {activeTicket.bayId}
                  </div>
                </div>
                {liveInv && (
                  <div className="glass-inset flex items-center justify-between rounded-xl px-3.5 py-2 font-mono text-xs tabular">
                    <span className="inline-flex items-center gap-1.5 ink-muted">
                      <Clock className="h-3.5 w-3.5 txt-occ" />
                      {formatTimer(liveInv.elapsedMs)}
                    </span>
                    <span className="font-semibold txt-open">
                      {formatCurrency(liveInv.total)} ({liveInv.billableHours}h)
                    </span>
                  </div>
                )}
              </div>
            );
          })()}
        </div>

        <section className="glass-panel flex flex-col rounded-3xl p-6 lg:col-span-7">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-semibold ink-1">Live Activity Feed</h2>
              <p className="text-xs ink-muted">Recent arrivals, relocations, bookings &amp; exits</p>
            </div>
            <button
              type="button"
              onClick={() => setView('activity')}
              className="font-mono text-xs txt-occ hover:underline"
            >
              View all →
            </button>
          </div>

          <div className="hairline-divide flex flex-1 flex-col justify-between">
            {recentLogs.map((row) => (
              <div key={row.id} className="flex items-center justify-between gap-3 py-3 text-sm tabular">
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={`rounded-md border px-2 py-0.5 font-mono text-[11px] uppercase font-medium ${
                      row.event === 'Parked'
                        ? 'state-open'
                        : row.event === 'Exited'
                          ? 'state-ev'
                          : row.event === 'Reserved'
                            ? 'state-reserved'
                            : 'state-occupied'
                    }`}
                  >
                    {row.event}
                  </span>
                  <span className="font-mono font-medium ink-1 truncate">{row.plate}</span>
                  <span className="hidden sm:inline font-mono text-xs ink-muted">{row.bayId}</span>
                </div>
                <div className="flex items-center gap-3 shrink-0 font-mono text-xs">
                  {row.amount != null && (
                    <span className="txt-open font-semibold">{formatCurrency(row.amount)}</span>
                  )}
                  <span className="ink-dim">{row.timestamp}</span>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
