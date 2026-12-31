import React, { useState } from 'react';
import {
  ArrowRight,
  Building2,
  CarFront,
  MousePointerClick,
  ShieldCheck,
  Volume2,
  Zap,
  Ruler,
  Wrench,
} from 'lucide-react';
import { useTower } from '../state/TowerStore';
import { BAY_COLUMNS, TOWER_LEVELS } from '../core/towerRules';

export default function PortalView() {
  const { enterAs, bays, metrics, voiceOn, setVoiceOn, largeTargets, setLargeTargets } = useTower();
  const [nameInput, setNameInput] = useState('');

  const bayMap = new Map(bays.map((b) => [b.id, b]));

  return (
    <div className="min-h-screen w-full lg:grid lg:grid-cols-12">
      {/* Left Architectural Elevation Preview */}
      <section className="blueprint-grid relative flex flex-col justify-between border-b border-slate-200 p-6 sm:p-10 lg:col-span-7 lg:border-b-0 lg:border-r lg:p-12 hc-card">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-700 text-white shadow-sm">
              <Building2 className="h-6 w-6" />
            </div>
            <div>
              <div className="text-lg font-extrabold tracking-tight text-slate-900 hc-ink">SkyBay</div>
              <div className="text-xs font-medium text-slate-500 hc-text-muted">
                Automated Vertical Parking System
              </div>
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 font-mono text-xs font-semibold text-emerald-800">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            {metrics.open} / {metrics.total} BAYS OPEN
          </span>
        </div>

        {/* Schematic Mini-Elevation of the 6-Level Tower */}
        <div className="my-8 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6 hc-subtle">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <div className="font-mono text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Live Cross-Section · Tower A1
              </div>
              <div className="text-sm font-bold text-slate-900 hc-ink">
                6 Stacked Levels · 3 Columns (A–C)
              </div>
            </div>
            <div className="flex flex-wrap gap-2 text-[10px] font-semibold text-slate-500">
              <span className="flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-sm bg-emerald-500" /> Open
              </span>
              <span className="flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-sm bg-slate-900" /> Occupied
              </span>
              <span className="flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-sm bg-amber-400" /> Reserved
              </span>
            </div>
          </div>

          <div className="space-y-2">
            {TOWER_LEVELS.map((lvl) => (
              <div key={lvl} className="grid grid-cols-[54px_1fr] items-center gap-3">
                <div className="text-right font-mono text-[11px] font-bold text-slate-500">
                  L{lvl}{' '}
                  <span className="block text-[9px] font-medium text-slate-400">
                    {lvl <= 3 ? '2.05m' : '1.65m'}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {BAY_COLUMNS.map((col) => {
                    const bay = bayMap.get(`L${lvl}-${col}`);
                    const tone =
                      bay?.status === 'occupied'
                        ? 'bg-slate-900 text-white border-slate-900'
                        : bay?.status === 'reserved'
                          ? 'bg-amber-50 text-amber-800 border-amber-300'
                          : bay?.status === 'maintenance'
                            ? 'hatch-maintenance text-slate-500 border-slate-300'
                            : 'bg-emerald-50 text-emerald-800 border-emerald-200';
                    return (
                      <div
                        key={col}
                        className={`flex items-center justify-between rounded-lg border px-2.5 py-2 font-mono text-[11px] font-bold ${tone}`}
                      >
                        <span>{bay?.id}</span>
                        <span className="flex items-center gap-1">
                          {bay?.hasEvCharger && (
                            <Zap className="h-3 w-3 text-indigo-500" aria-label="EV charger" />
                          )}
                          <span className="text-[9px] uppercase opacity-75">
                            {bay?.status === 'maintenance'
                              ? 'FIX'
                              : bay?.status === 'occupied'
                                ? 'CAR'
                                : bay?.status === 'reserved'
                                  ? 'RSV'
                                  : 'OK'}
                          </span>
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          <div className="mt-3 grid grid-cols-[54px_1fr] items-center gap-3 border-t-2 border-dashed border-slate-200 pt-3">
            <div className="text-right font-mono text-[11px] font-bold text-blue-700">BAY G</div>
            <div className="flex items-center justify-between rounded-lg bg-blue-50 px-3 py-1.5 font-mono text-[11px] font-semibold text-blue-800">
              <span>Ground Entry / Retrieval Dock</span>
              <span>Carrier Ready</span>
            </div>
          </div>
        </div>

        {/* Tower specification footer strip */}
        <div className="grid grid-cols-3 gap-4 border-t border-slate-200 pt-5 text-xs">
          <div className="flex items-start gap-2">
            <Ruler className="mt-0.5 h-4 w-4 shrink-0 text-blue-700" />
            <div>
              <div className="font-bold text-slate-900 hc-ink">Auto Clearance</div>
              <div className="text-slate-500 hc-text-muted">L1–L3 SUV · L4–L6 Compact</div>
            </div>
          </div>
          <div className="flex items-start gap-2">
            <Zap className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600" />
            <div>
              <div className="font-bold text-slate-900 hc-ink">EV Priority</div>
              <div className="text-slate-500 hc-text-muted">Fast chargers on L1C–L3C</div>
            </div>
          </div>
          <div className="flex items-start gap-2">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
            <div>
              <div className="font-bold text-slate-900 hc-ink">Fail-Safe Lock</div>
              <div className="text-slate-500 hc-text-muted">Single-tap E-Stop & recovery</div>
            </div>
          </div>
        </div>
      </section>

      {/* Right Role Selection Portal */}
      <section className="flex flex-col justify-center bg-white p-6 sm:p-10 lg:col-span-5 lg:p-14 hc-card">
        <div className="mx-auto w-full max-w-md">
          <span className="inline-block rounded-md bg-blue-50 px-2.5 py-1 font-mono text-[11px] font-bold uppercase tracking-wider text-blue-700">
            Select Station Mode
          </span>
          <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900 hc-ink">
            Smart stacking, zero guesswork.
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-600 hc-text-muted">
            Choose whether you are parking or retrieving a vehicle at the kiosk, or supervising tower machinery from the operator desk.
          </p>

          <div className="mt-7">
            <label htmlFor="visitor-name" className="block text-xs font-bold text-slate-700 hc-text-muted">
              Display name <span className="font-normal text-slate-400">(optional)</span>
            </label>
            <input
              id="visitor-name"
              type="text"
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              placeholder="e.g., Pradeep K."
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus:outline-none"
            />
          </div>

          <div className="mt-6 grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setLargeTargets((v) => !v)}
              className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-bold transition ${
                largeTargets
                  ? 'border-amber-400 bg-amber-100 text-amber-950'
                  : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300'
              }`}
            >
              <MousePointerClick className="h-4 w-4 shrink-0" />
              Easy Touch
            </button>
            <button
              type="button"
              onClick={() => setVoiceOn((v) => !v)}
              className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-bold transition ${
                voiceOn
                  ? 'border-blue-400 bg-blue-50 text-blue-800'
                  : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300'
              }`}
            >
              <Volume2 className="h-4 w-4 shrink-0" />
              Voice Alerts
            </button>
          </div>

          <div className="mt-4 space-y-3">
            <button
              type="button"
              onClick={() => enterAs('driver', nameInput)}
              className="group flex w-full items-center justify-between rounded-2xl border-2 border-blue-700 bg-blue-700 p-5 text-left text-white shadow-sm transition hover:bg-blue-800"
            >
              <div className="flex items-start gap-4">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/15">
                  <CarFront className="h-6 w-6" />
                </div>
                <div>
                  <div className="text-base font-extrabold">Driver Kiosk</div>
                  <p className="mt-0.5 text-xs text-blue-100">
                    Check in cars, reserve open bays, retrieve vehicles & settle exit invoices.
                  </p>
                </div>
              </div>
              <ArrowRight className="h-5 w-5 shrink-0 transition group-hover:translate-x-1" />
            </button>

            <button
              type="button"
              onClick={() => enterAs('operator', nameInput)}
              className="group flex w-full items-center justify-between rounded-2xl border-2 border-slate-200 bg-white p-5 text-left text-slate-900 transition hover:border-slate-900 hover:bg-slate-50 hc-subtle"
            >
              <div className="flex items-start gap-4">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-slate-900 text-white">
                  <Wrench className="h-5 w-5" />
                </div>
                <div>
                  <div className="text-base font-extrabold hc-ink">Tower Operator</div>
                  <p className="mt-0.5 text-xs text-slate-500 hc-text-muted">
                    Manual lift travel, relocate vehicles between levels, bay maintenance & E-Stop reset.
                  </p>
                </div>
              </div>
              <ArrowRight className="h-5 w-5 shrink-0 text-slate-400 transition group-hover:translate-x-1 group-hover:text-slate-900" />
            </button>
          </div>

          <div className="mt-8 flex items-center justify-between border-t border-slate-100 pt-4 font-mono text-[11px] text-slate-400">
            <span>Tariff from ₹40 + GST</span>
            <span>{metrics.openEv} EV · {metrics.openSuv} SUV open</span>
          </div>
        </div>
      </section>
    </div>
  );
}
