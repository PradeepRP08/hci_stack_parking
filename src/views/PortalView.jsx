import React, { useState } from 'react';
import { ArrowRight, Moon, Sun, Zap } from 'lucide-react';
import { useTower } from '../state/TowerStore';
import { BAY_COLUMNS, TOWER_LEVELS } from '../core/towerRules';

export default function PortalView() {
  const {
    enterAs,
    bays,
    metrics,
    theme,
    toggleTheme,
  } = useTower();
  const [role, setRole] = useState('driver');

  const isLight = theme === 'light';
  const bayMap = new Map(bays.map((b) => [b.id, b]));

  return (
    <div className="min-h-screen w-full flex flex-col lg:grid lg:grid-cols-12">
      {/* Left Interactive Spatial 3D Tower Stage */}
      <section className="relative flex flex-col justify-between overflow-hidden p-7 sm:p-10 lg:col-span-7 lg:p-14">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-1/2 h-[440px] w-[440px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#4c7eff]/14 blur-[120px]"
        />

        <div className="relative z-10 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#4c7eff] to-[#2563eb] shadow-[0_0_24px_rgba(76,126,255,0.4)]">
              <div className="grid grid-cols-2 gap-[2px]">
                <span className="h-1.5 w-1.5 rounded-[2px] bg-white" />
                <span className="h-1.5 w-1.5 rounded-[2px] bg-white/55" />
                <span className="h-1.5 w-1.5 rounded-[2px] bg-white/80" />
                <span className="h-1.5 w-1.5 rounded-[2px] bg-white" />
              </div>
            </div>
            <div>
              <div className="text-base font-semibold tracking-tight ink-1">SkyBay OS</div>
              <div className="font-mono text-[11px] ink-muted">AUTOMATED PARKING SYSTEM</div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={isLight ? 'Switch to dark mode' : 'Switch to light mode'}
              className="btn-ghost inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 font-mono text-xs font-medium"
            >
              {isLight ? <Sun className="h-3.5 w-3.5 text-amber-600" /> : <Moon className="h-3.5 w-3.5 text-[#a8c0ff]" />}
              <span>{isLight ? 'Light' : 'Dark'}</span>
            </button>
            <span className="state-open inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 font-mono text-xs font-medium tabular">
              <span className="h-2 w-2 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.8)]" />
              {metrics.open} / {metrics.total} OPEN
            </span>
          </div>
        </div>

        {/* 3D Perspective Floating Glass Tower */}
        <div className="tower-stage relative z-10 flex flex-1 items-center justify-center py-8">
          <div className="tower-tilt glass-panel w-full max-w-xl rounded-3xl p-5 sm:p-7">
            <div className="mb-4 flex items-center justify-between font-mono text-xs uppercase tracking-[0.16em] ink-muted">
              <span>Tower A1 · Live Matrix</span>
              <span className="txt-occ font-semibold">Carrier Ready</span>
            </div>

            <div className="space-y-2.5">
              {TOWER_LEVELS.map((lvl) => (
                <div key={lvl} className="grid grid-cols-[50px_1fr] items-center gap-3">
                  <div className="text-right font-mono tabular">
                    <span className="text-xs font-semibold ink-1">L{lvl}</span>
                    <span className="block text-[11px] ink-dim">
                      {lvl <= 3 ? '2.05m' : '1.65m'}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {BAY_COLUMNS.map((col) => {
                      const bay = bayMap.get(`L${lvl}-${col}`);
                      const style =
                        bay?.status === 'occupied'
                          ? 'state-occupied'
                          : bay?.status === 'reserved'
                            ? 'state-reserved'
                            : bay?.status === 'maintenance'
                              ? 'state-locked hatch-dark'
                              : 'state-open';
                      return (
                        <div
                          key={col}
                          className={`flex items-center justify-between rounded-xl border px-3 py-2.5 font-mono text-xs ${style}`}
                        >
                          <span className="font-semibold">{bay?.id}</span>
                          <span className="flex items-center gap-1 opacity-90">
                            {bay?.hasEvCharger && bay?.status === 'available' && (
                              <Zap className="h-3 w-3 txt-ev" />
                            )}
                            <span className="text-[11px]">
                              {bay?.status === 'occupied'
                                ? bay.vehicle?.plate?.slice(-4)
                                : bay?.status === 'reserved'
                                  ? 'HOLD'
                                  : bay?.status === 'maintenance'
                                    ? 'LOCK'
                                    : 'OPEN'}
                            </span>
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>

            <div className="hairline-t mt-4 grid grid-cols-[50px_1fr] items-center gap-3 pt-4">
              <span className="text-right font-mono text-xs font-semibold txt-occ">G</span>
              <div className="state-occupied flex items-center justify-between rounded-xl border px-4 py-2.5 font-mono text-xs">
                <span>GROUND ENTRY &amp; EXIT DOCK</span>
                <span className="flex items-center gap-1.5 txt-open font-semibold">
                  <span className="h-2 w-2 rounded-full bg-emerald-500" />
                  ONLINE
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Right Glass Access Console */}
      <section className="flex flex-col justify-center p-7 sm:p-10 lg:col-span-5 lg:p-14">
        <div className="glass-panel mx-auto w-full max-w-md rounded-3xl p-7 sm:p-8">
          <span className="btn-ghost inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-mono text-[11px] uppercase tracking-widest ink-muted">
            Station Launch
          </span>

          <h1 className="mt-4 text-3xl sm:text-4xl font-semibold tracking-tight leading-[1.12] ink-1">
            Precision vertical parking.
          </h1>
          <p className="mt-3 text-[15px] leading-relaxed ink-muted">
            Choose your workspace to check in, reserve, retrieve, or supervise the tower hoist.
          </p>

          {/* Segmented Role Cards */}
          <div className="mt-7 grid grid-cols-2 gap-3">
            {[
              { id: 'driver', title: 'Driver', sub: 'Park · Retrieve · Pay' },
              { id: 'operator', title: 'Operator', sub: 'Hoist · Move · Safety' },
            ].map((item) => {
              const active = role === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setRole(item.id)}
                  className={`rounded-2xl border p-4 text-left transition ${
                    active
                      ? 'state-occupied shadow-[0_0_24px_-10px_rgba(76,126,255,0.65)]'
                      : 'btn-ghost'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[15px] font-semibold ink-1">{item.title}</span>
                    <span
                      className={`h-2.5 w-2.5 rounded-full ${
                        active ? 'bg-[#4c7eff] shadow-[0_0_8px_#4c7eff]' : 'border border-[var(--ghost-border)]'
                      }`}
                    />
                  </div>
                  <div className="mt-1 text-xs ink-muted">{item.sub}</div>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => enterAs(role)}
            className="cta-solid mt-7 flex w-full items-center justify-between rounded-xl px-5 py-3.5 text-[15px] font-semibold active:scale-[0.99]"
          >
            <span>Launch {role === 'operator' ? 'Operator Desk' : 'Driver'}</span>
            <ArrowRight className="h-4 w-4" />
          </button>

          <div className="mt-5 flex items-center justify-between font-mono text-xs ink-dim">
            <span>Tariff from ₹40 + GST</span>
            <span>6 Levels · 18 Bays</span>
          </div>
        </div>
      </section>
    </div>
  );
}
