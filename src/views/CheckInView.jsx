import React, { useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Grid,
  Play,
  QrCode,
  Ruler,
  Scale,
  ShieldCheck,
  Sparkles,
  AlertCircle,
  Zap,
} from 'lucide-react';
import { useTower } from '../state/TowerStore';
import {
  VEHICLE_CATALOG,
  VEHICLE_LIST,
  chooseBestBay,
  evaluateBayCompatibility,
  formatCurrency,
  formatPlate,
} from '../core/towerRules';
import { QUICK_SAMPLE_VEHICLES } from '../core/seedTower';
import { CarSilhouette } from '../ui/CarSilhouette';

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

  const [bayGSafety, setBayGSafety] = useState({
    aligned: true,
    handbrake: true,
    exited: true,
  });
  const allSafe = bayGSafety.aligned && bayGSafety.handbrake && bayGSafety.exited;

  const isDriver = session.role === 'driver';
  const activeSpec = VEHICLE_CATALOG[draft.type] || VEHICLE_CATALOG.sedan;
  const dims = {
    heightM: Number(draft.heightM),
    lengthM: Number(draft.lengthM),
    weightKg: Number(draft.weightKg),
  };

  const compatibleBays = bays.filter((b) => evaluateBayCompatibility(b, draft.type, dims).allowed);
  const selectedBay = draft.preferredBayId
    ? bays.find((b) => b.id === draft.preferredBayId)
    : null;
  const autoBay = chooseBestBay(bays, draft.type, dims);
  const chosenBay = selectedBay && evaluateBayCompatibility(selectedBay, draft.type, dims).allowed ? selectedBay : autoBay;
  const chosenCheck = chosenBay
    ? evaluateBayCompatibility(chosenBay, draft.type, dims)
    : { allowed: false, message: 'No compatible bay available right now.' };

  const fitsCompact =
    draft.type !== 'suv' &&
    dims.heightM <= 1.65 &&
    dims.lengthM <= 5.1 &&
    dims.weightKg <= 1750;
  const fitsHeavy = dims.heightM <= 2.05 && dims.lengthM <= 5.1 && dims.weightKg <= 2500;

  const selectClass = (typeId) => {
    const spec = VEHICLE_CATALOG[typeId];
    setDraft((prev) => ({
      ...prev,
      type: typeId,
      heightM: spec.heightM,
      lengthM: spec.lengthM,
      weightKg: spec.weightKg,
      preferredBayId: null,
    }));
  };

  const applySample = (sample) => {
    const spec = VEHICLE_CATALOG[sample.type];
    setDraft({
      plate: sample.plate,
      owner: sample.owner,
      type: sample.type,
      heightM: spec.heightM,
      lengthM: spec.lengthM,
      weightKg: spec.weightKg,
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
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center hc-card">
        <h2 className="text-lg font-extrabold text-slate-900 hc-ink">Check-In is a Driver Kiosk flow</h2>
        <p className="mx-auto mt-2 max-w-md text-sm text-slate-500 hc-text-muted">
          Tower Operators manage lift movement, relocations, and bay maintenance. Switch to Driver Kiosk mode to park a new vehicle.
        </p>
        <button
          type="button"
          onClick={() => switchRole('driver')}
          className="mt-5 inline-flex items-center gap-2 rounded-xl bg-blue-700 px-5 py-2.5 text-sm font-bold text-white hover:bg-blue-800"
        >
          Switch to Driver Kiosk <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="grid gap-6 lg:grid-cols-12">
      {/* Left Configuration Column */}
      <div className="space-y-5 lg:col-span-8">
        {/* Latest Ticket Banner with QR */}
        {activeTicket && (
          <div className="flex items-center justify-between gap-4 rounded-2xl border-2 border-dashed border-emerald-300 bg-emerald-50/70 p-4 hc-card">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-xs font-extrabold text-emerald-800">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span className="truncate">
                  Stored {activeTicket.plate} → <span className="font-mono">{activeTicket.bayId}</span>
                </span>
              </div>
              <div className="mt-1 font-mono text-xs text-slate-700">
                Ticket <strong className="text-slate-900">{activeTicket.ticketId}</strong> · {activeTicket.issuedAt}
              </div>
              <button
                type="button"
                onClick={() => setActiveTicket(null)}
                className="mt-1.5 text-[11px] font-bold text-blue-700 underline"
              >
                Dismiss ticket
              </button>
            </div>
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white p-1 text-slate-900">
              <QrCode className="h-11 w-11" />
            </div>
          </div>
        )}

        {/* Step Progress Indicator */}
        <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-slate-200 bg-white px-5 py-3.5 text-xs font-semibold hc-card">
          {[
            { num: '1', label: 'Identity', done: formatPlate(draft.plate).length >= 4 },
            { num: '2', label: 'Class & Spec', done: true },
            { num: '3', label: 'Clearance Check', done: chosenCheck.allowed },
            { num: '4', label: 'Stack Dispatch', done: false },
          ].map((step, i) => (
            <React.Fragment key={step.num}>
              <div className="flex items-center gap-2">
                <span
                  className={`flex h-6 w-6 items-center justify-center rounded-full font-mono text-[11px] font-bold ${
                    step.done ? 'bg-emerald-600 text-white' : 'bg-slate-200 text-slate-600'
                  }`}
                >
                  {step.done ? '✓' : step.num}
                </span>
                <span className={step.done ? 'text-slate-900 hc-ink' : 'text-slate-500'}>{step.label}</span>
              </div>
              {i < 3 && <span className="hidden h-px w-6 bg-slate-200 sm:inline-block" />}
            </React.Fragment>
          ))}
        </div>

        {/* Step 1: Plate & Driver Info */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 hc-card">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-extrabold text-slate-900 hc-ink">1. Vehicle Identification</h2>
              <p className="text-xs text-slate-500 hc-text-muted">Enter registration plate or load a sample profile</p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {QUICK_SAMPLE_VEHICLES.map((s) => (
                <button
                  key={s.plate}
                  type="button"
                  onClick={() => applySample(s)}
                  className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 font-mono text-[10px] font-semibold text-slate-700 transition hover:border-blue-400 hover:bg-blue-50 hover:text-blue-700"
                >
                  <Sparkles className="h-2.5 w-2.5" />
                  {s.type.toUpperCase()} · {s.plate.slice(-4)}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="plate-input" className="block text-xs font-bold text-slate-700 hc-text-muted">
                License Plate *
              </label>
              <input
                id="plate-input"
                type="text"
                required
                value={draft.plate}
                onChange={(e) => setDraft((prev) => ({ ...prev, plate: formatPlate(e.target.value) }))}
                placeholder="TN-38-PR-5102"
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 font-mono text-base font-bold uppercase tracking-wider text-slate-900 placeholder:font-sans placeholder:font-normal placeholder:tracking-normal focus:border-blue-600 focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="owner-input" className="block text-xs font-bold text-slate-700 hc-text-muted">
                Driver Name <span className="font-normal text-slate-400">(optional)</span>
              </label>
              <input
                id="owner-input"
                type="text"
                value={draft.owner}
                onChange={(e) => setDraft((prev) => ({ ...prev, owner: e.target.value }))}
                placeholder="e.g., Pradeep K."
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm font-medium text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none"
              />
            </div>
          </div>
        </section>

        {/* Step 2: Vehicle Class Picker */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 hc-card">
          <h2 className="text-base font-extrabold text-slate-900 hc-ink">2. Vehicle Class & Tariff</h2>
          <p className="text-xs text-slate-500 hc-text-muted">
            Selecting a class loads default physical measurements and fee rates
          </p>

          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {VEHICLE_LIST.map((v) => {
              const selected = draft.type === v.id;
              return (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => selectClass(v.id)}
                  className={`flex flex-col items-start rounded-xl border-2 p-3.5 text-left transition ${
                    selected
                      ? 'border-blue-700 bg-blue-50/70 shadow-xs'
                      : 'border-slate-200 bg-white hover:border-slate-300 hc-subtle'
                  }`}
                >
                  <CarSilhouette type={v.id} className="h-9 w-full" />
                  <div className="mt-2 text-xs font-extrabold text-slate-900 hc-ink">{v.name}</div>
                  <div className="mt-0.5 text-[10px] text-slate-500">{v.tagline}</div>
                  <div className="mt-2 font-mono text-[11px] font-bold text-blue-700">
                    {formatCurrency(v.baseFee)} + {formatCurrency(v.hourlyRate)}/h
                  </div>
                  {v.evChargeFee > 0 && (
                    <span className="mt-1 inline-flex items-center gap-0.5 rounded bg-indigo-100 px-1.5 py-0.5 font-mono text-[9px] font-bold text-indigo-800">
                      <Zap className="h-2.5 w-2.5" />+{formatCurrency(v.evChargeFee)} charge
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Compatible Bays Quick-Pick Chips */}
          <div className="mt-5 border-t border-slate-100 pt-4">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-slate-700 hc-text-muted">
                Compatible Open Bays ({compatibleBays.length})
              </span>
              <span className={`font-bold ${compatibleBays.length > 0 ? 'text-emerald-700' : 'text-red-600'}`}>
                {compatibleBays.length > 0 ? 'Within Limits' : 'Exceeds Tower Limits'}
              </span>
            </div>
            {compatibleBays.length > 0 ? (
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {compatibleBays.map((bay) => {
                  const picked = chosenBay?.id === bay.id;
                  return (
                    <button
                      key={bay.id}
                      type="button"
                      onClick={() => setDraft((prev) => ({ ...prev, preferredBayId: bay.id }))}
                      className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 font-mono text-xs font-bold transition ${
                        picked
                          ? 'border-emerald-600 bg-emerald-600 text-white'
                          : 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:border-emerald-500'
                      }`}
                    >
                      {bay.id}
                      {bay.hasEvCharger && <Zap className="h-3 w-3" />}
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="mt-2 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>Vehicle dimensions exceed every open bay in the tower.</span>
              </div>
            )}
          </div>
        </section>

        {/* Step 4: Bay G Safety Checklist */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 hc-card">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-base font-extrabold text-slate-900 hc-ink">
              <ShieldCheck className="h-5 w-5 text-emerald-600" />
              4. Ground Bay G Safety Check
            </h2>
            <span className={`font-mono text-[11px] font-bold ${allSafe ? 'text-emerald-700' : 'text-amber-700'}`}>
              {allSafe ? '3/3 CONFIRMED' : 'REQUIRED'}
            </span>
          </div>
          <div className="mt-3 grid gap-2 sm:grid-cols-3">
            {[
              { key: 'aligned', label: 'Wheels aligned in Bay G' },
              { key: 'handbrake', label: 'Handbrake ON, engine OFF' },
              { key: 'exited', label: 'All passengers exited' },
            ].map((item) => (
              <label
                key={item.key}
                className={`flex cursor-pointer items-center gap-2.5 rounded-xl border p-3 text-xs font-semibold transition ${
                  bayGSafety[item.key]
                    ? 'border-emerald-200 bg-emerald-50/70 text-emerald-950'
                    : 'border-slate-200 bg-slate-50 text-slate-700'
                }`}
              >
                <input
                  type="checkbox"
                  checked={bayGSafety[item.key]}
                  onChange={(e) => setBayGSafety((prev) => ({ ...prev, [item.key]: e.target.checked }))}
                  className="h-4 w-4 rounded accent-blue-700"
                />
                <span>{item.label}</span>
              </label>
            ))}
          </div>
        </section>

        {/* Step 3: Dimensions Verification */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 hc-card">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-extrabold text-slate-900 hc-ink">3. Sensor Dimension Check</h2>
              <p className="text-xs text-slate-500 hc-text-muted">
                Adjust if your vehicle has roof racks, bull bars, or extra load
              </p>
            </div>
            <div className="flex gap-2">
              <span
                className={`rounded-full px-2.5 py-1 font-mono text-[10px] font-bold ${
                  fitsCompact ? 'bg-emerald-50 text-emerald-800' : 'bg-slate-100 text-slate-400 line-through'
                }`}
              >
                L4–L6 Compact
              </span>
              <span
                className={`rounded-full px-2.5 py-1 font-mono text-[10px] font-bold ${
                  fitsHeavy ? 'bg-emerald-50 text-emerald-800' : 'bg-red-100 text-red-700'
                }`}
              >
                L1–L3 Heavy
              </span>
            </div>
          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-3">
            {[
              {
                key: 'heightM',
                label: 'Height (m)',
                icon: Ruler,
                min: 1.2,
                max: 2.3,
                step: 0.01,
                cap: 2.05,
                unit: 'm',
              },
              {
                key: 'lengthM',
                label: 'Length (m)',
                icon: Ruler,
                min: 3.0,
                max: 5.5,
                step: 0.01,
                cap: 5.1,
                unit: 'm',
              },
              {
                key: 'weightKg',
                label: 'Weight (kg)',
                icon: Scale,
                min: 800,
                max: 2800,
                step: 10,
                cap: 2500,
                unit: 'kg',
              },
            ].map((field) => {
              const val = Number(draft[field.key]);
              const pct = Math.min(100, Math.round((val / field.cap) * 100));
              const over = val > field.cap;
              const Icon = field.icon;
              return (
                <div
                  key={field.key}
                  className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 hc-subtle"
                >
                  <label className="flex items-center justify-between text-xs font-bold text-slate-700 hc-text-muted">
                    <span className="flex items-center gap-1">
                      <Icon className="h-3.5 w-3.5 text-slate-400" />
                      {field.label}
                    </span>
                    <span className="font-mono text-[10px] text-slate-400">
                      Max {field.cap}
                      {field.unit}
                    </span>
                  </label>
                  <input
                    type="number"
                    step={field.step}
                    min={field.min}
                    max={field.max}
                    value={draft[field.key]}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        [field.key]: e.target.value,
                        preferredBayId: null,
                      }))
                    }
                    className="mt-2 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-sm font-bold text-slate-900"
                  />
                  <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                    <div
                      className={`h-full rounded-full transition-all ${
                        over ? 'bg-red-600' : pct > 85 ? 'bg-amber-500' : 'bg-blue-600'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          {/* Compatible Bays Quick-Pick Chips */}
          <div className="mt-5 border-t border-slate-100 pt-4">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-slate-700 hc-text-muted">
                Compatible Open Bays ({compatibleBays.length})
              </span>
              <span className={`font-bold ${compatibleBays.length > 0 ? 'text-emerald-700' : 'text-red-600'}`}>
                {compatibleBays.length > 0 ? 'Within Limits' : 'Exceeds Tower Limits'}
              </span>
            </div>
            {compatibleBays.length > 0 ? (
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {compatibleBays.map((bay) => {
                  const picked = chosenBay?.id === bay.id;
                  return (
                    <button
                      key={bay.id}
                      type="button"
                      onClick={() => setDraft((prev) => ({ ...prev, preferredBayId: bay.id }))}
                      className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 font-mono text-xs font-bold transition ${
                        picked
                          ? 'border-emerald-600 bg-emerald-600 text-white'
                          : 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:border-emerald-500'
                      }`}
                    >
                      {bay.id}
                      {bay.hasEvCharger && <Zap className="h-3 w-3" />}
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="mt-2 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>Vehicle dimensions exceed every open bay in the tower.</span>
              </div>
            )}
          </div>
        </section>

        {/* Step 4: Bay G Safety Checklist */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 hc-card">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-base font-extrabold text-slate-900 hc-ink">
              <ShieldCheck className="h-5 w-5 text-emerald-600" />
              4. Ground Bay G Safety Check
            </h2>
            <span className={`font-mono text-[11px] font-bold ${allSafe ? 'text-emerald-700' : 'text-amber-700'}`}>
              {allSafe ? '3/3 CONFIRMED' : 'REQUIRED'}
            </span>
          </div>
          <div className="mt-3 grid gap-2 sm:grid-cols-3">
            {[
              { key: 'aligned', label: 'Wheels aligned in Bay G' },
              { key: 'handbrake', label: 'Handbrake ON, engine OFF' },
              { key: 'exited', label: 'All passengers exited' },
            ].map((item) => (
              <label
                key={item.key}
                className={`flex cursor-pointer items-center gap-2.5 rounded-xl border p-3 text-xs font-semibold transition ${
                  bayGSafety[item.key]
                    ? 'border-emerald-200 bg-emerald-50/70 text-emerald-950'
                    : 'border-slate-200 bg-slate-50 text-slate-700'
                }`}
              >
                <input
                  type="checkbox"
                  checked={bayGSafety[item.key]}
                  onChange={(e) => setBayGSafety((prev) => ({ ...prev, [item.key]: e.target.checked }))}
                  className="h-4 w-4 rounded accent-blue-700"
                />
                <span>{item.label}</span>
              </label>
            ))}
          </div>
        </section>
      </div>

      {/* Right Summary & Dispatch Card */}
      <aside className="lg:col-span-4">
        <div className="sticky top-24 space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs hc-card">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Assignment Preview
            </span>
            {draft.preferredBayId ? (
              <button
                type="button"
                onClick={() => setDraft((prev) => ({ ...prev, preferredBayId: null }))}
                className="text-[11px] font-bold text-blue-700 hover:underline"
              >
                Use Auto-Best
              </button>
            ) : (
              <span className="rounded bg-blue-50 px-2 py-0.5 font-mono text-[10px] font-bold text-blue-700">
                AUTO-OPTIMAL
              </span>
            )}
          </div>

          <div className="blueprint-grid rounded-xl border border-slate-200 p-4 text-center hc-subtle">
            <CarSilhouette type={draft.type} className="mx-auto h-12 w-28" />
            <div className="mt-2 font-mono text-lg font-extrabold tracking-widest text-slate-900 hc-ink">
              {draft.plate || 'PLATE PENDING'}
            </div>
            <div className="text-xs text-slate-500">{activeSpec.name}</div>
          </div>

          {/* Assigned Bay Result */}
          <div
            className={`rounded-xl border p-4 ${
              chosenCheck.allowed
                ? 'border-emerald-200 bg-emerald-50/70'
                : 'border-red-200 bg-red-50'
            }`}
          >
            <div className="flex items-start gap-2.5">
              {chosenCheck.allowed ? (
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" />
              ) : (
                <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
              )}
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xl font-extrabold text-slate-900">
                    {chosenBay ? chosenBay.id : 'NONE'}
                  </span>
                  {chosenBay?.hasEvCharger && (
                    <span className="inline-flex items-center gap-0.5 rounded bg-indigo-100 px-1.5 py-0.5 font-mono text-[9px] font-bold text-indigo-800">
                      <Zap className="h-2.5 w-2.5" /> EV
                    </span>
                  )}
                </div>
                <p className="mt-0.5 text-xs font-medium text-slate-700">
                  {chosenCheck.allowed
                    ? `${chosenBay.supportsSuv ? 'Heavy/SUV bay' : 'Compact bay'} · Max ${chosenBay.maxHeightM}m / ${chosenBay.maxWeightKg}kg`
                    : chosenCheck.message}
                </p>
              </div>
            </div>
          </div>

          {/* Fare Preview */}
          <div className="space-y-1.5 border-t border-slate-100 pt-3 text-xs">
            <div className="flex justify-between">
              <span className="text-slate-500">First hour base</span>
              <span className="font-mono font-bold text-slate-900 hc-ink">{formatCurrency(activeSpec.baseFee)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Additional hour</span>
              <span className="font-mono font-bold text-slate-900 hc-ink">{formatCurrency(activeSpec.hourlyRate)}/h</span>
            </div>
            {activeSpec.evChargeFee > 0 && (
              <div className="flex justify-between">
                <span className="text-slate-500">EV fast-charge fee</span>
                <span className="font-mono font-bold text-indigo-700">{formatCurrency(activeSpec.evChargeFee)}</span>
              </div>
            )}
            <div className="flex justify-between text-[11px] text-slate-400">
              <span>Taxes</span>
              <span>18% GST at checkout</span>
            </div>
          </div>

          <button
            type="submit"
            disabled={!chosenCheck.allowed || !allSafe || formatPlate(draft.plate).length < 4 || emergencyLock || lift.running}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-700 py-3.5 text-sm font-extrabold text-white shadow-sm transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-45"
          >
            <Play className="h-4 w-4" />
            {emergencyLock
              ? 'Tower E-Stop Locked'
              : lift.running
                ? 'Carrier Busy...'
                : !allSafe
                  ? 'Confirm Safety Checks'
                  : chosenBay
                    ? `Stack into ${chosenBay.id}`
                    : 'No Compatible Bay'}
          </button>

          <button
            type="button"
            onClick={() => setView('bays')}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white py-2.5 text-xs font-bold text-slate-700 transition hover:border-blue-400 hover:text-blue-700"
          >
            <Grid className="h-3.5 w-3.5" /> Pick Specific Bay on Matrix
          </button>
        </div>
      </aside>
    </form>
  );
}
