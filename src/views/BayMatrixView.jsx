import React, { useMemo, useState } from 'react';
import { ArrowRight, Clock, Lock, MoveRight, Wrench, Zap } from 'lucide-react';
import { useTower } from '../state/TowerStore';
import {
  BAY_COLUMNS,
  TOWER_LEVELS,
  VEHICLE_CATALOG,
  VEHICLE_LIST,
  computeParkingInvoice,
  evaluateBayCompatibility,
  formatCountdown,
  formatCurrency,
  formatDuration,
  formatPlate,
  formatTimer,
} from '../core/towerRules';
import { StatusBadge } from '../ui/StatusBadge';
import { CarSilhouette } from '../ui/CarSilhouette';

const FILTERS = [
  { id: 'all', label: 'All (18)' },
  { id: 'available', label: 'Open' },
  { id: 'occupied', label: 'Occupied' },
  { id: 'reserved', label: 'Reserved' },
  { id: 'ev', label: 'EV' },
  { id: 'suv', label: 'SUV' },
  { id: 'maintenance', label: 'Service' },
];

export default function BayMatrixView() {
  const {
    session,
    bays,
    draft,
    setDraft,
    setView,
    dispatchPark,
    dispatchRetrieve,
    reserveBay,
    releaseReservation,
    checkInReservation,
    relocateVehicle,
    toggleMaintenance,
    emergencyLock,
    lift,
    nowMs,
  } = useTower();

  const isOperator = session.role === 'operator';
  const [filter, setFilter] = useState('all');
  const [checkClass, setCheckClass] = useState(draft.type || 'sedan');
  const [selectedId, setSelectedId] = useState('L1-A');
  const [moveTargetId, setMoveTargetId] = useState('');
  const [resForm, setResForm] = useState({
    plate: '',
    owner: '',
    type: draft.type || 'sedan',
    window: 'Next 1 Hour',
  });

  const bayMap = useMemo(() => new Map(bays.map((b) => [b.id, b])), [bays]);
  const selectedBay = bayMap.get(selectedId) || bays[0];

  const matchesFilter = (bay) => {
    if (filter === 'all') return true;
    if (filter === 'ev') return bay.hasEvCharger;
    if (filter === 'suv') return bay.supportsSuv;
    return bay.status === filter;
  };

  const compatibleMoveTargets = useMemo(() => {
    if (!selectedBay || selectedBay.status !== 'occupied' || !selectedBay.vehicle) return [];
    return bays.filter(
      (b) =>
        b.id !== selectedBay.id &&
        evaluateBayCompatibility(b, selectedBay.vehicle.type, selectedBay.vehicle).allowed
    );
  }, [bays, selectedBay]);

  const draftCheck =
    selectedBay && !isOperator
      ? evaluateBayCompatibility(
          selectedBay,
          checkClass,
          checkClass === draft.type
            ? { heightM: draft.heightM, lengthM: draft.lengthM, weightKg: draft.weightKg }
            : null
        )
      : null;

  const handleReserveSubmit = (e) => {
    e.preventDefault();
    if (reserveBay(selectedBay.id, resForm)) {
      setResForm({ plate: '', owner: '', type: checkClass, window: 'Next 1 Hour' });
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="font-mono text-xs uppercase tracking-[0.18em] ink-muted">
            6 Levels · 3 Columns
          </span>
          <h1 className="mt-1 text-3xl sm:text-4xl font-semibold tracking-tight ink-1">
            Bay Matrix
          </h1>
        </div>
        <div className="nav-track flex flex-wrap gap-1 rounded-2xl p-1">
          {FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilter(f.id)}
              className={`rounded-xl px-3.5 py-1.5 text-xs font-medium transition ${
                filter === f.id ? 'nav-active' : 'nav-idle'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {!isOperator && (
        <div className="glass-panel flex flex-wrap items-center justify-between gap-3 rounded-2xl px-5 py-3.5 text-sm">
          <span className="ink-muted">Highlight compatible bays for:</span>
          <div className="flex flex-wrap gap-2">
            {VEHICLE_LIST.map((v) => (
              <button
                key={v.id}
                type="button"
                onClick={() => {
                  setCheckClass(v.id);
                  setResForm((p) => ({ ...p, type: v.id }));
                }}
                className={`rounded-xl border px-3.5 py-1.5 text-xs font-semibold transition ${
                  checkClass === v.id ? 'state-occupied' : 'btn-ghost'
                }`}
              >
                {v.name}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-12 items-stretch">
        <section className="glass-panel flex flex-col justify-between rounded-3xl p-5 sm:p-6 lg:col-span-8">
          <div>
            <div className="mb-3 grid grid-cols-[58px_1fr] gap-3 text-center font-mono text-xs uppercase tracking-widest ink-dim">
              <div>Tier</div>
              <div className="grid grid-cols-3 gap-2.5">
                {BAY_COLUMNS.map((col) => (
                  <div key={col}>Column {col}</div>
                ))}
              </div>
            </div>

            <div className="space-y-2.5">
              {TOWER_LEVELS.map((lvl) => (
                <div key={lvl} className="grid grid-cols-[58px_1fr] items-stretch gap-3">
                  <div className="glass-inset flex flex-col justify-center rounded-2xl px-2 text-center font-mono tabular">
                    <span className="text-sm font-semibold ink-1">L{lvl}</span>
                    <span className="text-[11px] ink-dim">{lvl <= 3 ? '2.05m' : '1.65m'}</span>
                  </div>

                  <div className="grid grid-cols-3 gap-2.5">
                    {BAY_COLUMNS.map((col) => {
                      const bay = bayMap.get(`L${lvl}-${col}`);
                      const visible = matchesFilter(bay);
                      const isSelected = selectedBay?.id === bay.id;
                      const isPicked = !isOperator && draft.preferredBayId === bay.id;
                      const fitCheck =
                        !isOperator && bay.status === 'available'
                          ? evaluateBayCompatibility(bay, checkClass)
                          : { allowed: true };

                      const tone =
                        bay.status === 'occupied'
                          ? 'state-occupied'
                          : bay.status === 'reserved'
                            ? 'state-reserved'
                            : bay.status === 'maintenance'
                              ? 'state-locked hatch-dark'
                              : !fitCheck.allowed
                                ? 'state-locked opacity-70'
                                : 'state-open';

                      return (
                        <button
                          key={bay.id}
                          type="button"
                          onClick={() => {
                            setSelectedId(bay.id);
                            setMoveTargetId('');
                          }}
                          className={`glass-hover relative flex min-h-[90px] flex-col justify-between rounded-2xl border p-3 text-left ${tone} ${
                            isSelected ? 'bay-selected' : ''
                          } ${visible ? 'opacity-100' : 'opacity-20'}`}
                        >
                          <div className="flex items-start justify-between gap-1 font-mono text-xs">
                            <span className="font-semibold ink-1">{bay.id}</span>
                            <div className="flex items-center gap-1">
                              {bay.hasEvCharger && <Zap className="h-3.5 w-3.5 txt-ev" />}
                              {isPicked && (
                                <span className="rounded bg-[#4c7eff] px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase text-white">
                                  Pick
                                </span>
                              )}
                            </div>
                          </div>

                          {bay.status === 'occupied' && bay.vehicle ? (() => {
                            const inv = computeParkingInvoice(bay.vehicle, nowMs);
                            return (
                              <div className="mt-1 space-y-0.5">
                                <CarSilhouette type={bay.vehicle.type} className="h-5 w-14" />
                                <div className="truncate font-mono text-[11px] font-semibold">
                                  {bay.vehicle.plate}
                                </div>
                                <div className="flex items-center justify-between font-mono text-[11px] opacity-85 tabular">
                                  <span>{formatDuration(inv.minutes)}</span>
                                  <span className="font-semibold">{formatCurrency(inv.total)}</span>
                                </div>
                              </div>
                            );
                          })() : bay.status === 'reserved' && bay.reservation ? (
                            <div className="mt-1 font-mono text-[11px]">
                              <div className="font-semibold truncate">{bay.reservation.plate}</div>
                              <div className="text-[11px] opacity-80 truncate">{bay.reservation.window}</div>
                            </div>
                          ) : bay.status === 'maintenance' ? (
                            <div className="flex items-center gap-1 font-mono text-xs uppercase">
                              <Wrench className="h-3.5 w-3.5" /> Locked
                            </div>
                          ) : !fitCheck.allowed ? (
                            <div className="flex items-center gap-1 font-mono text-xs uppercase">
                              <Lock className="h-3.5 w-3.5" /> Low Ht
                            </div>
                          ) : (
                            <div className="font-mono text-xs uppercase tracking-wider font-medium">
                              {bay.supportsSuv ? 'Open · SUV' : 'Open'}
                            </div>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="hairline-t mt-4 grid grid-cols-[58px_1fr] items-center gap-3 pt-4 font-mono text-xs">
            <span className="text-center font-semibold txt-occ">G</span>
            <div className="state-occupied flex items-center justify-between rounded-xl border px-4 py-2.5">
              <span>GROUND ENTRY &amp; EXIT DOCK</span>
              <span>CARRIER · L{lift.currentLevel === 0 ? 'G' : lift.currentLevel}</span>
            </div>
          </div>
        </section>

        <aside className="lg:col-span-4">
          {selectedBay && (
            <div className="glass-panel flex h-full flex-col justify-between gap-5 rounded-3xl p-6">
              <div className="space-y-5">
                <div className="hairline-b flex items-start justify-between pb-4">
                  <div>
                    <h2 className="font-mono text-2xl font-semibold ink-1">{selectedBay.id}</h2>
                    <p className="mt-0.5 font-mono text-xs ink-muted">
                      Level {selectedBay.level} · Col {selectedBay.column}
                      {selectedBay.hasEvCharger ? ' · EV' : ''}
                    </p>
                  </div>
                  <StatusBadge status={selectedBay.status} />
                </div>

                <div className="glass-inset grid grid-cols-3 gap-2 rounded-2xl p-3 text-center font-mono tabular">
                  <div>
                    <div className="text-[11px] uppercase ink-dim">Height</div>
                    <div className="mt-0.5 text-sm font-semibold ink-1">{selectedBay.maxHeightM}m</div>
                  </div>
                  <div>
                    <div className="text-[11px] uppercase ink-dim">Length</div>
                    <div className="mt-0.5 text-sm font-semibold ink-1">{selectedBay.maxLengthM}m</div>
                  </div>
                  <div>
                    <div className="text-[11px] uppercase ink-dim">Load</div>
                    <div className="mt-0.5 text-sm font-semibold ink-1">{selectedBay.maxWeightKg}kg</div>
                  </div>
                </div>

                {selectedBay.status === 'occupied' && selectedBay.vehicle && (() => {
                  const inv = computeParkingInvoice(selectedBay.vehicle, nowMs);
                  const vSpec = VEHICLE_CATALOG[selectedBay.vehicle.type] || VEHICLE_CATALOG.sedan;
                  return (
                    <div className="space-y-4">
                      <div className="glass-inset pass-shimmer rounded-2xl p-4">
                        <CarSilhouette type={selectedBay.vehicle.type} className="h-10 w-24" />
                        <div className="mt-2.5 font-mono text-lg font-semibold tracking-wider ink-1">
                          {selectedBay.vehicle.plate}
                        </div>
                        <div className="text-sm ink-muted">
                          {selectedBay.vehicle.owner} · {vSpec.name}
                        </div>
                      </div>

                      <div className="glass-inset rounded-2xl p-4 space-y-2.5 font-mono tabular">
                        <div className="flex items-center justify-between text-xs">
                          <span className="inline-flex items-center gap-1.5 uppercase ink-muted">
                            <Clock className="h-3.5 w-3.5 txt-occ" /> Live Duration
                          </span>
                          <span className="text-sm font-semibold ink-1">{formatTimer(inv.elapsedMs)}</span>
                        </div>
                        <div className="hairline-t flex items-baseline justify-between pt-2.5">
                          <span className="text-xs uppercase ink-muted">
                            Bill ({inv.billableHours}h slab)
                          </span>
                          <span className="text-xl font-semibold txt-open">{formatCurrency(inv.total)}</span>
                        </div>
                        <div className="text-[11px] ink-dim">
                          Next +{formatCurrency(vSpec.hourlyRate)}/h slab in {formatCountdown(inv.nextSlabSec)}
                        </div>
                      </div>

                      <button
                        type="button"
                        disabled={emergencyLock || lift.running}
                        onClick={() => dispatchRetrieve(selectedBay.id)}
                        className="cta-solid w-full rounded-xl py-3 text-sm font-semibold disabled:opacity-35"
                      >
                        Retrieve to Dock G
                      </button>
                      {isOperator && (
                        <div className="hairline-t pt-4 space-y-2">
                          <label className="block font-mono text-xs uppercase ink-muted">
                            Relocate Vehicle
                          </label>
                          <div className="flex gap-2">
                            <select
                              value={moveTargetId}
                              onChange={(e) => setMoveTargetId(e.target.value)}
                              className="glass-inset flex-1 rounded-xl px-3 py-2.5 font-mono text-xs"
                            >
                              <option value="">Target bay...</option>
                              {compatibleMoveTargets.map((b) => (
                                <option key={b.id} value={b.id}>
                                  {b.id} ({b.supportsSuv ? 'SUV' : 'Compact'})
                                </option>
                              ))}
                            </select>
                            <button
                              type="button"
                              disabled={!moveTargetId || emergencyLock || lift.running}
                              onClick={() => {
                                if (relocateVehicle(selectedBay.id, moveTargetId)) {
                                  setSelectedId(moveTargetId);
                                  setMoveTargetId('');
                                }
                              }}
                              className="inline-flex items-center gap-1 rounded-xl bg-[#4c7eff] px-4 py-2.5 text-xs font-semibold text-white disabled:opacity-35"
                            >
                              <MoveRight className="h-4 w-4" /> Move
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })()}

                {selectedBay.status === 'reserved' && selectedBay.reservation && (
                  <div className="space-y-3">
                    <div className="state-reserved rounded-2xl border p-4">
                      <div className="font-mono text-base font-semibold">
                        {selectedBay.reservation.plate}
                      </div>
                      <div className="mt-0.5 text-sm opacity-85">
                        {selectedBay.reservation.owner} · {selectedBay.reservation.window}
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={emergencyLock || lift.running}
                      onClick={() => checkInReservation(selectedBay.id)}
                      className="cta-solid w-full rounded-xl py-3 text-sm font-semibold disabled:opacity-35"
                    >
                      Check-In Reserved Car
                    </button>
                    <button
                      type="button"
                      onClick={() => releaseReservation(selectedBay.id)}
                      className="btn-ghost w-full rounded-xl py-2.5 text-sm font-medium"
                    >
                      Release Reservation
                    </button>
                  </div>
                )}

                {selectedBay.status === 'maintenance' && (
                  <div className="space-y-3">
                    <p className="glass-inset rounded-2xl p-4 text-sm ink-muted">
                      {selectedBay.note || 'Locked out for scheduled maintenance.'}
                    </p>
                    {isOperator && (
                      <button
                        type="button"
                        onClick={() => toggleMaintenance(selectedBay.id)}
                        className="w-full rounded-xl bg-emerald-500 py-2.5 text-sm font-semibold text-slate-950"
                      >
                        Return to Service
                      </button>
                    )}
                  </div>
                )}

                {selectedBay.status === 'available' && (
                  <div className="space-y-4">
                    {isOperator ? (
                      <button
                        type="button"
                        onClick={() => toggleMaintenance(selectedBay.id)}
                        className="btn-ghost w-full rounded-xl py-3 text-sm font-semibold"
                      >
                        Lock for Maintenance
                      </button>
                    ) : (
                      <>
                        <div className="glass-inset rounded-2xl p-4 space-y-3">
                          <p className={`text-sm font-medium ${draftCheck?.allowed ? 'txt-open' : 'txt-danger'}`}>
                            {draftCheck?.allowed
                              ? `Fits ${VEHICLE_CATALOG[checkClass].name}.`
                              : draftCheck?.message}
                          </p>
                          <div className="flex gap-2">
                            <button
                              type="button"
                              disabled={!draftCheck?.allowed}
                              onClick={() => {
                                const s = VEHICLE_CATALOG[checkClass];
                                setDraft((prev) => ({
                                  ...prev,
                                  type: checkClass,
                                  heightM: checkClass === prev.type ? prev.heightM : s.heightM,
                                  lengthM: checkClass === prev.type ? prev.lengthM : s.lengthM,
                                  weightKg: checkClass === prev.type ? prev.weightKg : s.weightKg,
                                  preferredBayId: selectedBay.id,
                                }));
                                setView('checkin');
                              }}
                              className="cta-solid flex flex-1 items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-semibold disabled:opacity-35"
                            >
                              Use in Check-In <ArrowRight className="h-3.5 w-3.5" />
                            </button>
                            {formatPlate(draft.plate).length >= 4 && draftCheck?.allowed && (
                              <button
                                type="button"
                                disabled={emergencyLock || lift.running}
                                onClick={() => dispatchPark({ ...draft, type: checkClass }, selectedBay.id)}
                                className="rounded-xl bg-emerald-500 px-4 py-2.5 text-xs font-semibold text-slate-950 disabled:opacity-35"
                              >
                                Park
                              </button>
                            )}
                          </div>
                        </div>

                        <form onSubmit={handleReserveSubmit} className="hairline-t pt-4 space-y-3">
                          <div className="font-mono text-xs uppercase tracking-wider ink-muted">
                            Reserve {selectedBay.id}
                          </div>
                          <input
                            type="text"
                            required
                            placeholder="TN-07-KL-1122"
                            value={resForm.plate}
                            onChange={(e) => setResForm((p) => ({ ...p, plate: formatPlate(e.target.value) }))}
                            className="glass-inset w-full rounded-xl px-3.5 py-2.5 font-mono text-sm uppercase"
                          />
                          <div className="grid grid-cols-2 gap-2">
                            <select
                              value={resForm.type}
                              onChange={(e) => setResForm((p) => ({ ...p, type: e.target.value }))}
                              className="glass-inset rounded-xl px-3 py-2.5 text-xs"
                            >
                              {VEHICLE_LIST.map((v) => (
                                <option key={v.id} value={v.id}>
                                  {v.name}
                                </option>
                              ))}
                            </select>
                            <select
                              value={resForm.window}
                              onChange={(e) => setResForm((p) => ({ ...p, window: e.target.value }))}
                              className="glass-inset rounded-xl px-3 py-2.5 text-xs"
                            >
                              <option>Next 1 Hour</option>
                              <option>Next 2 Hours</option>
                              <option>Tonight (8–10 PM)</option>
                            </select>
                          </div>
                          <input
                            type="text"
                            placeholder="Driver name (optional)"
                            value={resForm.owner}
                            onChange={(e) => setResForm((p) => ({ ...p, owner: e.target.value }))}
                            className="glass-inset w-full rounded-xl px-3.5 py-2.5 text-sm"
                          />
                          <button
                            type="submit"
                            className="w-full rounded-xl bg-amber-400 py-3 text-sm font-semibold text-slate-950 hover:bg-amber-300"
                          >
                            Hold Reservation
                          </button>
                        </form>
                      </>
                    )}
                  </div>
                )}
              </div>

              <div className="glass-inset rounded-2xl p-4 space-y-2.5 text-xs">
                <div className="font-mono text-[11px] uppercase tracking-wider ink-dim">
                  Tower Bay Key
                </div>
                <div className="grid grid-cols-2 gap-y-2 gap-x-3 ink-2">
                  <span className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" /> Open Bay
                  </span>
                  <span className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full bg-[#4c7eff]" /> Occupied
                  </span>
                  <span className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full bg-amber-400" /> Reserved
                  </span>
                  <span className="flex items-center gap-2">
                    <Zap className="h-3.5 w-3.5 txt-ev" /> EV Charger
                  </span>
                </div>
                <div className="hairline-t pt-2 font-mono text-[11px] ink-muted">
                  L1–L3: 2.05m SUV · L4–L6: 1.65m Compact
                </div>
              </div>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
