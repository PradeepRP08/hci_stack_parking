import React, { useState } from 'react';
import { AlertCircle, ArrowRight, CheckCircle2, Clock, Play, QrCode, ShieldCheck, Sparkles, Zap } from 'lucide-react';
import { useTower } from '../state/TowerStore';
import {
  VEHICLE_CATALOG,
  VEHICLE_LIST,
  chooseBestBay,
  estimateParkingCost,
  evaluateBayCompatibility,
  formatCurrency,
  formatPlate,
} from '../core/towerRules';
import { QUICK_SAMPLE_VEHICLES } from '../core/seedTower';
import { CarSilhouette } from '../ui/CarSilhouette';

function ToggleSwitch({ checked, onChange, label }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="btn-ghost flex w-full items-center justify-between gap-3 rounded-xl px-4 py-3 text-left"
    >
      <span className="text-[13px] font-medium ink-1">{label}</span>
      <span
        className={`relative h-5 w-9 shrink-0 rounded-full transition ${
          checked ? 'bg-emerald-500' : 'bg-slate-400/40'
        }`}
      >
        <span
          className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all ${
            checked ? 'left-[18px]' : 'left-0.5'
          }`}
        />
      </span>
    </button>
  );
}

export default function CheckInView() {
  const {
    session,
    switchRole,
    bays,
    draft,
    setDraft,
    activeTicket,
    setActiveTicket,
    setView,
    dispatchPark,
    emergencyLock,
    lift,
  } = useTower();

  const [safety, setSafety] = useState({ aligned: true, handbrake: true, exited: true });
  const [estHours, setEstHours] = useState(1);
  const allSafe = safety.aligned && safety.handbrake && safety.exited;
  const est = estimateParkingCost(draft.type, estHours);

  const isDriver = session.role === 'driver';
  const spec = VEHICLE_CATALOG[draft.type] || VEHICLE_CATALOG.sedan;
  const dims = {
    heightM: Number(draft.heightM),
    lengthM: Number(draft.lengthM),
    weightKg: Number(draft.weightKg),
  };

  const compatibleBays = bays.filter((b) => evaluateBayCompatibility(b, draft.type, dims).allowed);
  const selectedBay = draft.preferredBayId ? bays.find((b) => b.id === draft.preferredBayId) : null;
  const autoBay = chooseBestBay(bays, draft.type, dims);
  const chosenBay =
    selectedBay && evaluateBayCompatibility(selectedBay, draft.type, dims).allowed
      ? selectedBay
      : autoBay;
  const chosenCheck = chosenBay
    ? evaluateBayCompatibility(chosenBay, draft.type, dims)
    : { allowed: false, message: 'No open bay meets these dimensions.' };

  const fitsCompact =
    draft.type !== 'suv' && dims.heightM <= 1.65 && dims.lengthM <= 5.1 && dims.weightKg <= 1750;
  const fitsHeavy = dims.heightM <= 2.05 && dims.lengthM <= 5.1 && dims.weightKg <= 2500;

  const selectClass = (typeId) => {
    const s = VEHICLE_CATALOG[typeId];
    setDraft((prev) => ({
      ...prev,
      type: typeId,
      heightM: s.heightM,
      lengthM: s.lengthM,
      weightKg: s.weightKg,
      preferredBayId: null,
    }));
  };

  const applySample = (sample) => {
    const s = VEHICLE_CATALOG[sample.type];
    setDraft({
      plate: sample.plate,
      owner: sample.owner,
      type: sample.type,
      heightM: s.heightM,
      lengthM: s.lengthM,
      weightKg: s.weightKg,
      preferredBayId: null,
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!allSafe) return;
    dispatchPark(draft, chosenBay?.id || null);
  };

  if (!isDriver) {
    return (
      <div className="glass-panel rounded-3xl p-12 text-center">
        <h2 className="text-xl font-semibold ink-1">Check-In belongs to Driver</h2>
        <p className="mx-auto mt-2 max-w-md text-sm ink-muted">
          Switch to Driver mode to register an incoming vehicle and dispatch it to a bay.
        </p>
        <button
          type="button"
          onClick={() => switchRole('driver')}
          className="cta-solid mt-6 inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold"
        >
          Switch to Driver <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="font-mono text-xs uppercase tracking-[0.18em] ink-muted">Entry Studio</span>
          <h1 className="mt-1 text-3xl sm:text-4xl font-semibold tracking-tight ink-1">
            Vehicle Check-In
          </h1>
        </div>
        <span className="state-open rounded-full border px-3.5 py-1.5 font-mono text-xs font-medium tabular">
          {compatibleBays.length} COMPATIBLE BAYS
        </span>
      </div>

      {activeTicket && (
        <div className="glass-panel pass-shimmer flex items-center justify-between gap-4 rounded-2xl p-4" style={{ borderColor: 'var(--open-border)' }}>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-sm font-semibold txt-open">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              Stored {activeTicket.plate} → <span className="font-mono">{activeTicket.bayId}</span>
            </div>
            <div className="mt-1 font-mono text-xs ink-muted">
              Ticket {activeTicket.ticketId} · {activeTicket.issuedAt}
            </div>
            <button
              type="button"
              onClick={() => setActiveTicket(null)}
              className="mt-1 text-xs txt-occ underline"
            >
              Clear ticket
            </button>
          </div>
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white p-1.5 text-[#0f172a]">
            <QrCode className="h-11 w-11" />
          </div>
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-12 items-stretch">
        <div className="flex flex-col gap-5 lg:col-span-7">
          <section className="glass-panel rounded-3xl p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-semibold ink-1">1. Vehicle Identity</h2>
              <div className="flex flex-wrap gap-1.5">
                {QUICK_SAMPLE_VEHICLES.map((s) => (
                  <button
                    key={s.plate}
                    type="button"
                    onClick={() => applySample(s)}
                    className="btn-ghost inline-flex items-center gap-1 rounded-full px-3 py-1 font-mono text-[11px]"
                  >
                    <Sparkles className="h-3 w-3 txt-occ" />
                    {s.type.toUpperCase()} {s.plate.slice(-4)}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="plate-input" className="block font-mono text-xs uppercase tracking-wider ink-muted">
                  Registration Plate *
                </label>
                <input
                  id="plate-input"
                  type="text"
                  required
                  value={draft.plate}
                  onChange={(e) => setDraft((prev) => ({ ...prev, plate: formatPlate(e.target.value) }))}
                  placeholder="TN-38-PR-5102"
                  className="glass-inset mt-2 w-full rounded-xl px-4 py-3 font-mono text-lg font-semibold uppercase tracking-widest placeholder:font-sans placeholder:text-sm placeholder:tracking-normal focus:border-[#4c7eff] focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="owner-input" className="block font-mono text-xs uppercase tracking-wider ink-muted">
                  Driver Name <span className="normal-case opacity-70">(optional)</span>
                </label>
                <input
                  id="owner-input"
                  type="text"
                  value={draft.owner}
                  onChange={(e) => setDraft((prev) => ({ ...prev, owner: e.target.value }))}
                  placeholder="e.g. Pradeep K."
                  className="glass-inset mt-2 w-full rounded-xl px-4 py-3 text-[15px] focus:border-[#4c7eff] focus:outline-none"
                />
              </div>
            </div>
          </section>

          <section className="glass-panel rounded-3xl p-6 space-y-4">
            <h2 className="text-base font-semibold ink-1">2. Vehicle Class &amp; Tariff</h2>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {VEHICLE_LIST.map((v) => {
                const active = draft.type === v.id;
                return (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => selectClass(v.id)}
                    className={`flex flex-col items-start rounded-2xl border p-3.5 text-left transition ${
                      active
                        ? 'state-occupied shadow-[0_0_24px_-10px_rgba(76,126,255,0.65)]'
                        : 'btn-ghost'
                    }`}
                  >
                    <CarSilhouette type={v.id} className="h-9 w-full" />
                    <div className="mt-2.5 text-sm font-semibold ink-1">{v.name}</div>
                    <div className="mt-0.5 font-mono text-[11px] ink-muted tabular">
                      {formatCurrency(v.baseFee)} + {formatCurrency(v.hourlyRate)}/h
                    </div>
                    {v.evChargeFee > 0 && (
                      <span className="state-ev mt-1.5 inline-flex items-center gap-0.5 rounded-full border px-2 py-0.5 font-mono text-[11px]">
                        <Zap className="h-3 w-3" /> +{formatCurrency(v.evChargeFee)}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </section>

          <section className="glass-panel flex-1 rounded-3xl p-6 flex flex-col justify-between gap-5">
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base font-semibold ink-1">3. Clearance Dimensions</h2>
                <div className="flex gap-2 font-mono text-[11px]">
                  <span
                    className={`rounded-full border px-2.5 py-0.5 ${
                      fitsCompact ? 'state-open' : 'state-locked line-through opacity-60'
                    }`}
                  >
                    L4–L6 Compact
                  </span>
                  <span
                    className={`rounded-full border px-2.5 py-0.5 ${
                      fitsHeavy ? 'state-open' : 'state-danger'
                    }`}
                  >
                    L1–L3 Heavy
                  </span>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-3 tabular">
                {[
                  { key: 'heightM', label: 'Height', unit: 'm', min: 1.2, max: 2.3, step: 0.01, cap: 2.05 },
                  { key: 'lengthM', label: 'Length', unit: 'm', min: 3.0, max: 5.5, step: 0.01, cap: 5.1 },
                  { key: 'weightKg', label: 'Weight', unit: 'kg', min: 800, max: 2800, step: 10, cap: 2500 },
                ].map((f) => {
                  const val = Number(draft[f.key]);
                  const over = val > f.cap;
                  return (
                    <div key={f.key} className="glass-inset rounded-2xl p-4 space-y-2.5">
                      <div className="flex items-center justify-between font-mono text-[11px] uppercase">
                        <span className="ink-muted">{f.label}</span>
                        <span className={over ? 'txt-danger font-semibold' : 'ink-dim'}>MAX {f.cap}{f.unit}</span>
                      </div>
                      <div className="flex items-baseline gap-1 font-mono">
                        <span className={`text-2xl font-semibold ${over ? 'txt-danger' : 'ink-1'}`}>
                          {f.unit === 'm' ? val.toFixed(2) : Math.round(val)}
                        </span>
                        <span className="text-xs ink-muted">{f.unit}</span>
                      </div>
                      <input
                        type="range"
                        min={f.min}
                        max={f.max}
                        step={f.step}
                        value={val}
                        onChange={(e) =>
                          setDraft((prev) => ({
                            ...prev,
                            [f.key]: Number(e.target.value),
                            preferredBayId: null,
                          }))
                        }
                        className="cockpit-slider w-full"
                      />
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="hairline-t pt-4">
              <div className="flex items-center justify-between text-sm mb-2.5">
                <span className="ink-muted">Compatible Open Bays ({compatibleBays.length})</span>
                <span className={`font-mono text-xs font-medium ${compatibleBays.length > 0 ? 'txt-open' : 'txt-danger'}`}>
                  {compatibleBays.length > 0 ? 'Within limits' : 'Exceeds tower cap'}
                </span>
              </div>
              {compatibleBays.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {compatibleBays.map((bay) => {
                    const picked = chosenBay?.id === bay.id;
                    return (
                      <button
                        key={bay.id}
                        type="button"
                        onClick={() => setDraft((prev) => ({ ...prev, preferredBayId: bay.id }))}
                        className={`inline-flex items-center gap-1 rounded-xl border px-3 py-1.5 font-mono text-xs font-semibold transition ${
                          picked
                            ? 'border-[#4c7eff] bg-[#4c7eff] text-white shadow-[0_0_16px_-4px_#4c7eff]'
                            : 'btn-ghost'
                        }`}
                      >
                        {bay.id}
                        {bay.hasEvCharger && <Zap className={`h-3 w-3 ${picked ? 'text-sky-200' : 'txt-ev'}`} />}
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="state-danger flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-sm">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>Dimensions exceed every open bay. Adjust values or contact operator.</span>
                </div>
              )}
            </div>
          </section>
        </div>

        <aside className="lg:col-span-5">
          <div className="glass-panel pass-shimmer flex h-full flex-col justify-between gap-5 rounded-3xl p-6">
            <div className="space-y-5">
              <div className="flex items-center justify-between font-mono text-xs uppercase tracking-[0.16em] ink-muted">
                <span>Stack Pass</span>
                {draft.preferredBayId ? (
                  <button
                    type="button"
                    onClick={() => setDraft((prev) => ({ ...prev, preferredBayId: null }))}
                    className="txt-occ underline"
                  >
                    Auto-best
                  </button>
                ) : (
                  <span className="txt-open font-medium">Auto-optimal</span>
                )}
              </div>

              <div className="glass-inset rounded-2xl py-6 px-4 text-center">
                <CarSilhouette type={draft.type} className="mx-auto h-12 w-32" />
                <div className="mt-3 font-mono text-2xl font-semibold tracking-[0.12em] ink-1">
                  {draft.plate || 'NO PLATE'}
                </div>
                <div className="mt-0.5 text-sm ink-muted">{spec.name}</div>
              </div>

              <div className={`rounded-2xl border p-4 ${chosenCheck.allowed ? 'state-open' : 'state-danger'}`}>
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs uppercase tracking-wider">Target Bay</span>
                  <span className="font-mono text-2xl font-semibold ink-1">
                    {chosenBay ? chosenBay.id : '—'}
                  </span>
                </div>
                <p className="mt-1 text-xs opacity-90">
                  {chosenCheck.allowed
                    ? `${chosenBay.supportsSuv ? 'Heavy / SUV' : 'Compact'} · Max ${chosenBay.maxHeightM}m / ${chosenBay.maxWeightKg}kg`
                    : chosenCheck.message}
                </p>
              </div>

              <div className="hairline-t space-y-2.5 pt-4 font-mono text-sm tabular">
                <div className="flex items-center justify-between gap-2 pb-1">
                  <span className="inline-flex items-center gap-1.5 text-xs uppercase tracking-wider ink-muted">
                    <Clock className="h-3.5 w-3.5 txt-occ" /> Est. Stay
                  </span>
                  <div className="flex gap-1">
                    {[1, 2, 3, 5, 8].map((hr) => (
                      <button
                        key={hr}
                        type="button"
                        onClick={() => setEstHours(hr)}
                        className={`rounded-lg border px-2 py-0.5 text-xs font-semibold transition ${
                          estHours === hr ? 'state-occupied' : 'btn-ghost'
                        }`}
                      >
                        {hr}h
                      </button>
                    ))}
                  </div>
                </div>
                <div className="flex justify-between ink-muted">
                  <span>1st hour base</span>
                  <span className="ink-1 font-medium">{formatCurrency(est.baseFee)}</span>
                </div>
                <div className="flex justify-between ink-muted">
                  <span>Extra ({Math.max(0, est.billableHours - 1)}h × {formatCurrency(spec.hourlyRate)})</span>
                  <span className="ink-1 font-medium">{formatCurrency(est.extraTimeFee)}</span>
                </div>
                {est.evFee > 0 && (
                  <div className="flex justify-between txt-ev font-medium">
                    <span>EV fast charge</span>
                    <span>{formatCurrency(est.evFee)}</span>
                  </div>
                )}
                <div className="flex justify-between ink-muted">
                  <span>GST (18%)</span>
                  <span className="ink-1 font-medium">{formatCurrency(est.gst)}</span>
                </div>
                <div className="hairline-t flex items-baseline justify-between pt-2.5">
                  <span className="text-xs uppercase ink-muted">Est. Total ({estHours}h)</span>
                  <span className="text-xl font-semibold txt-open">{formatCurrency(est.total)}</span>
                </div>
                <p className="font-sans text-[11px] ink-dim">
                  Live timer starts automatically when parked in tower.
                </p>
              </div>
            </div>

            <div className="hairline-t space-y-3 pt-4">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-sm font-semibold ink-1">
                  <ShieldCheck className="h-4 w-4 txt-open" />
                  Dock G Safety Check
                </span>
                <span className={`font-mono text-xs font-medium ${allSafe ? 'txt-open' : 'txt-res'}`}>
                  {allSafe ? '3/3 READY' : 'CONFIRM ALL'}
                </span>
              </div>
              <div className="space-y-2">
                <ToggleSwitch
                  checked={safety.aligned}
                  onChange={(v) => setSafety((s) => ({ ...s, aligned: v }))}
                  label="Wheels aligned in Dock G"
                />
                <ToggleSwitch
                  checked={safety.handbrake}
                  onChange={(v) => setSafety((s) => ({ ...s, handbrake: v }))}
                  label="Handbrake ON, engine OFF"
                />
                <ToggleSwitch
                  checked={safety.exited}
                  onChange={(v) => setSafety((s) => ({ ...s, exited: v }))}
                  label="Passengers exited cabin"
                />
              </div>

              <button
                type="submit"
                disabled={!chosenCheck.allowed || !allSafe || formatPlate(draft.plate).length < 4 || emergencyLock || lift.running}
                className="cta-solid mt-2 flex w-full items-center justify-center gap-2 rounded-xl py-3.5 text-[15px] font-semibold disabled:cursor-not-allowed disabled:opacity-35"
              >
                <Play className="h-4 w-4" />
                {emergencyLock
                  ? 'Tower Locked'
                  : lift.running
                    ? 'Carrier Busy...'
                    : !allSafe
                      ? 'Confirm Safety Toggles'
                      : chosenBay
                        ? `Stack into ${chosenBay.id}`
                        : 'No Bay Available'}
              </button>

              <button
                type="button"
                onClick={() => setView('bays')}
                className="btn-ghost w-full rounded-xl py-2.5 text-sm font-medium"
              >
                Pick Manually on Bay Matrix
              </button>
            </div>
          </div>
        </aside>
      </div>
    </form>
  );
}
