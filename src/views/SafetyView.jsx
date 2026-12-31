import React, { useState } from 'react';
import {
  Activity,
  CheckCircle2,
  Cpu,
  Gauge,
  Lock,
  OctagonAlert,
  RotateCcw,
  ShieldCheck,
  AlertTriangle,
  Wrench,
} from 'lucide-react';
import { useTower } from '../state/TowerStore';

export default function SafetyView() {
  const {
    session,
    switchRole,
    bays,
    metrics,
    emergencyLock,
    heldInTransit,
    engageEStop,
    clearEStop,
    toggleMaintenance,
    resetDemo,
  } = useTower();

  const isOperator = session.role === 'operator';
  const [ackChecked, setAckChecked] = useState(false);

  const subsystems = [
    { name: 'Primary Hoist Brake', status: emergencyLock ? 'ENGAGED (HOLD)' : 'Ready', ok: !emergencyLock },
    { name: 'Dual Cable Tension Sensors', status: 'Nominal', ok: true },
    { name: 'Ground Bay Light Curtain', status: emergencyLock ? 'Interlocked' : 'Clear', ok: !emergencyLock },
    { name: 'Shuttle Rail Encoders', status: emergencyLock ? 'Locked' : 'Synced', ok: !emergencyLock },
    { name: 'Fire Suppression Loop', status: 'Armed · Normal', ok: true },
  ];

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {/* Left Hardware E-Stop Console */}
      <section className="rounded-2xl border-2 border-slate-200 bg-white p-6 sm:p-8 lg:col-span-7 hc-card">
        <div className="flex items-start justify-between gap-3">
          <div>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-mono text-[11px] font-bold uppercase ${
                emergencyLock ? 'bg-red-100 text-red-700' : 'bg-emerald-50 text-emerald-800'
              }`}
            >
              <span className={`h-2 w-2 rounded-full ${emergencyLock ? 'bg-red-600 animate-ping' : 'bg-emerald-600'}`} />
              {emergencyLock ? 'EMERGENCY STOP ENGAGED' : 'TOWER SYSTEMS ONLINE'}
            </span>
            <h2 className="mt-3 text-xl font-extrabold text-slate-900 hc-ink">
              Emergency Interlock Control
            </h2>
            <p className="mt-1 text-xs text-slate-500 hc-text-muted">
              Immediately cuts power to hoist and horizontal shuttle drives. Any user can engage E-Stop; only a Tower Operator may clear it.
            </p>
          </div>
        </div>

        {/* Big Hardware Button */}
        <div className="my-8 flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 py-10 hc-subtle">
          <button
            type="button"
            disabled={emergencyLock}
            onClick={engageEStop}
            className={`flex h-40 w-40 flex-col items-center justify-center rounded-full border-8 text-white shadow-xl transition active:scale-95 ${
              emergencyLock
                ? 'border-red-900 bg-red-800 opacity-90'
                : 'border-red-200 bg-red-600 hover:bg-red-700 hover:scale-105'
            }`}
          >
            <OctagonAlert className="h-12 w-12" />
            <span className="mt-1.5 font-mono text-sm font-extrabold tracking-wider">
              {emergencyLock ? 'LOCKED' : 'E-STOP'}
            </span>
          </button>
          <p className="mt-4 text-xs font-semibold text-slate-500">
            {emergencyLock
              ? 'Mechanical brakes are holding the carrier in position.'
              : 'Press once to halt all vertical & shuttle travel immediately.'}
          </p>
        </div>

        {heldInTransit && (
          <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-950">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
            <div>
              <strong>Recovery Buffer Active:</strong> Vehicle{' '}
              <span className="font-mono font-bold">{heldInTransit.vehicle.plate}</span> was mid-transfer from{' '}
              <span className="font-mono font-bold">{heldInTransit.originBayId}</span>. Resetting E-Stop will safely return it to its origin bay.
            </div>
          </div>
        )}

        {/* Operator Reset Sequence */}
        {emergencyLock && (
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-5 hc-subtle">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-slate-900 hc-ink">Clear Lock & Resume Tower</h3>
              {!isOperator && (
                <span className="inline-flex items-center gap-1 rounded-full bg-slate-200 px-2.5 py-0.5 text-[10px] font-bold text-slate-700">
                  <Lock className="h-3 w-3" /> Operator Only
                </span>
              )}
            </div>

            {isOperator ? (
              <div className="mt-3 space-y-3">
                <label className="flex items-start gap-2.5 text-xs font-medium text-slate-700 hc-text-muted">
                  <input
                    type="checkbox"
                    checked={ackChecked}
                    onChange={(e) => setAckChecked(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-700"
                  />
                  <span>I have visually verified Ground Bay G and the hoist shaft are clear of personnel and obstructions.</span>
                </label>
                <button
                  type="button"
                  disabled={!ackChecked}
                  onClick={() => {
                    clearEStop();
                    setAckChecked(false);
                  }}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 py-3 text-xs font-extrabold text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ShieldCheck className="h-4 w-4" /> Clear E-Stop & Resume Service
                </button>
              </div>
            ) : (
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs text-slate-500">Switch to Tower Operator role to perform reset verification.</p>
                <button
                  type="button"
                  onClick={() => switchRole('operator')}
                  className="rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-bold text-white hover:bg-slate-800"
                >
                  Switch to Operator
                </button>
              </div>
            )}
          </div>
        )}
      </section>

      {/* Right Diagnostics & Slot Maintenance Grid */}
      <aside className="space-y-5 lg:col-span-5">
        {/* Live Telemetry Trio */}
        <div className="grid grid-cols-3 gap-2.5">
          <div className="rounded-2xl border border-slate-200 bg-white p-3.5 hc-card">
            <div className="flex items-center gap-1 text-[10px] font-bold uppercase text-slate-500">
              <Gauge className="h-3.5 w-3.5 text-blue-700" /> Pressure
            </div>
            <div className="mt-1.5 font-mono text-sm font-extrabold text-slate-900 hc-ink">
              {emergencyLock ? '0 BAR' : '185 BAR'}
            </div>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-3.5 hc-card">
            <div className="flex items-center gap-1 text-[10px] font-bold uppercase text-slate-500">
              <Cpu className="h-3.5 w-3.5 text-indigo-600" /> Sensors
            </div>
            <div className="mt-1.5 font-mono text-sm font-extrabold text-slate-900 hc-ink">
              {bays.length} / {bays.length}
            </div>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-3.5 hc-card">
            <div className="flex items-center gap-1 text-[10px] font-bold uppercase text-slate-500">
              <Activity className="h-3.5 w-3.5 text-amber-600" /> Maint
            </div>
            <div className="mt-1.5 font-mono text-sm font-extrabold text-amber-700">
              {metrics.maintenance} Bays
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 hc-card">
          <h3 className="text-sm font-extrabold text-slate-900 hc-ink">Subsystem Diagnostics</h3>
          <p className="mt-0.5 text-xs text-slate-500 hc-text-muted">Live sensor & brake interlock checks</p>
          <div className="mt-4 divide-y divide-slate-100">
            {subsystems.map((sys) => (
              <div key={sys.name} className="flex items-center justify-between py-3 text-xs">
                <span className="font-semibold text-slate-800 hc-ink">{sys.name}</span>
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-mono text-[10px] font-bold ${
                    sys.ok ? 'bg-emerald-50 text-emerald-800' : 'bg-red-50 text-red-700'
                  }`}
                >
                  {sys.ok ? <CheckCircle2 className="h-3 w-3" /> : <OctagonAlert className="h-3 w-3" />}
                  {sys.status}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* 18-Bay Slot Maintenance Quick-Toggle Grid */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 hc-card">
          <div className="flex items-center justify-between">
            <h3 className="flex items-center gap-1.5 text-sm font-extrabold text-slate-900 hc-ink">
              <Wrench className="h-4 w-4 text-amber-600" /> Bay Maintenance Locks
            </h3>
            <span className="text-[10px] font-bold text-slate-500">
              {isOperator ? 'Tap to toggle' : 'Operator only'}
            </span>
          </div>
          <div className="mt-3 grid grid-cols-3 gap-2">
            {bays.map((bay) => (
              <button
                key={bay.id}
                type="button"
                disabled={!isOperator}
                onClick={() => toggleMaintenance(bay.id)}
                className={`rounded-xl border px-2 py-2 text-center font-mono transition disabled:cursor-not-allowed disabled:opacity-60 ${
                  bay.status === 'maintenance'
                    ? 'border-amber-400 bg-amber-50 text-amber-900'
                    : bay.status === 'occupied'
                      ? 'border-slate-300 bg-slate-900 text-white opacity-75'
                      : bay.status === 'reserved'
                        ? 'border-amber-200 bg-amber-50/50 text-amber-800'
                        : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-blue-400'
                }`}
              >
                <div className="text-[11px] font-bold">{bay.id}</div>
                <div className="text-[9px] uppercase opacity-75">{bay.status}</div>
              </button>
            ))}
          </div>
        </div>

        {isOperator && (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 hc-card">
            <h3 className="text-sm font-extrabold text-slate-900 hc-ink">Demo Environment</h3>
            <p className="mt-1 text-xs text-slate-500 hc-text-muted">
              Restore all 18 bays, activity history, and revenue counters to initial seeded values.
            </p>
            <button
              type="button"
              onClick={resetDemo}
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-slate-50 py-2.5 text-xs font-bold text-slate-800 hover:bg-slate-100"
            >
              <RotateCcw className="h-4 w-4" /> Reset Demo Tower Data
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}
