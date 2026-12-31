import React, { useState } from 'react';
import {
  AlertTriangle,
  Bell,
  BellOff,
  CheckCircle2,
  Clock,
  Contrast,
  Info,
  Menu,
  Moon,
  OctagonAlert,
  RefreshCw,
  Sun,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { TowerProvider, useTower } from './state/TowerStore';
import { formatClockTime, formatOffsetBadge } from './core/towerRules';
import PortalView from './views/PortalView';
import OverviewView from './views/OverviewView';
import CheckInView from './views/CheckInView';
import BayMatrixView from './views/BayMatrixView';
import LiftShaftView from './views/LiftShaftView';
import RetrievalView from './views/RetrievalView';
import CheckoutView from './views/CheckoutView';
import ActivityView from './views/ActivityView';
import SafetyView from './views/SafetyView';

function SkyBayShell() {
  const {
    view,
    setView,
    session,
    switchRole,
    metrics,
    lift,
    emergencyLock,
    engageEStop,
    pendingCheckout,
    nowMs,
    simOffsetMs,
    theme,
    toggleTheme,
    soundOn,
    setSoundOn,
    voiceOn,
    setVoiceOn,
    highContrast,
    setHighContrast,
    largeTargets,
    notice,
  } = useTower();

  const [menuOpen, setMenuOpen] = useState(false);
  const rootClasses = `${largeTargets ? 'large-targets' : ''}`;

  if (view === 'portal') {
    return (
      <div className={rootClasses}>
        <PortalView />
      </div>
    );
  }

  const isOperator = session.role === 'operator';
  const isLight = theme === 'light';

  const navItems = isOperator
    ? [
        { id: 'overview', label: 'Desk' },
        { id: 'shaft', label: 'Shaft', live: lift.running },
        { id: 'bays', label: 'Bays' },
        { id: 'retrieve', label: 'Dispatch' },
        { id: 'activity', label: 'Log' },
        { id: 'safety', label: 'Safety', alert: emergencyLock },
      ]
    : [
        { id: 'overview', label: 'Overview' },
        { id: 'checkin', label: 'Check-In' },
        { id: 'bays', label: 'Bays' },
        { id: 'shaft', label: 'Lift', live: lift.running },
        { id: 'retrieve', label: 'Retrieve' },
        { id: 'checkout', label: 'Checkout', badge: pendingCheckout ? '1' : null },
        { id: 'activity', label: 'Log' },
        { id: 'safety', label: 'Safety', alert: emergencyLock },
      ];

  const renderView = () => {
    switch (view) {
      case 'overview':
        return <OverviewView />;
      case 'checkin':
        return <CheckInView />;
      case 'bays':
        return <BayMatrixView />;
      case 'shaft':
        return <LiftShaftView />;
      case 'retrieve':
        return <RetrievalView />;
      case 'checkout':
        return <CheckoutView />;
      case 'activity':
        return <ActivityView />;
      case 'safety':
        return <SafetyView />;
      default:
        return <OverviewView />;
    }
  };

  return (
    <div className={`min-h-screen w-full ${rootClasses} flex flex-col`}>
      {/* Floating Toast Notification */}
      {notice && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed bottom-6 right-6 z-50 flex max-w-sm items-center gap-2.5 rounded-2xl border px-4 py-3 text-sm font-medium shadow-2xl backdrop-blur-xl ${
            notice.tone === 'error'
              ? 'border-rose-400/50 bg-rose-600 text-white'
              : notice.tone === 'warning'
                ? 'border-amber-400/60 bg-amber-400 text-slate-950'
                : notice.tone === 'success'
                  ? 'border-emerald-400/50 bg-emerald-600 text-white'
                  : 'glass-panel ink-1'
          }`}
        >
          {notice.tone === 'error' || notice.tone === 'warning' ? (
            <AlertTriangle className="h-4 w-4 shrink-0" />
          ) : notice.tone === 'success' ? (
            <CheckCircle2 className="h-4 w-4 shrink-0" />
          ) : (
            <Info className="h-4 w-4 shrink-0 text-[#4c7eff]" />
          )}
          <span>{notice.message}</span>
        </div>
      )}

      {/* Floating Glass Header */}
      <header className="sticky top-0 z-40 px-4 pt-3.5 sm:px-6 lg:px-8">
        <div className="glass-panel mx-auto flex h-15 max-w-[1340px] items-center justify-between gap-3 rounded-2xl px-3.5 sm:px-4">
          {/* Brand */}
          <button
            type="button"
            onClick={() => setView('portal')}
            className="flex items-center gap-2.5 shrink-0 pl-0.5 text-left transition hover:opacity-90"
          >
            <div className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#4c7eff] to-[#2563eb] shadow-[0_0_20px_rgba(76,126,255,0.4)]">
              <div className="grid grid-cols-2 gap-[2px]">
                <span className="h-1.5 w-1.5 rounded-[2px] bg-white" />
                <span className="h-1.5 w-1.5 rounded-[2px] bg-white/55" />
                <span className="h-1.5 w-1.5 rounded-[2px] bg-white/80" />
                <span className="h-1.5 w-1.5 rounded-[2px] bg-white" />
              </div>
            </div>
            <div className="hidden sm:block leading-tight">
              <div className="text-[15px] font-semibold tracking-tight ink-1">SkyBay</div>
              <div className="font-mono text-[11px] ink-muted tabular">
                {metrics.open}/{metrics.total} FREE
              </div>
            </div>
          </button>

          {/* Centered Floating Pill Navigation (Desktop) */}
          <nav
            aria-label="Primary Navigation"
            className="nav-track hidden lg:flex items-center gap-0.5 rounded-xl p-1"
          >
            {navItems.map((item) => {
              const active = view === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setView(item.id)}
                  className={`relative flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-medium transition ${
                    active ? 'nav-active' : 'nav-idle'
                  }`}
                >
                  <span>{item.label}</span>
                  {item.live && !active && (
                    <span className="h-2 w-2 rounded-full bg-[#4c7eff] animate-ping" />
                  )}
                  {item.alert && !active && (
                    <span className="h-2 w-2 rounded-full bg-rose-500 animate-pulse" />
                  )}
                  {item.badge && (
                    <span
                      className={`flex h-5 min-w-[18px] items-center justify-center rounded-full px-1 font-mono text-[11px] font-semibold ${
                        active ? 'bg-[#4c7eff] text-white' : 'bg-[#4c7eff] text-white'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Right Controls */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setView('retrieve')}
              title="Live parking clock (click to simulate stay duration)"
              className={`hidden xl:inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-2 font-mono text-xs tabular transition ${
                simOffsetMs > 0 ? 'state-reserved' : 'btn-ghost ink-muted'
              }`}
            >
              <Clock className="h-3.5 w-3.5" />
              <span>{formatClockTime(nowMs)}</span>
              {simOffsetMs > 0 && (
                <span className="rounded bg-amber-400 px-1.5 py-0.5 text-[10px] font-semibold text-slate-950">
                  {formatOffsetBadge(simOffsetMs)}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => switchRole(isOperator ? 'driver' : 'operator')}
              className="btn-ghost hidden sm:inline-flex items-center gap-1.5 rounded-xl px-3 py-2 font-mono text-xs font-medium tracking-wider uppercase"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              {isOperator ? 'OPR' : 'DRV'}
            </button>

            <div className="nav-track hidden md:flex items-center gap-0.5 rounded-xl p-1">
              <button
                type="button"
                onClick={toggleTheme}
                aria-label={isLight ? 'Switch to dark mode' : 'Switch to light mode'}
                title={isLight ? 'Switch to Dark Mode' : 'Switch to Light Mode'}
                className={`rounded-lg p-1.5 transition ${
                  isLight ? 'bg-amber-400/25 text-amber-700' : 'text-[#a2acc0] hover:text-white'
                }`}
              >
                {isLight ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </button>
              <button
                type="button"
                onClick={() => setSoundOn((v) => !v)}
                aria-label="Toggle chimes"
                title={soundOn ? 'Mute chimes' : 'Enable chimes'}
                className={`rounded-lg p-1.5 transition ${soundOn ? 'ink-1 bg-[var(--ghost-bg-hover)]' : 'ink-dim hover:opacity-80'}`}
              >
                {soundOn ? <Bell className="h-4 w-4" /> : <BellOff className="h-4 w-4" />}
              </button>
              <button
                type="button"
                onClick={() => setVoiceOn((v) => !v)}
                aria-label="Toggle voice guidance"
                title={voiceOn ? 'Disable voice' : 'Enable voice'}
                className={`rounded-lg p-1.5 transition ${voiceOn ? 'ink-1 bg-[var(--ghost-bg-hover)]' : 'ink-dim hover:opacity-80'}`}
              >
                {voiceOn ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
              </button>
              <button
                type="button"
                onClick={() => setHighContrast((v) => !v)}
                aria-label="Toggle high contrast"
                title="High-contrast mode"
                className={`rounded-lg p-1.5 transition ${highContrast ? 'bg-yellow-400 text-black' : 'ink-dim hover:opacity-80'}`}
              >
                <Contrast className="h-4 w-4" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                if (!emergencyLock) engageEStop();
                setView('safety');
              }}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 font-mono text-xs font-semibold tracking-wider uppercase transition ${
                emergencyLock
                  ? 'border-rose-500 bg-rose-600 text-white shadow-[0_0_20px_rgba(244,63,94,0.5)] animate-pulse'
                  : 'state-danger hover:bg-rose-600 hover:border-rose-600 hover:text-white'
              }`}
            >
              <OctagonAlert className="h-4 w-4" />
              <span>{emergencyLock ? 'LOCKED' : 'STOP'}</span>
            </button>

            <button
              type="button"
              onClick={() => setMenuOpen((v) => !v)}
              aria-label="Toggle menu"
              className="btn-ghost rounded-xl p-2 lg:hidden"
            >
              {menuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {menuOpen && (
          <div className="glass-panel mx-auto mt-2 max-w-[1340px] rounded-2xl p-3.5 lg:hidden space-y-3">
            <div className="grid grid-cols-2 gap-1.5">
              {navItems.map((item) => {
                const active = view === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setView(item.id);
                      setMenuOpen(false);
                    }}
                    className={`flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium ${
                      active ? 'nav-active' : 'btn-ghost'
                    }`}
                  >
                    <span>{item.label}</span>
                    {item.badge && (
                      <span className="rounded-full bg-[#4c7eff] px-1.5 text-xs text-white">
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
            <div className="hairline-t flex flex-wrap items-center justify-between gap-2 pt-3 px-1">
              <button
                type="button"
                onClick={() => {
                  switchRole(isOperator ? 'driver' : 'operator');
                  setMenuOpen(false);
                }}
                className="font-mono text-xs ink-muted underline"
              >
                Switch to {isOperator ? 'Driver' : 'Operator'}
              </button>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={toggleTheme}
                  className="btn-ghost inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 font-mono text-xs"
                >
                  {isLight ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
                  {isLight ? 'LIGHT' : 'DARK'}
                </button>
                <button
                  type="button"
                  onClick={() => setVoiceOn((v) => !v)}
                  className={`rounded-lg px-2.5 py-1.5 font-mono text-xs border ${
                    voiceOn ? 'state-occupied' : 'btn-ghost'
                  }`}
                >
                  VOICE
                </button>
                <button
                  type="button"
                  onClick={() => setHighContrast((v) => !v)}
                  className={`rounded-lg px-2.5 py-1.5 font-mono text-xs border ${
                    highContrast ? 'border-yellow-400 bg-yellow-400 text-black' : 'btn-ghost'
                  }`}
                >
                  HC
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Live Telemetry Banner */}
        {(lift.running || emergencyLock) && (
          <div className="mx-auto mt-2.5 max-w-[1340px]">
            <div
              className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-2.5 text-sm font-medium backdrop-blur-xl ${
                emergencyLock ? 'state-danger' : 'state-occupied'
              }`}
            >
              <span className="flex items-center gap-2 truncate">
                <span
                  className={`h-2 w-2 rounded-full shrink-0 ${
                    emergencyLock ? 'bg-rose-500 animate-pulse' : 'bg-[#4c7eff] animate-ping'
                  }`}
                />
                <span className="truncate">{lift.statusText}</span>
              </span>
              <button
                type="button"
                onClick={() => setView(emergencyLock ? 'safety' : 'shaft')}
                className="btn-ghost shrink-0 rounded-lg px-3 py-1 font-mono text-xs font-medium"
              >
                {emergencyLock ? 'Open Safety' : `ETA ${lift.etaSec}s`}
              </button>
            </div>
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className="mx-auto w-full max-w-[1340px] flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        {renderView()}
      </main>
    </div>
  );
}

export default function App() {
  return (
    <TowerProvider>
      <SkyBayShell />
    </TowerProvider>
  );
}
