import React, { useState } from 'react';
import { AlertTriangle, CheckCircle2, Lock, OctagonAlert, RotateCcw, ShieldCheck } from 'lucide-react';
import { useTower } from '../state/TowerStore';

function RadialGauge({ value, max, label, unit, color }) {
  const pct = Math.min(1, Math.max(0, value / max));
  const r = 34;
  const c = 2 * Math.PI * r;
  return (
    <div className="glass-panel rounded-3xl p-5 flex items-center gap-4 tabular">
      <div className="relative h-20 w-20 shrink-0">
        <svg viewBox="0 0 84 84" className="h-full w-full -rotate-90">
          <circle cx="42" cy="42" r={r} fill="none" stroke="var(--ring-track)" strokeWidth="7" />
          <circle
            cx="42"
            cy="42"
            r={r}
            fill="none"
            stroke={color}
            strokeWidth="7"
            strokeLinecap="round"
            strokeDasharray={c}
            strokeDashoffset={c * (1 - pct)}
            style={{ transition: 'stroke-dashoffset 500ms ease' }}
          />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center font-mono text-sm font-semibold ink-1">
          {value}
        </div>
      </div>
      <div>
        <div className="font-mono text-xs uppercase tracking-wider ink-muted">{label}</div>
        <div className="mt-0.5 text-base font-semibold ink-1">
          {value} {unit}
        </div>
      </div>
    </div>
  );
}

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
  const [ack, setAck] = useState(false);

  const subsystems = [
    { name: 'Primary Hoist Brake', status: emergencyLock ? 'Hold Engaged' : 'Ready', ok: !emergencyLock },
    { name: 'Cable Tension Sensors', status: 'Nominal', ok: true },
    { name: 'Dock G Light Curtain', status: emergencyLock ? 'Interlocked' : 'Clear', ok: !emergencyLock },
    { name: 'Shuttle Rail Encoders', status: emergencyLock ? 'Locked' : 'Synced', ok: !emergencyLock },
    { name: 'Fire Suppression Loop', status: 'Armed', ok: true },
  ];

  const orderedBays = [...bays].sort((a, b) => {
    if (a.column !== b.column) return a.column.localeCompare(b.column);
    return b.level - a.level;
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="font-mono text-xs uppercase tracking-[0.18em] ink-muted">
            Interlocks &amp; Diagnostics
          </span>
          <h1 className="mt-1 text-3xl sm:text-4xl font-semibold tracking-tight ink-1">
            Safety Console
          </h1>
        </div>
        <span
          className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 font-mono text-xs uppercase font-medium ${
            emergencyLock ? 'state-danger' : 'state-open'
          }`}
        >
          <span className={`h-2 w-2 rounded-full ${emergencyLock ? 'bg-rose-500 animate-ping' : 'bg-emerald-500'}`} />
          {emergencyLock ? 'Circuit Tripped' : 'Circuit Armed'}
        </span>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <RadialGauge
          value={emergencyLock ? 0 : 185}
          max={220}
          label="Hydraulics"
          unit="BAR"
          color={emergencyLock ? '#e11d48' : '#4c7eff'}
        />
        <RadialGauge
          value={bays.length}
          max={bays.length}
          label="Bay Sensors"
          unit={`/ ${bays.length} OK`}
          color="#10b981"
        />
        <RadialGauge
          value={metrics.maintenance}
          max={bays.length}
          label="Service Locks"
          unit="Bays"
          color="#f59e0b"
        />
      </div>

      <div className="grid gap-5 lg:grid-cols-12 items-stretch">
        <section className="glass-panel rounded-3xl p-7 flex flex-col items-center justify-center text-center lg:col-span-6">
          <span className="font-mono text-xs uppercase tracking-[0.2em] ink-muted">
            Emergency Actuator
          </span>
          <div className="my-7 flex justify-center">
            <div className="estop-well rounded-full p-4">
              <button
                type="button"
                disabled={emergencyLock}
                onClick={engageEStop}
                className={`flex h-36 w-36 flex-col items-center justify-center rounded-full text-white transition active:scale-95 ${
                  emergencyLock ? 'estop-dome-locked text-rose-200/75' : 'estop-dome hover:brightness-110'
                }`}
              >
                <OctagonAlert className="h-10 w-10" />
                <span className="mt-1.5 font-mono text-sm font-semibold tracking-[0.16em]">
                  {emergencyLock ? 'LOCKED' : 'E-STOP'}
                </span>
              </button>
            </div>
          </div>
          <p className="mx-auto max-w-sm text-sm ink-muted">
            {emergencyLock
              ? 'Mechanical hoist brakes are locked in position.'
              : 'Immediately cuts drive power. Any user can engage; Operator clears.'}
          </p>
        </section>

        <section className="glass-panel rounded-3xl p-7 flex flex-col justify-between lg:col-span-6">
          <div>
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold ink-1">Subsystem Diagnostics</h2>
              <span className="font-mono text-xs uppercase ink-dim">Live Status</span>
            </div>
            <div className="hairline-divide mt-5">
              {subsystems.map((s) => (
                <div key={s.name} className="flex items-center justify-between py-3.5 text-sm">
                  <span className="ink-2">{s.name}</span>
                  <span
                    className={`inline-flex items-center gap-1.5 font-mono text-xs uppercase font-medium ${
                      s.ok ? 'txt-open' : 'txt-danger'
                    }`}
                  >
                    {s.ok ? <CheckCircle2 className="h-4 w-4" /> : <OctagonAlert className="h-4 w-4" />}
                    {s.status}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="glass-inset mt-5 flex items-center justify-between rounded-2xl px-4 py-3 text-sm">
            <span className="ink-muted">Tower Safety Status</span>
            <span className={`font-mono text-xs font-semibold uppercase ${emergencyLock ? 'txt-danger' : 'txt-open'}`}>
              {emergencyLock ? 'Action Required' : 'All Interlocks Nominal'}
            </span>
          </div>
        </section>
      </div>

      {(heldInTransit || emergencyLock) && (
        <div className="grid gap-4 lg:grid-cols-12">
          {heldInTransit && (
            <div className={`state-reserved flex items-start gap-2.5 rounded-2xl border p-4 text-sm ${emergencyLock ? 'lg:col-span-5' : 'lg:col-span-12'}`}>
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>
                Recovery hold active: <strong className="font-mono">{heldInTransit.vehicle.plate}</strong> retained from{' '}
                <strong className="font-mono">{heldInTransit.originBayId}</strong>. Resetting restores it automatically.
              </span>
            </div>
          )}

          {emergencyLock && (
            <div className={`glass-panel rounded-3xl p-6 space-y-4 ${heldInTransit ? 'lg:col-span-7' : 'lg:col-span-12'}`}>
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold ink-1">Operator Reset Sequence</h2>
                {!isOperator && (
                  <span className="btn-ghost inline-flex items-center gap-1 rounded-full px-3 py-1 font-mono text-[11px] uppercase ink-muted">
                    <Lock className="h-3 w-3" /> Operator Only
                  </span>
                )}
              </div>

              {isOperator ? (
                <div className="flex flex-wrap items-center gap-4">
                  <button
                    type="button"
                    role="switch"
                    aria-checked={ack}
                    onClick={() => setAck((v) => !v)}
                    className="btn-ghost flex flex-1 min-w-[240px] items-center justify-between gap-3 rounded-xl px-4 py-3 text-left"
                  >
                    <span className="text-sm ink-1">
                      I confirm Dock G &amp; the central hoist shaft are clear of obstructions.
                    </span>
                    <span
                      className={`relative h-5 w-9 shrink-0 rounded-full transition ${
                        ack ? 'bg-emerald-500' : 'bg-slate-400/40'
                      }`}
                    >
                      <span
                        className={`absolute top-0.5 h-4 w-4 rounded-full bg-white transition-all ${
                          ack ? 'left-[18px]' : 'left-0.5'
                        }`}
                      />
                    </span>
                  </button>
                  <button
                    type="button"
                    disabled={!ack}
                    onClick={() => {
                      clearEStop();
                      setAck(false);
                    }}
                    className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-emerald-500 px-5 py-3 text-sm font-semibold text-slate-950 disabled:opacity-35"
                  >
                    <ShieldCheck className="h-4 w-4" /> Clear Lock &amp; Resume
                  </button>
                </div>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <span className="text-sm ink-muted">Switch to Tower Operator mode to clear the safety lock.</span>
                  <button
                    type="button"
                    onClick={() => switchRole('operator')}
                    className="cta-solid rounded-xl px-4 py-2 text-sm font-semibold"
                  >
                    Switch to Operator
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      <section className="glass-panel rounded-3xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="text-base font-semibold ink-1">Bay Maintenance Locks</h2>
            <p className="text-xs ink-muted">Columns A–C across Tiers L6–L1</p>
          </div>
          <div className="flex items-center gap-3">
            <span className="font-mono text-xs uppercase ink-muted">
              {isOperator ? 'Tap bay to toggle lock' : 'Operator only'}
            </span>
            {isOperator && (
              <button
                type="button"
                onClick={resetDemo}
                className="btn-ghost inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-medium"
              >
                <RotateCcw className="h-3.5 w-3.5" /> Reset Demo Data
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-6">
          {orderedBays.map((bay) => (
            <button
              key={bay.id}
              type="button"
              disabled={!isOperator}
              onClick={() => toggleMaintenance(bay.id)}
              className={`rounded-xl border px-2 py-3 text-center font-mono transition disabled:cursor-not-allowed disabled:opacity-65 ${
                bay.status === 'maintenance'
                  ? 'state-reserved'
                  : bay.status === 'occupied'
                    ? 'state-occupied'
                    : bay.status === 'reserved'
                      ? 'state-reserved opacity-85'
                      : 'btn-ghost'
              }`}
            >
              <div className="text-xs font-semibold">{bay.id}</div>
              <div className="mt-0.5 text-[11px] uppercase opacity-80">{bay.status}</div>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
