import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowDownToLine,
  ArrowUp,
  ArrowUpToLine,
  ChevronDown,
  ChevronUp,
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
  evaluateBayCompatibility,
} from '../core/towerRules';
import { CarSilhouette } from '../ui/CarSilhouette';
import { StatusBadge } from '../ui/StatusBadge';

const ROW_HEIGHT = 76; // px per level row (including Ground G)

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
  } = useTower();

  const isOperator = session.role === 'operator';
  const bayMap = new Map(bays.map((b) => [b.id, b]));

  const [inspectedId, setInspectedId] = useState('L2-A');
  const [moveSourceId, setMoveSourceId] = useState(null);

  const inspectedBay = bayMap.get(inspectedId) || bays[0];
  const moveSourceBay = moveSourceId ? bayMap.get(moveSourceId) : null;

  // level 0 = Ground Bay G (bottom row index 6), level 6 = Top row index 0
  const carrierTopPx = (6 - lift.currentLevel) * ROW_HEIGHT;
  const totalHeightPx = 7 * ROW_HEIGHT;

  const isPark = lift.operation === 'park';
  const isRetrieve = lift.operation === 'retrieve';
  const phases = isRetrieve
    ? [
        { id: 'elevating', label: 'Ascend to Bay' },
        { id: 'extracting', label: 'Extract Vehicle' },
        { id: 'descending', label: 'Lower to Bay G' },
      ]
    : isPark
      ? [
          { id: 'locking', label: 'Secure at Bay G' },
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
    <div className="grid gap-6 lg:grid-cols-12">
      {/* Cross-Section Tower Visualizer + Inline Bay Inspector */}
      <div className="space-y-5 lg:col-span-8">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 hc-card">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-extrabold text-slate-900 hc-ink">
                Tower A1 Live Cross-Section
              </h2>
              <p className="text-xs text-slate-500 hc-text-muted">
                Tap any bay to inspect details, retrieve, relocate, or toggle maintenance
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-mono text-xs font-bold ${
                  emergencyLock
                    ? 'bg-red-100 text-red-700'
                    : lift.running
                      ? 'bg-blue-100 text-blue-800'
                      : 'bg-emerald-50 text-emerald-800'
                }`}
              >
                <span
                  className={`h-2 w-2 rounded-full ${
                    emergencyLock
                      ? 'bg-red-600'
                      : lift.running
                        ? 'bg-blue-600 animate-ping'
                        : 'bg-emerald-600'
                  }`}
                />
                {emergencyLock ? 'LOCKED' : lift.running ? lift.operation?.toUpperCase() : 'IDLE'}
              </span>
              {!emergencyLock && (
                <button
                  type="button"
                  onClick={() => {
                    engageEStop();
                    setView('safety');
                  }}
                  className="inline-flex items-center gap-1 rounded-xl bg-red-600 px-3 py-1.5 text-[11px] font-extrabold text-white hover:bg-red-700"
                >
                  <OctagonAlert className="h-3.5 w-3.5" /> E-STOP
                </button>
              )}
            </div>
          </div>

          {moveSourceBay && (
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border-2 border-emerald-400 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-950">
              <span>
                Relocating <strong className="font-mono">{moveSourceBay.vehicle?.plate}</strong> from{' '}
                <strong className="font-mono">{moveSourceBay.id}</strong> — tap any highlighted compatible open bay.
              </span>
              <button
                type="button"
                onClick={() => setMoveSourceId(null)}
                className="rounded-lg bg-white px-2.5 py-1 font-bold text-slate-700 border border-slate-300"
              >
                Cancel
              </button>
            </div>
          )}

          {/* Shaft & Bays Layout */}
          <div className="blueprint-grid relative overflow-x-auto rounded-2xl border border-slate-200 p-4 hc-subtle">
            <div className="min-w-[540px] grid grid-cols-[64px_124px_1fr] gap-3">
              {/* Column 1: Level Markers */}
              <div style={{ height: totalHeightPx }} className="flex flex-col">
                {TOWER_LEVELS.map((lvl) => (
                  <div
                    key={lvl}
                    style={{ height: ROW_HEIGHT }}
                    className={`flex flex-col justify-center pr-2 text-right font-mono transition ${
                      lift.currentLevel === lvl ? 'text-blue-700' : 'text-slate-500'
                    }`}
                  >
                    <span className="text-sm font-extrabold">L{lvl}</span>
                    <span className="text-[10px] opacity-75">{lvl <= 3 ? '2.05m' : '1.65m'}</span>
                  </div>
                ))}
                <div
                  style={{ height: ROW_HEIGHT }}
                  className={`flex flex-col justify-center pr-2 text-right font-mono ${
                    lift.currentLevel === 0 ? 'text-blue-700' : 'text-slate-500'
                  }`}
                >
                  <span className="text-sm font-extrabold">BAY G</span>
                  <span className="text-[10px] opacity-75">Dock</span>
                </div>
              </div>

              {/* Column 2: Animated Vertical Hoist Shaft */}
              <div
                style={{ height: totalHeightPx }}
                className="relative overflow-hidden rounded-xl border-2 border-slate-300 bg-slate-100/90"
              >
                <div className="absolute inset-y-0 left-3 w-1 bg-slate-300" />
                <div className="absolute inset-y-0 right-3 w-1 bg-slate-300" />

                <div
                  style={{ height: Math.max(8, carrierTopPx + 10) }}
                  className={`absolute left-1/2 top-0 w-0.5 -translate-x-1/2 transition-all duration-500 ease-in-out ${
                    emergencyLock ? 'bg-red-500' : lift.running ? 'bg-blue-600 animate-rail' : 'bg-slate-400'
                  }`}
                />

                {[1, 2, 3, 4, 5, 6].map((i) => (
                  <div
                    key={i}
                    style={{ top: i * ROW_HEIGHT }}
                    className="absolute inset-x-0 border-t border-dashed border-slate-300"
                  />
                ))}

                <div
                  style={{ top: carrierTopPx + 8, height: ROW_HEIGHT - 16 }}
                  className={`absolute left-1.5 right-1.5 flex flex-col items-center justify-center rounded-lg border-2 shadow-md transition-all duration-500 ease-in-out ${
                    emergencyLock
                      ? 'border-red-600 bg-red-50'
                      : lift.running
                        ? 'border-blue-700 bg-white'
                        : 'border-slate-700 bg-white'
                  }`}
                >
                  {lift.carryingPlate ? (
                    <>
                      <CarSilhouette type={lift.carryingType || 'sedan'} className="h-6 w-14" />
                      <span className="mt-0.5 font-mono text-[9px] font-extrabold text-slate-900">
                        {lift.carryingPlate}
                      </span>
                    </>
                  ) : (
                    <span className="font-mono text-[10px] font-extrabold uppercase text-slate-500">
                      {emergencyLock ? 'HALTED' : `L${lift.currentLevel === 0 ? 'G' : lift.currentLevel} CAR`}
                    </span>
                  )}
                </div>
              </div>

              {/* Column 3: Clickable Stacked Bays + Ground Dock */}
              <div style={{ height: totalHeightPx }} className="flex flex-col">
                {TOWER_LEVELS.map((lvl) => (
                  <div key={lvl} style={{ height: ROW_HEIGHT }} className="grid grid-cols-3 gap-2 py-1.5">
                    {BAY_COLUMNS.map((col) => {
                      const bay = bayMap.get(`L${lvl}-${col}`);
                      const isTarget = lift.targetBayId === bay.id || lift.originBayId === bay.id;
                      const isInspected = inspectedBay?.id === bay.id;
                      const canDropHere =
                        moveSourceBay &&
                        moveSourceBay.id !== bay.id &&
                        evaluateBayCompatibility(bay, moveSourceBay.vehicle?.type, moveSourceBay.vehicle).allowed;

                      const bg = canDropHere
                        ? 'bg-emerald-100 text-emerald-950 border-emerald-500 animate-pulse'
                        : bay.status === 'occupied'
                          ? 'bg-slate-900 text-white border-slate-900'
                          : bay.status === 'reserved'
                            ? 'bg-amber-50 text-amber-900 border-amber-300'
                            : bay.status === 'maintenance'
                              ? 'hatch-maintenance text-slate-500 border-slate-300'
                              : 'bg-white text-emerald-800 border-emerald-200 hover:border-emerald-400';

                      return (
                        <button
                          key={bay.id}
                          type="button"
                          onClick={() => handleBayClick(bay)}
                          className={`flex flex-col justify-between rounded-lg border-2 px-2 py-1.5 text-left transition ${bg} ${
                            isTarget
                              ? 'ring-2 ring-blue-600 ring-offset-1'
                              : isInspected
                                ? 'ring-2 ring-blue-400 ring-offset-1'
                                : ''
                          }`}
                        >
                          <div className="flex items-center justify-between font-mono text-[10px] font-bold">
                            <span>{bay.id}</span>
                            {bay.hasEvCharger && <Zap className="h-3 w-3 text-indigo-500" />}
                          </div>
                          {bay.status === 'occupied' && bay.vehicle ? (
                            <div className="flex items-center gap-1.5">
                              <CarSilhouette type={bay.vehicle.type} className="h-5 w-10 shrink-0" />
                              <span className="truncate font-mono text-[9px] font-semibold">
                                {bay.vehicle.plate.slice(-4)}
                              </span>
                            </div>
                          ) : bay.status === 'reserved' ? (
                            <span className="font-mono text-[9px] font-bold text-amber-700">RESERVED</span>
                          ) : bay.status === 'maintenance' ? (
                            <span className="font-mono text-[9px] font-bold">LOCKED</span>
                          ) : canDropHere ? (
                            <span className="font-mono text-[9px] font-extrabold text-emerald-800">MOVE HERE</span>
                          ) : (
                            <span className="font-mono text-[9px] text-emerald-600">OPEN</span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                ))}

                {/* Ground Entry/Exit Loading Dock */}
                <div style={{ height: ROW_HEIGHT }} className="py-1.5">
                  <div className="grid h-full grid-cols-12 gap-2">
                    <div className="col-span-3 flex items-center justify-center rounded-xl border-2 border-dashed border-blue-300 bg-blue-50 font-mono text-[10px] font-extrabold text-blue-800">
                      IN →
                    </div>
                    <div className="col-span-5 flex flex-col items-center justify-center rounded-xl border border-blue-200 bg-blue-50/70 px-2 text-center">
                      <span className="font-mono text-[10px] font-extrabold text-blue-900">BAY G DOCK</span>
                      <span className="text-[9px] text-blue-700">
                        {emergencyLock ? 'INTERLOCKED' : lift.currentLevel === 0 ? 'CARRIER HERE' : 'BAY CLEAR'}
                      </span>
                    </div>
                    <div className="col-span-4 flex items-center justify-center rounded-xl border-2 border-dashed border-emerald-400 bg-emerald-50 font-mono text-[10px] font-extrabold text-emerald-800">
                      ← EXIT GATE
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Inspected Bay Action Card */}
        {inspectedBay && (
          <section className="rounded-2xl border border-slate-200 bg-white p-5 hc-card">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2.5">
                <span className="rounded-lg bg-slate-900 px-2.5 py-1 font-mono text-sm font-extrabold text-white">
                  {inspectedBay.id}
                </span>
                <span className="text-xs font-semibold text-slate-600 hc-text-muted">
                  Level {inspectedBay.level} · Column {inspectedBay.column} · Max {inspectedBay.maxHeightM}m /{' '}
                  {inspectedBay.maxWeightKg}kg
                </span>
              </div>
              <StatusBadge status={inspectedBay.status} />
            </div>

            {inspectedBay.status === 'occupied' && inspectedBay.vehicle && (
              <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <CarSilhouette type={inspectedBay.vehicle.type} className="h-10 w-20 shrink-0" />
                  <div>
                    <div className="font-mono text-base font-extrabold text-slate-900 hc-ink">
                      {inspectedBay.vehicle.plate}
                    </div>
                    <div className="text-xs text-slate-500">
                      {VEHICLE_CATALOG[inspectedBay.vehicle.type]?.name} · {inspectedBay.vehicle.heightM}m ×{' '}
                      {inspectedBay.vehicle.lengthM}m · {inspectedBay.vehicle.weightKg}kg
                    </div>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  {isOperator && (
                    <button
                      type="button"
                      disabled={emergencyLock || lift.running}
                      onClick={() => setMoveSourceId(inspectedBay.id)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2 text-xs font-bold text-slate-800 hover:border-blue-400 disabled:opacity-40"
                    >
                      <MoveRight className="h-4 w-4" /> Move Level
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={emergencyLock || lift.running}
                    onClick={() => dispatchRetrieve(inspectedBay.id)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-blue-700 px-4 py-2 text-xs font-extrabold text-white hover:bg-blue-800 disabled:opacity-40"
                  >
                    <LogOut className="h-4 w-4" /> {isOperator ? 'Dispatch Exit' : 'Retrieve to Bay G'}
                  </button>
                </div>
              </div>
            )}

            {inspectedBay.status === 'reserved' && inspectedBay.reservation && (
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="font-mono text-sm font-extrabold text-amber-900">
                    {inspectedBay.reservation.plate}
                  </div>
                  <div className="text-xs text-slate-500">
                    Reserved window: {inspectedBay.reservation.window}
                  </div>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={emergencyLock || lift.running}
                    onClick={() => checkInReservation(inspectedBay.id)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-40"
                  >
                    <LogIn className="h-4 w-4" /> Check-In
                  </button>
                  <button
                    type="button"
                    onClick={() => releaseReservation(inspectedBay.id)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-bold text-red-700 hover:bg-red-100"
                  >
                    <XCircle className="h-4 w-4" /> Cancel Book
                  </button>
                </div>
              </div>
            )}

            {(inspectedBay.status === 'available' || inspectedBay.status === 'maintenance') && (
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs text-slate-600 hc-text-muted">
                  {inspectedBay.status === 'maintenance'
                    ? `Service lock active (${inspectedBay.note || 'maintenance'}).`
                    : `Open ${inspectedBay.supportsSuv ? 'Heavy / SUV' : 'Compact'} bay${inspectedBay.hasEvCharger ? ' with EV charger' : ''}.`}
                </p>
                {isOperator ? (
                  <button
                    type="button"
                    onClick={() => toggleMaintenance(inspectedBay.id)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-slate-50 px-4 py-2 text-xs font-bold text-slate-800 hover:bg-slate-100"
                  >
                    <Wrench className="h-4 w-4" />
                    {inspectedBay.status === 'maintenance' ? 'Set Available' : 'Set Maintenance'}
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={inspectedBay.status !== 'available'}
                    onClick={() => {
                      setDraft({ ...draft, preferredBayId: inspectedBay.id });
                      setView('checkin');
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-extrabold text-white hover:bg-emerald-700 disabled:opacity-40"
                  >
                    <LogIn className="h-4 w-4" /> Park Here
                  </button>
                )}
              </div>
            )}
          </section>
        )}
      </div>

      {/* Right Telemetry & Role-Specific Control Console */}
      <aside className="space-y-5 lg:col-span-4">
        {/* Live Telemetry Card */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 hc-card">
          <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
            Carrier Telemetry
          </div>
          <div className="mt-3 flex items-baseline justify-between">
            <div className="font-mono text-4xl font-extrabold text-slate-900 hc-ink">
              {lift.currentLevel === 0 ? 'BAY G' : `L${lift.currentLevel}`}
            </div>
            <div className="text-right font-mono">
              <div className="text-[10px] text-slate-400">ETA</div>
              <div className="text-lg font-extrabold text-blue-700">{lift.etaSec}s</div>
            </div>
          </div>
          <p className="mt-2 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs font-semibold text-slate-700 hc-subtle">
            {lift.statusText}
          </p>

          {heldInTransit && (
            <div className="mt-3 rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs font-semibold text-amber-900">
              Safety Hold: <span className="font-mono">{heldInTransit.vehicle.plate}</span> retained from{' '}
              <span className="font-mono">{heldInTransit.originBayId}</span>. Clear E-Stop to restore safely.
            </div>
          )}

          {/* Phase Stepper */}
          <div className="mt-4 space-y-2">
            {phases.map((p, idx) => {
              const active = lift.running && lift.phase === p.id;
              return (
                <div
                  key={p.id}
                  className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-semibold ${
                    active ? 'bg-blue-700 text-white' : 'bg-slate-50 text-slate-500 hc-subtle'
                  }`}
                >
                  <span className="font-mono text-[10px] font-bold opacity-75">0{idx + 1}</span>
                  <span>{p.label}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Driver Quick Actions Deck vs Operator Manual Drive Console */}
        {!isOperator && (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 hc-card">
            <h3 className="text-sm font-extrabold text-slate-900 hc-ink">Quick Driver Actions</h3>
            <div className="mt-3 grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setView('checkin')}
                className="flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 py-3 text-xs font-extrabold text-white hover:bg-emerald-700"
              >
                <LogIn className="h-4 w-4" /> Park Car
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
                className="flex items-center justify-center gap-1.5 rounded-xl bg-blue-700 py-3 text-xs font-extrabold text-white hover:bg-blue-800"
              >
                <LogOut className="h-4 w-4" /> Retrieve
              </button>
            </div>
          </div>
        )}

        <div className="rounded-2xl border border-slate-200 bg-white p-6 hc-card">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-extrabold text-slate-900 hc-ink">Manual Drive Console</h3>
            {!isOperator && (
              <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-500">
                <Lock className="h-3 w-3" /> Operator
              </span>
            )}
          </div>
          <p className="mt-1 text-xs text-slate-500 hc-text-muted">
            Step or sweep the carrier platform vertically along guide rails.
          </p>

          <div className="mt-4 grid grid-cols-2 gap-2.5">
            <button
              type="button"
              disabled={!isOperator || emergencyLock}
              onClick={() => jogLift('up')}
              className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white py-3 text-xs font-extrabold text-slate-800 hover:border-blue-400 hover:text-blue-700 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ArrowUpToLine className="h-4 w-4" /> Travel L6
            </button>
            <button
              type="button"
              disabled={!isOperator || emergencyLock}
              onClick={() => jogLift('step-up')}
              className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white py-3 text-xs font-extrabold text-slate-800 hover:border-blue-400 hover:text-blue-700 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronUp className="h-4 w-4" /> Step +1
            </button>
            <button
              type="button"
              disabled={!isOperator || emergencyLock}
              onClick={() => jogLift('down')}
              className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white py-3 text-xs font-extrabold text-slate-800 hover:border-blue-400 hover:text-blue-700 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ArrowDownToLine className="h-4 w-4" /> Travel G
            </button>
            <button
              type="button"
              disabled={!isOperator || emergencyLock}
              onClick={() => jogLift('step-down')}
              className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white py-3 text-xs font-extrabold text-slate-800 hover:border-blue-400 hover:text-blue-700 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronDown className="h-4 w-4" /> Step -1
            </button>
          </div>

          <div className="mt-2.5 grid grid-cols-2 gap-2.5">
            <button
              type="button"
              disabled={!isOperator || emergencyLock}
              onClick={() => jogLift('home')}
              className="flex items-center justify-center gap-1.5 rounded-xl bg-blue-700 py-3 text-xs font-extrabold text-white hover:bg-blue-800 disabled:opacity-40"
            >
              <ArrowDown className="h-4 w-4" /> Home to G
            </button>
            <button
              type="button"
              disabled={!isOperator}
              onClick={haltLift}
              className="flex items-center justify-center gap-1.5 rounded-xl bg-slate-900 py-3 text-xs font-extrabold text-white hover:bg-slate-800 disabled:opacity-40"
            >
              <Square className="h-3.5 w-3.5" /> Halt
            </button>
          </div>

          {!isOperator && (
            <button
              type="button"
              onClick={() => switchRole('operator')}
              className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-slate-300 py-2 text-[11px] font-bold text-slate-600 hover:border-slate-900 hover:text-slate-900"
            >
              <ArrowUp className="h-3 w-3" /> Switch to Operator to unlock controls
            </button>
          )}
        </div>
      </aside>
    </div>
  );
}
