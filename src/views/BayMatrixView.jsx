import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  Lock,
  LogOut,
  MoveRight,
  Play,
  Wrench,
  X,
  Zap,
} from 'lucide-react';
import { useTower } from '../state/TowerStore';
import {
  BAY_COLUMNS,
  TOWER_LEVELS,
  VEHICLE_CATALOG,
  VEHICLE_LIST,
  evaluateBayCompatibility,
  formatPlate,
} from '../core/towerRules';
import { StatusBadge } from '../ui/StatusBadge';
import { CarSilhouette } from '../ui/CarSilhouette';

const FILTERS = [
  { id: 'all', label: 'All (18)' },
  { id: 'available', label: 'Open' },
  { id: 'occupied', label: 'Occupied' },
  { id: 'reserved', label: 'Reserved' },
  { id: 'ev', label: 'EV Bays' },
  { id: 'suv', label: 'SUV-Ready' },
  { id: 'maintenance', label: 'Service Lock' },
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
  } = useTower();

  const isOperator = session.role === 'operator';
  const [filter, setFilter] = useState('all');
  const [checkClass, setCheckClass] = useState(draft.type || 'sedan');
  const [selectedId, setSelectedId] = useState('L1-A');
  const [moveTargetId, setMoveTargetId] = useState('');

  // Reservation form state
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
    const ok = reserveBay(selectedBay.id, resForm);
    if (ok) {
      setResForm({ plate: '', owner: '', type: 'sedan', window: 'Next 1 Hour' });
    }
  };

  return (
    <div className="space-y-5">
      {/* Filter Pills + Live Compatibility Class Selector */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            {FILTERS.map((f) => {
              const active = filter === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setFilter(f.id)}
                  className={`rounded-full border px-3 py-1.5 text-xs font-bold transition ${
                    active
                      ? 'border-blue-700 bg-blue-700 text-white'
                      : 'border-slate-200 bg-white text-slate-600 hover:border-slate-400'
                  }`}
                >
                  {f.label}
                </button>
              );
            })}
          </div>
          <div className="flex items-center gap-3 text-[11px] font-medium text-slate-500">
            <span className="inline-flex items-center gap-1">
              <Zap className="h-3.5 w-3.5 text-indigo-600" /> EV Charger
            </span>
            <span className="inline-flex items-center gap-1">
              <Lock className="h-3 w-3 text-slate-500" /> Size Limit
            </span>
          </div>
        </div>

        {!isOperator && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-2.5 hc-card">
            <span className="text-xs font-bold text-slate-700 hc-text-muted">
              Check bay fit for:
            </span>
            <div className="flex flex-wrap gap-1.5">
              {VEHICLE_LIST.map((v) => (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => {
                    setCheckClass(v.id);
                    setResForm((p) => ({ ...p, type: v.id }));
                  }}
                  className={`rounded-lg border px-2.5 py-1 text-[11px] font-bold transition ${
                    checkClass === v.id
                      ? 'border-blue-700 bg-blue-50 text-blue-800'
                      : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-slate-300'
                  }`}
                >
                  {v.name}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Main Elevation Grid + Inspector Drawer */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* 2D Elevation Grid */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 lg:col-span-8 hc-card">
          <div className="mb-4 grid grid-cols-[56px_1fr] items-center gap-3 text-center font-mono text-[11px] font-bold uppercase tracking-wider text-slate-400">
            <div>Level</div>
            <div className="grid grid-cols-3 gap-2.5">
              {BAY_COLUMNS.map((col) => (
                <div key={col}>Column {col}</div>
              ))}
            </div>
          </div>

          <div className="space-y-2.5">
            {TOWER_LEVELS.map((lvl) => (
              <div key={lvl} className="grid grid-cols-[56px_1fr] items-stretch gap-3">
                <div className="flex flex-col justify-center rounded-xl bg-slate-50 px-2 py-2 text-right font-mono hc-subtle">
                  <span className="text-sm font-extrabold text-slate-900 hc-ink">L{lvl}</span>
                  <span className="text-[10px] text-slate-400">{lvl <= 3 ? '2.05m' : '1.65m'}</span>
                </div>

                <div className="grid grid-cols-3 gap-2.5">
                  {BAY_COLUMNS.map((col) => {
                    const bay = bayMap.get(`L${lvl}-${col}`);
                    const visible = matchesFilter(bay);
                    const isSelected = selectedBay?.id === bay.id;
                    const isDraftTarget = !isOperator && draft.preferredBayId === bay.id;
                    const fitCheck = !isOperator && bay.status === 'available'
                      ? evaluateBayCompatibility(bay, checkClass)
                      : { allowed: true };

                    const statusStyle =
                      bay.status === 'occupied'
                        ? 'bg-slate-900 text-white border-slate-900'
                        : bay.status === 'reserved'
                          ? 'bg-amber-50 text-amber-950 border-amber-300'
                          : bay.status === 'maintenance'
                            ? 'hatch-maintenance text-slate-600 border-slate-300'
                            : !fitCheck.allowed
                              ? 'bg-slate-100 text-slate-500 border-slate-300'
                              : 'bg-emerald-50/70 text-emerald-950 border-emerald-200 hover:border-emerald-400';

                    return (
                      <button
                        key={bay.id}
                        type="button"
                        onClick={() => {
                          setSelectedId(bay.id);
                          setMoveTargetId('');
                        }}
                        className={`relative flex min-h-[88px] flex-col justify-between rounded-xl border-2 p-2.5 text-left transition ${statusStyle} ${
                          isSelected ? 'ring-2 ring-blue-600 ring-offset-2' : ''
                        } ${visible ? 'opacity-100' : 'opacity-25'}`}
                      >
                        <div className="flex items-start justify-between gap-1">
                          <span className="font-mono text-xs font-extrabold">{bay.id}</span>
                          <div className="flex items-center gap-1">
                            {bay.hasEvCharger && (
                              <span
                                className={`rounded p-0.5 ${
                                  bay.status === 'occupied'
                                    ? 'bg-indigo-500/30 text-indigo-200'
                                    : 'bg-indigo-100 text-indigo-700'
                                }`}
                                title="EV Charger"
                              >
                                <Zap className="h-3 w-3" />
                              </span>
                            )}
                            {isDraftTarget && (
                              <span className="rounded bg-blue-600 px-1 py-0.5 font-mono text-[8px] font-bold text-white">
                                PICK
                              </span>
                            )}
                          </div>
                        </div>

                        {bay.status === 'occupied' && bay.vehicle ? (
                          <div className="mt-1.5">
                            <CarSilhouette type={bay.vehicle.type} className="h-6 w-12" />
                            <div className="truncate font-mono text-[10px] font-bold tracking-tight text-slate-100">
                              {bay.vehicle.plate}
                            </div>
                          </div>
                        ) : bay.status === 'reserved' && bay.reservation ? (
                          <div className="mt-1.5">
                            <div className="truncate font-mono text-[10px] font-bold">{bay.reservation.plate}</div>
                            <div className="truncate text-[9px] text-amber-700">{bay.reservation.window}</div>
                          </div>
                        ) : bay.status === 'maintenance' ? (
                          <div className="mt-1.5 flex items-center gap-1 text-[10px] font-bold">
                            <Wrench className="h-3 w-3" /> Locked
                          </div>
                        ) : !fitCheck.allowed ? (
                          <div className="mt-1.5 flex items-center gap-1 text-[10px] font-bold text-slate-500">
                            <Lock className="h-3 w-3" /> Low Ht
                          </div>
                        ) : (
                          <div className="mt-1.5 text-[10px] font-bold text-emerald-700">
                            {bay.supportsSuv ? 'Open · SUV OK' : 'Open · Compact'}
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          <div className="mt-4 grid grid-cols-[56px_1fr] items-center gap-3 border-t-2 border-dashed border-slate-200 pt-3">
            <div className="text-right font-mono text-xs font-extrabold text-blue-700">BAY G</div>
            <div className="flex items-center justify-between rounded-xl bg-blue-50 px-4 py-2 text-xs font-semibold text-blue-800">
              <span>Ground Entry & Exit Loading Dock</span>
              <span className="font-mono text-[11px]">
                Carrier at L{lift.currentLevel === 0 ? 'G' : lift.currentLevel}
              </span>
            </div>
          </div>
        </section>

        {/* Right Inspector Drawer */}
        <aside className="lg:col-span-4">
          {selectedBay && (
            <div className="sticky top-24 space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs hc-card">
              <div className="flex items-start justify-between border-b border-slate-100 pb-4">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="font-mono text-2xl font-extrabold text-slate-900 hc-ink">
                      {selectedBay.id}
                    </h2>
                    <StatusBadge status={selectedBay.status} />
                  </div>
                  <p className="mt-1 text-xs text-slate-500">
                    Level {selectedBay.level} · Column {selectedBay.column}
                  </p>
                </div>
                {selectedBay.hasEvCharger && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-[10px] font-bold text-indigo-800">
                    <Zap className="h-3 w-3" /> EV Ready
                  </span>
                )}
              </div>

              {/* Physical Bay Limits */}
              <div className="grid grid-cols-3 gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3 text-center font-mono hc-subtle">
                <div>
                  <div className="text-[9px] uppercase text-slate-400">Height</div>
                  <div className="text-xs font-bold text-slate-900 hc-ink">{selectedBay.maxHeightM}m</div>
                </div>
                <div>
                  <div className="text-[9px] uppercase text-slate-400">Length</div>
                  <div className="text-xs font-bold text-slate-900 hc-ink">{selectedBay.maxLengthM}m</div>
                </div>
                <div>
                  <div className="text-[9px] uppercase text-slate-400">Weight</div>
                  <div className="text-xs font-bold text-slate-900 hc-ink">{selectedBay.maxWeightKg}kg</div>
                </div>
              </div>

              {/* OCCUPIED STATE */}
              {selectedBay.status === 'occupied' && selectedBay.vehicle && (
                <div className="space-y-4">
                  <div className="rounded-xl border border-slate-200 bg-slate-900 p-4 text-white">
                    <CarSilhouette type={selectedBay.vehicle.type} className="h-10 w-20" />
                    <div className="mt-2 font-mono text-lg font-extrabold tracking-wider">
                      {selectedBay.vehicle.plate}
                    </div>
                    <div className="mt-1 text-xs text-slate-300">
                      {selectedBay.vehicle.owner} · {VEHICLE_CATALOG[selectedBay.vehicle.type]?.name}
                    </div>
                    {selectedBay.vehicle.ticketId && (
                      <div className="mt-1 font-mono text-[10px] text-slate-400">
                        Ticket: {selectedBay.vehicle.ticketId}
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    disabled={emergencyLock || lift.running}
                    onClick={() => dispatchRetrieve(selectedBay.id)}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 py-3 text-xs font-extrabold text-white hover:bg-emerald-700 disabled:opacity-45"
                  >
                    <LogOut className="h-4 w-4" /> Retrieve to Ground Bay G
                  </button>

                  {isOperator && (
                    <div className="space-y-2 border-t border-slate-100 pt-4">
                      <label className="block text-xs font-bold text-slate-700 hc-text-muted">
                        Relocate Vehicle (Operator)
                      </label>
                      {compatibleMoveTargets.length === 0 ? (
                        <p className="text-xs text-slate-500">No compatible open bays available.</p>
                      ) : (
                        <div className="flex gap-2">
                          <select
                            value={moveTargetId}
                            onChange={(e) => setMoveTargetId(e.target.value)}
                            className="flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2 font-mono text-xs font-bold text-slate-900"
                          >
                            <option value="">Choose target bay...</option>
                            {compatibleMoveTargets.map((b) => (
                              <option key={b.id} value={b.id}>
                                {b.id} ({b.supportsSuv ? 'SUV' : 'Compact'}
                                {b.hasEvCharger ? ', EV' : ''})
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
                            className="inline-flex items-center gap-1 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-bold text-white hover:bg-slate-800 disabled:opacity-40"
                          >
                            <MoveRight className="h-4 w-4" /> Move
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* RESERVED STATE */}
              {selectedBay.status === 'reserved' && selectedBay.reservation && (
                <div className="space-y-3">
                  <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-amber-800">
                      <CalendarClock className="h-4 w-4" /> Reservation Hold
                    </div>
                    <div className="mt-2 font-mono text-lg font-extrabold text-slate-900">
                      {selectedBay.reservation.plate}
                    </div>
                    <div className="text-xs text-slate-600">
                      {selectedBay.reservation.owner} · {VEHICLE_CATALOG[selectedBay.reservation.type]?.name}
                    </div>
                    <div className="mt-1 font-mono text-[11px] font-semibold text-amber-800">
                      Window: {selectedBay.reservation.window}
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={emergencyLock || lift.running}
                    onClick={() => checkInReservation(selectedBay.id)}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-700 py-3 text-xs font-extrabold text-white hover:bg-blue-800 disabled:opacity-45"
                  >
                    <Play className="h-4 w-4" /> Check In Reserved Car Now
                  </button>

                  <button
                    type="button"
                    onClick={() => releaseReservation(selectedBay.id)}
                    className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
                  >
                    <X className="h-3.5 w-3.5" /> Release Reservation
                  </button>
                </div>
              )}

              {/* MAINTENANCE STATE */}
              {selectedBay.status === 'maintenance' && (
                <div className="space-y-3">
                  <div className="rounded-xl border border-slate-300 bg-slate-100 p-4 text-xs text-slate-700">
                    <div className="flex items-center gap-1.5 font-extrabold text-slate-900">
                      <Wrench className="h-4 w-4" /> Service Lock Active
                    </div>
                    <p className="mt-1">{selectedBay.note || 'Bay temporarily unavailable for parking.'}</p>
                  </div>
                  {isOperator && (
                    <button
                      type="button"
                      onClick={() => toggleMaintenance(selectedBay.id)}
                      className="w-full rounded-xl bg-emerald-600 py-2.5 text-xs font-extrabold text-white hover:bg-emerald-700"
                    >
                      Return Bay to Service
                    </button>
                  )}
                </div>
              )}

              {/* AVAILABLE STATE */}
              {selectedBay.status === 'available' && (
                <div className="space-y-4">
                  {isOperator ? (
                    <button
                      type="button"
                      onClick={() => toggleMaintenance(selectedBay.id)}
                      className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-slate-100 py-3 text-xs font-extrabold text-slate-800 hover:bg-slate-200"
                    >
                      <Wrench className="h-4 w-4" /> Lock for Maintenance
                    </button>
                  ) : (
                    <>
                      {/* Use in Check-In Flow */}
                      <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs hc-subtle">
                        <div className="flex items-center gap-1.5 font-bold text-slate-900 hc-ink">
                          <CheckCircle2
                            className={`h-4 w-4 ${draftCheck?.allowed ? 'text-emerald-600' : 'text-red-500'}`}
                          />
                          {draftCheck?.allowed
                            ? `Fits ${VEHICLE_CATALOG[checkClass].name}`
                            : draftCheck?.message}
                        </div>
                        <div className="mt-2.5 flex gap-2">
                          <button
                            type="button"
                            disabled={!draftCheck?.allowed}
                            onClick={() => {
                              const spec = VEHICLE_CATALOG[checkClass];
                              setDraft((prev) => ({
                                ...prev,
                                type: checkClass,
                                heightM: checkClass === prev.type ? prev.heightM : spec.heightM,
                                lengthM: checkClass === prev.type ? prev.lengthM : spec.lengthM,
                                weightKg: checkClass === prev.type ? prev.weightKg : spec.maxWeightKg ?? spec.weightKg,
                                preferredBayId: selectedBay.id,
                              }));
                              setView('checkin');
                            }}
                            className="flex flex-1 items-center justify-center gap-1 rounded-lg bg-blue-700 py-2 font-bold text-white hover:bg-blue-800 disabled:opacity-40"
                          >
                            Select Bay <ArrowRight className="h-3.5 w-3.5" />
                          </button>
                          {formatPlate(draft.plate).length >= 4 && draftCheck?.allowed && (
                            <button
                              type="button"
                              disabled={emergencyLock || lift.running}
                              onClick={() =>
                                dispatchPark({ ...draft, type: checkClass }, selectedBay.id)
                              }
                              className="rounded-lg bg-emerald-600 px-3 py-2 font-bold text-white hover:bg-emerald-700 disabled:opacity-40"
                            >
                              Park Now
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Advance Reservation Form */}
                      <form onSubmit={handleReserveSubmit} className="space-y-2.5 border-t border-slate-100 pt-4">
                        <h3 className="text-xs font-extrabold text-slate-900 hc-ink">
                          Reserve {selectedBay.id} for Later
                        </h3>
                        <input
                          type="text"
                          required
                          placeholder="Vehicle Plate (e.g., TN-07-KL-1122)"
                          value={resForm.plate}
                          onChange={(e) => setResForm((p) => ({ ...p, plate: formatPlate(e.target.value) }))}
                          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-xs font-bold uppercase text-slate-900"
                        />
                        <div className="grid grid-cols-2 gap-2">
                          <select
                            value={resForm.type}
                            onChange={(e) => setResForm((p) => ({ ...p, type: e.target.value }))}
                            className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs font-semibold text-slate-900"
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
                            className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs font-semibold text-slate-900"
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
                          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900"
                        />
                        <button
                          type="submit"
                          className="w-full rounded-xl bg-amber-500 py-2.5 text-xs font-extrabold text-slate-950 hover:bg-amber-400"
                        >
                          Hold Reservation on {selectedBay.id}
                        </button>
                      </form>
                    </>
                  )}
                </div>
              )}
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
