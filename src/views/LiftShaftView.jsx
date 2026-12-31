import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowDownToLine,
  ArrowUpToLine,
  ChevronDown,
  ChevronUp,
  Clock,
  Lock,
  LogIn,
  LogOut,
  MoveRight,
  OctagonAlert,
  Square,
  Wrench,
  XCircle,
  Zap,
} from 'lucide-react';
import { useTower } from '../state/TowerStore';
import {
  BAY_COLUMNS,
  TOWER_LEVELS,
  VEHICLE_CATALOG,
  computeParkingInvoice,
  evaluateBayCompatibility,
  formatCountdown,
  formatCurrency,
  formatTimer,
} from '../core/towerRules';
import { CarSilhouette } from '../ui/CarSilhouette';
import { StatusBadge } from '../ui/StatusBadge';

const ROW_HEIGHT = 76;

export default function LiftShaftView() {
  const {
    session,
    bays,
    draft,
    setDraft,
    setView,
    lift,
    emergencyLock,
    heldInTransit,
    engageEStop,
    jogLift,
    haltLift,
    dispatchRetrieve,
    relocateVehicle,
    checkInReservation,
    releaseReservation,
    toggleMaintenance,
    switchRole,
    notify,
    nowMs,
  } = useTower();

  const isOperator = session.role === 'operator';
  const bayMap = new Map(bays.map((b) => [b.id, b]));
  const [inspectedId, setInspectedId] = useState('L2-A');
  const [moveSourceId, setMoveSourceId] = useState(null);

  const inspectedBay = bayMap.get(inspectedId) || bays[0];
  const moveSourceBay = moveSourceId ? bayMap.get(moveSourceId) : null;

  const carrierTopPx = (6 - lift.currentLevel) * ROW_HEIGHT;
  const totalHeightPx = 7 * ROW_HEIGHT;

  const phases =
    lift.operation === 'retrieve'
      ? [
          { id: 'elevating', label: 'Ascend to Bay' },
          { id: 'extracting', label: 'Extract Vehicle' },
          { id: 'descending', label: 'Lower to Dock G' },
        ]
      : lift.operation === 'park'
        ? [
            { id: 'locking', label: 'Lock at Dock G' },
            { id: 'elevating', label: 'Hoist to Level' },
            { id: 'transferring', label: 'Slide into Bay' },
          ]
        : [
            { id: 'idle', label: 'Carrier Docked' },
            { id: 'elevating', label: 'Travel' },
            { id: 'done', label: 'Ready' },
          ];

  const handleBayClick = (bay) => {
    setInspectedId(bay.id);
    if (moveSourceBay && moveSourceBay.id !== bay.id) {
      const check = evaluateBayCompatibility(bay, moveSourceBay.vehicle?.type, moveSourceBay.vehicle);
      if (check.allowed) {
        if (relocateVehicle(moveSourceBay.id, bay.id)) {
          setMoveSourceId(null);
        }
      } else {
        notify(check.message, 'warning');
      }
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="font-mono text-xs uppercase tracking-[0.18em] ink-muted">
            Hoist Telemetry · Tower A1
          </span>
          <h1 className="mt-1 text-3xl sm:text-4xl font-semibold tracking-tight ink-1">
            Lift Shaft Cockpit
          </h1>
        </div>
        <div className="flex items-center gap-2.5">
          <span
            className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 font-mono text-xs uppercase tracking-wider font-medium ${
              emergencyLock ? 'state-danger' : lift.running ? 'state-occupied' : 'state-open'
            }`}
          >
            <span
              className={`h-2 w-2 rounded-full ${
                emergencyLock
                  ? 'bg-rose-500 animate-pulse'
                  : lift.running
                    ? 'bg-[#4c7eff] animate-ping'
                    : 'bg-emerald-500'
              }`}
            />
            {emergencyLock ? 'Locked' : lift.running ? lift.operation : 'Standby'}
          </span>
          {!emergencyLock && (
            <button
              type="button"
              onClick={() => {
                engageEStop();
                setView('safety');
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-3.5 py-2 font-mono text-xs font-semibold uppercase text-white shadow-[0_0_20px_-4px_rgba(244,63,94,0.6)] hover:bg-rose-500"
            >
              <OctagonAlert className="h-4 w-4" /> E-Stop
            </button>
          )}
        </div>
      </div>

      {moveSourceBay && (
        <div className="state-open flex flex-wrap items-center justify-between gap-2 rounded-2xl border px-4 py-3 text-sm">
          <span>
            Relocating <strong className="font-mono">{moveSourceBay.vehicle?.plate}</strong> from{' '}
            <strong className="font-mono">{moveSourceBay.id}</strong> — tap any glowing green bay.
          </span>
          <button
            type="button"
            onClick={() => setMoveSourceId(null)}
            className="btn-ghost rounded-lg px-3 py-1 font-mono text-xs uppercase"
          >
            Cancel
          </button>
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-12 items-stretch">
        <div className="lg:col-span-8">
          <div className="glass-panel flex h-full flex-col justify-center rounded-3xl p-4 sm:p-5 overflow-x-auto">
            <div className="shaft-matrix min-w-[560px] rounded-2xl border p-4 grid grid-cols-[68px_142px_1fr] gap-4" style={{ borderColor: 'var(--panel-border)' }}>
              <div style={{ height: totalHeightPx }} className="flex flex-col font-mono tabular">
                {TOWER_LEVELS.map((lvl) => (
                  <div
                    key={lvl}
                    style={{ height: ROW_HEIGHT }}
                    className={`flex flex-col justify-center pr-2 text-right transition ${
                      lift.currentLevel === lvl ? 'txt-occ font-semibold' : 'ink-dim'
                    }`}
                  >
                    <span className="text-sm font-semibold">L{lvl}</span>
                    <span className="text-[11px] opacity-80">+{(lvl * 3).toFixed(1)}m</span>
                  </div>
                ))}
                <div
                  style={{ height: ROW_HEIGHT }}
                  className={`flex flex-col justify-center pr-2 text-right ${
                    lift.currentLevel === 0 ? 'txt-occ font-semibold' : 'ink-dim'
                  }`}
                >
                  <span className="text-xs font-semibold">DOCK G</span>
                  <span className="text-[11px] opacity-80">0.0m</span>
                </div>
              </div>

              <div
                style={{ height: totalHeightPx }}
                className="shaft-well relative overflow-hidden rounded-2xl"
              >
                <div className="shaft-rail absolute inset-y-0 left-3 w-[2px]" />
                <div className="shaft-rail absolute inset-y-0 right-3 w-[2px]" />

                <div
                  style={{ height: Math.max(10, carrierTopPx + 10) }}
                  className={`absolute left-1/2 top-0 w-[2px] -translate-x-1/2 transition-all duration-500 ease-in-out ${
                    emergencyLock
                      ? 'bg-rose-500'
                      : lift.running
                        ? 'bg-[#4c7eff] animate-cable shadow-[0_0_8px_#4c7eff]'
                        : 'bg-slate-400/50'
                  }`}
                />

                {[1, 2, 3, 4, 5, 6].map((i) => (
                  <div key={i} style={{ top: i * ROW_HEIGHT }} className="shaft-dash absolute inset-x-0" />
                ))}

                <div
                  style={{ top: carrierTopPx + 8, height: ROW_HEIGHT - 16 }}
                  className={`absolute left-2 right-2 overflow-hidden flex flex-col items-center justify-center rounded-xl border transition-all duration-500 ease-in-out ${
                    emergencyLock
                      ? 'border-rose-500 bg-rose-500/25 txt-danger'
                      : lift.running
                        ? 'border-[#4c7eff] bg-[#4c7eff] text-white shadow-[0_0_28px_-4px_rgba(76,126,255,0.75)]'
                        : 'cab-idle'
                  }`}
                >
                  {lift.running && (
                    <div className="animate-scan pointer-events-none absolute inset-x-0 h-5 bg-gradient-to-b from-transparent via-sky-200/40 to-transparent" />
                  )}
                  {lift.carryingPlate ? (
                    <>
                      <CarSilhouette type={lift.carryingType || 'sedan'} className="h-5 w-14 relative z-10" />
                      <span className="relative z-10 mt-0.5 font-mono text-[11px] font-semibold">
                        {lift.carryingPlate}
                      </span>
                    </>
                  ) : (
                    <span className="relative z-10 font-mono text-xs font-semibold tracking-wider">
                      {emergencyLock ? 'HOLD' : `CAB · L${lift.currentLevel === 0 ? 'G' : lift.currentLevel}`}
                    </span>
                  )}
                </div>
              </div>

              <div style={{ height: totalHeightPx }} className="flex flex-col">
                {TOWER_LEVELS.map((lvl) => (
                  <div key={lvl} style={{ height: ROW_HEIGHT }} className="grid grid-cols-3 gap-2 py-1.5">
                    {BAY_COLUMNS.map((col) => {
                      const bay = bayMap.get(`L${lvl}-${col}`);
                      const isTarget = lift.targetBayId === bay.id || lift.originBayId === bay.id;
                      const isInspected = inspectedBay?.id === bay.id;
                      const canDrop =
                        moveSourceBay &&
                        moveSourceBay.id !== bay.id &&
                        evaluateBayCompatibility(bay, moveSourceBay.vehicle?.type, moveSourceBay.vehicle).allowed;

                      const cls = canDrop
                        ? 'state-open animate-pulse shadow-[0_0_20px_-6px_rgba(16,185,129,0.75)]'
                        : bay.status === 'occupied'
                          ? 'state-occupied'
                          : bay.status === 'reserved'
                            ? 'state-reserved'
                            : bay.status === 'maintenance'
                              ? 'state-locked hatch-dark'
                              : 'state-open';

                      return (
                        <button
                          key={bay.id}
                          type="button"
                          onClick={() => handleBayClick(bay)}
                          className={`flex flex-col justify-between rounded-xl border px-2.5 py-1.5 text-left transition ${cls} ${
                            isTarget ? 'bay-target-ring' : isInspected ? 'bay-selected' : ''
                          }`}
                        >
                          <div className="flex items-center justify-between font-mono text-[11px]">
                            <span className="font-semibold ink-1">{bay.id}</span>
                            {bay.hasEvCharger && <Zap className="h-3 w-3 txt-ev" />}
                          </div>
                          {bay.status === 'occupied' && bay.vehicle ? (
                            <div className="flex items-center gap-1.5">
                              <CarSilhouette type={bay.vehicle.type} className="h-4 w-9 shrink-0" />
                              <span className="truncate font-mono text-[11px] font-semibold">
                                {bay.vehicle.plate.slice(-4)}
                              </span>
                            </div>
                          ) : (
                            <span className="font-mono text-[11px] uppercase tracking-wider font-medium">
                              {canDrop
                                ? 'Drop'
                                : bay.status === 'reserved'
                                  ? 'Hold'
                                  : bay.status === 'maintenance'
                                    ? 'Lock'
                                    : 'Open'}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                ))}

                <div style={{ height: ROW_HEIGHT }} className="pt-2 pb-1">
                  <div className="grid h-full grid-cols-12 gap-2 font-mono text-xs">
                    <div className="state-ev col-span-3 flex items-center justify-center rounded-xl border border-dashed font-semibold">
                      IN →
                    </div>
                    <div className="state-occupied col-span-5 flex flex-col items-center justify-center rounded-xl border">
                      <span className="font-semibold">DOCK G</span>
                      <span className="text-[11px] opacity-85">
                        {emergencyLock ? 'INTERLOCK' : lift.currentLevel === 0 ? 'DOCKED' : 'CLEAR'}
                      </span>
                    </div>
                    <div className="state-open col-span-4 flex items-center justify-center rounded-xl border border-dashed font-semibold">
                      ← EXIT
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <aside className="flex flex-col gap-4 lg:col-span-4">
          <div className="glass-panel flex flex-1 flex-col justify-between rounded-3xl p-6 space-y-4">
            <div className="space-y-4">
              <span className="font-mono text-xs uppercase tracking-[0.16em] ink-muted">
                Live Telemetry
              </span>
              <div className="flex items-baseline justify-between tabular">
                <div className="font-mono text-5xl font-medium ink-1">
                  {lift.currentLevel === 0 ? 'G' : `L${lift.currentLevel}`}
                </div>
                <div className="text-right font-mono">
                  <div className="text-xs ink-dim">ETA</div>
                  <div className="text-2xl font-semibold txt-occ">{lift.etaSec}s</div>
                </div>
              </div>
              <div className="glass-inset rounded-xl p-3.5 font-mono text-xs ink-2">
                {lift.statusText}
              </div>
              {heldInTransit && (
                <div className="state-reserved rounded-xl border p-3 text-xs">
                  Recovery Hold: <strong className="font-mono">{heldInTransit.vehicle.plate}</strong> retained from{' '}
                  <strong className="font-mono">{heldInTransit.originBayId}</strong>.
                </div>
              )}
            </div>
            <div className="space-y-2">
              {phases.map((p, idx) => {
                const active = lift.running && lift.phase === p.id;
                return (
                  <div
                    key={p.id}
                    className={`flex items-center justify-between rounded-xl px-3.5 py-2.5 font-mono text-xs ${
                      active ? 'state-occupied border font-semibold' : 'btn-ghost opacity-70'
                    }`}
                  >
                    <span>
                      0{idx + 1} · {p.label}
                    </span>
                    {active && <span className="h-2 w-2 rounded-full bg-[#4c7eff] animate-ping" />}
                  </div>
                );
              })}
            </div>
          </div>

          {!isOperator && (
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setView('checkin')}
                className="cta-solid rounded-2xl py-3 text-sm font-semibold"
              >
                Park Car
              </button>
              <button
                type="button"
                onClick={() => {
                  if (inspectedBay?.status === 'occupied') {
                    dispatchRetrieve(inspectedBay.id);
                  } else {
                    setView('retrieve');
                  }
                }}
                className="btn-ghost rounded-2xl py-3 text-sm font-semibold"
              >
                Retrieve
              </button>
            </div>
          )}

          <div className="glass-panel rounded-3xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold ink-1">Drive Switches</h3>
              {!isOperator && (
                <span className="btn-ghost inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-mono text-[11px] uppercase ink-muted">
                  <Lock className="h-3 w-3" /> Operator
                </span>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={!isOperator || emergencyLock}
                onClick={() => jogLift('up')}
                className="glass-inset flex items-center justify-center gap-1.5 rounded-xl py-3 font-mono text-xs uppercase font-medium hover:border-[#4c7eff] disabled:opacity-35"
              >
                <ArrowUpToLine className="h-4 w-4" /> Top L6
              </button>
              <button
                type="button"
                disabled={!isOperator || emergencyLock}
                onClick={() => jogLift('step-up')}
                className="glass-inset flex items-center justify-center gap-1.5 rounded-xl py-3 font-mono text-xs uppercase font-medium hover:border-[#4c7eff] disabled:opacity-35"
              >
                <ChevronUp className="h-4 w-4" /> Step +1
              </button>
              <button
                type="button"
                disabled={!isOperator || emergencyLock}
                onClick={() => jogLift('down')}
                className="glass-inset flex items-center justify-center gap-1.5 rounded-xl py-3 font-mono text-xs uppercase font-medium hover:border-[#4c7eff] disabled:opacity-35"
              >
                <ArrowDownToLine className="h-4 w-4" /> Base G
              </button>
              <button
                type="button"
                disabled={!isOperator || emergencyLock}
                onClick={() => jogLift('step-down')}
                className="glass-inset flex items-center justify-center gap-1.5 rounded-xl py-3 font-mono text-xs uppercase font-medium hover:border-[#4c7eff] disabled:opacity-35"
              >
                <ChevronDown className="h-4 w-4" /> Step −1
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={!isOperator || emergencyLock}
                onClick={() => jogLift('home')}
                className="flex items-center justify-center gap-1.5 rounded-xl bg-[#4c7eff] py-3 font-mono text-xs font-semibold uppercase text-white hover:bg-[#3b6cf5] disabled:opacity-35"
              >
                <ArrowDown className="h-4 w-4" /> Home G
              </button>
              <button
                type="button"
                disabled={!isOperator}
                onClick={haltLift}
                className="state-danger flex items-center justify-center gap-1.5 rounded-xl border py-3 font-mono text-xs font-semibold uppercase hover:bg-rose-600 hover:text-white disabled:opacity-35"
              >
                <Square className="h-3.5 w-3.5" /> Halt
              </button>
            </div>

            {!isOperator && (
              <button
                type="button"
                onClick={() => switchRole('operator')}
                className="w-full font-mono text-xs ink-muted underline hover:opacity-80"
              >
                Switch to Operator to unlock hoist switches
              </button>
            )}
          </div>
        </aside>
      </div>

      {inspectedBay && (
        <section className="glass-panel rounded-3xl p-5 sm:p-6">
          <div className="hairline-b flex flex-wrap items-center justify-between gap-2 pb-3.5">
            <div className="flex items-center gap-3">
              <span className="state-occupied rounded-xl border px-3 py-1 font-mono text-sm font-semibold">
                {inspectedBay.id}
              </span>
              <span className="font-mono text-xs ink-muted">
                Level {inspectedBay.level} · Col {inspectedBay.column} · Max {inspectedBay.maxHeightM}m / {inspectedBay.maxWeightKg}kg
              </span>
            </div>
            <StatusBadge status={inspectedBay.status} />
          </div>

          {inspectedBay.status === 'occupied' && inspectedBay.vehicle && (() => {
            const inv = computeParkingInvoice(inspectedBay.vehicle, nowMs);
            const vSpec = VEHICLE_CATALOG[inspectedBay.vehicle.type] || VEHICLE_CATALOG.sedan;
            return (
              <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <CarSilhouette type={inspectedBay.vehicle.type} className="h-10 w-24" />
                  <div>
                    <div className="font-mono text-lg font-semibold ink-1">
                      {inspectedBay.vehicle.plate}
                    </div>
                    <div className="font-mono text-xs ink-muted">
                      {vSpec.name} · {inspectedBay.vehicle.heightM}m ×{' '}
                      {inspectedBay.vehicle.lengthM}m · {inspectedBay.vehicle.weightKg}kg
                    </div>
                  </div>
                </div>

                <div className="glass-inset flex items-center gap-4 rounded-xl px-4 py-2 font-mono tabular">
                  <div>
                    <div className="flex items-center gap-1 text-[11px] uppercase ink-dim">
                      <Clock className="h-3 w-3 txt-occ" /> Time Parked
                    </div>
                    <div className="text-sm font-semibold ink-1">{formatTimer(inv.elapsedMs)}</div>
                  </div>
                  <div className="border-l pl-4" style={{ borderColor: 'var(--hairline)' }}>
                    <div className="text-[11px] uppercase ink-dim">
                      Live Bill ({inv.billableHours}h)
                    </div>
                    <div className="text-sm font-semibold txt-open">
                      {formatCurrency(inv.total)}
                      <span className="ml-1.5 text-[11px] font-normal ink-dim">
                        · next {formatCountdown(inv.nextSlabSec)}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  {isOperator && (
                    <button
                      type="button"
                      disabled={emergencyLock || lift.running}
                      onClick={() => setMoveSourceId(inspectedBay.id)}
                      className="btn-ghost inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-sm font-semibold disabled:opacity-35"
                    >
                      <MoveRight className="h-4 w-4" /> Move Level
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={emergencyLock || lift.running}
                    onClick={() => dispatchRetrieve(inspectedBay.id)}
                    className="cta-solid inline-flex items-center gap-1.5 rounded-xl px-5 py-2.5 text-sm font-semibold disabled:opacity-35"
                  >
                    <LogOut className="h-4 w-4" /> {isOperator ? 'Dispatch Exit' : 'Retrieve to Dock G'}
                  </button>
                </div>
              </div>
            );
          })()}

          {inspectedBay.status === 'reserved' && inspectedBay.reservation && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="font-mono text-base font-semibold txt-res">
                  {inspectedBay.reservation.plate}
                </div>
                <div className="text-sm ink-muted">
                  {inspectedBay.reservation.owner} · Window: {inspectedBay.reservation.window}
                </div>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={emergencyLock || lift.running}
                  onClick={() => checkInReservation(inspectedBay.id)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-slate-950 disabled:opacity-35"
                >
                  <LogIn className="h-4 w-4" /> Check-In
                </button>
                <button
                  type="button"
                  onClick={() => releaseReservation(inspectedBay.id)}
                  className="state-danger inline-flex items-center gap-1.5 rounded-xl border px-4 py-2.5 text-sm font-semibold"
                >
                  <XCircle className="h-4 w-4" /> Cancel
                </button>
              </div>
            </div>
          )}

          {(inspectedBay.status === 'available' || inspectedBay.status === 'maintenance') && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm ink-muted">
                {inspectedBay.status === 'maintenance'
                  ? inspectedBay.note || 'Service lock active.'
                  : `Open ${inspectedBay.supportsSuv ? 'Heavy / SUV' : 'Compact'} bay${inspectedBay.hasEvCharger ? ' · EV charger fitted' : ''}.`}
              </p>
              {isOperator ? (
                <button
                  type="button"
                  onClick={() => toggleMaintenance(inspectedBay.id)}
                  className="btn-ghost inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-sm font-semibold"
                >
                  <Wrench className="h-4 w-4" />
                  {inspectedBay.status === 'maintenance' ? 'Unlock Bay' : 'Service Lock'}
                </button>
              ) : (
                <button
                  type="button"
                  disabled={inspectedBay.status !== 'available'}
                  onClick={() => {
                    setDraft({ ...draft, preferredBayId: inspectedBay.id });
                    setView('checkin');
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-slate-950 disabled:opacity-35"
                >
                  <LogIn className="h-4 w-4" /> Park Here
                </button>
              )}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
