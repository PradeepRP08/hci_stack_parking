import React, { useState } from 'react';
import {
  Activity,
  ArrowUpDown,
  Building2,
  CarFront,
  CheckCircle2,
  Contrast,
  CreditCard,
  Grid,
  History,
  Info,
  LayoutGrid,
  LogOut,
  Menu,
  MousePointerClick,
  OctagonAlert,
  PlusCircle,
  RefreshCw,
  ShieldAlert,
  Volume2,
  VolumeX,
  AlertTriangle,
  X,
  Bell,
  BellOff,
} from 'lucide-react';
import { TowerProvider, useTower } from './state/TowerStore';
import PortalView from './views/PortalView';
import OverviewView from './views/OverviewView';
import CheckInView from './views/CheckInView';
import BayMatrixView from './views/BayMatrixView';
import LiftShaftView from './views/LiftShaftView';
import RetrievalView from './views/RetrievalView';
import CheckoutView from './views/CheckoutView';
import ActivityView from './views/ActivityView';
import SafetyView from './views/SafetyView';

const NAV_TITLES = {
  overview: { title: 'Overview', subtitle: 'Tower readiness & quick actions' },
  checkin: { title: 'Vehicle Check-In', subtitle: 'Verify dimensions and assign an optimal bay' },
  bays: { title: 'Bay Matrix', subtitle: '6-level tower elevation, reservations & bay control' },
  shaft: { title: 'Lift Shaft Simulator', subtitle: 'Live vertical carrier telemetry & travel monitor' },
  retrieve: { title: 'Retrieve Vehicle', subtitle: 'Locate a parked car and preview accrued charges' },
  checkout: { title: 'Exit Checkout', subtitle: 'Itemized GST invoice & digital gate pass' },
  activity: { title: 'Activity Log', subtitle: 'Audit trail of arrivals, moves, bookings & exits' },
  safety: { title: 'Safety Console', subtitle: 'Emergency lock interlocks & tower diagnostics' },
};

function SkyBayWorkspace() {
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
    soundOn,
    setSoundOn,
    voiceOn,
    setVoiceOn,
    highContrast,
    setHighContrast,
    largeTargets,
    setLargeTargets,
    notice,
  } = useTower();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const rootClasses = `${highContrast ? 'hc-mode' : ''} ${largeTargets ? 'large-targets' : ''}`;

  if (view === 'portal') {
    return (
      <div className={rootClasses}>
        <PortalView />
      </div>
    );
  }

  const isOperator = session.role === 'operator';

  const navItems = isOperator
    ? [
        { id: 'overview', label: 'Operations Desk', icon: LayoutGrid },
        { id: 'shaft', label: 'Lift Shaft', icon: ArrowUpDown, live: lift.running },
        { id: 'bays', label: 'Bay Matrix', icon: Grid },
        { id: 'retrieve', label: 'Dispatch Exit', icon: LogOut },
        { id: 'activity', label: 'Activity Log', icon: History },
        { id: 'safety', label: 'Safety Console', icon: ShieldAlert, alert: emergencyLock },
      ]
    : [
        { id: 'overview', label: 'Home', icon: LayoutGrid },
        { id: 'checkin', label: 'Check-In Car', icon: PlusCircle },
        { id: 'bays', label: 'Browse Bays', icon: Grid },
        { id: 'shaft', label: 'Live Lift', icon: ArrowUpDown, live: lift.running },
        { id: 'retrieve', label: 'Retrieve', icon: LogOut },
        { id: 'checkout', label: 'Checkout', icon: CreditCard, badge: pendingCheckout ? 'Due' : null },
        { id: 'activity', label: 'My Activity', icon: History },
        { id: 'safety', label: 'Safety Status', icon: ShieldAlert, alert: emergencyLock },
      ];

  const meta = NAV_TITLES[view] || NAV_TITLES.overview;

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

  const SidebarContent = (
    <div className="flex h-full flex-col">
      {/* Brand header */}
      <button
        type="button"
        onClick={() => setView('portal')}
        className="flex items-center gap-3 px-5 py-5 text-left transition hover:opacity-85"
      >
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-700 text-white shadow-sm">
          <Building2 className="h-5 w-5" />
        </div>
        <div>
          <div className="flex items-center gap-1.5">
            <span className="hc-ink text-base font-extrabold tracking-tight text-slate-900">SkyBay</span>
            <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-bold text-slate-600">
              6×3
            </span>
          </div>
          <p className="hc-text-muted text-[11px] font-medium text-slate-500">Automated Stack Tower</p>
        </div>
      </button>

      {/* Active role pill */}
      <div className="mx-4 mb-4 rounded-xl border border-slate-200 bg-slate-50 p-3 hc-subtle">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Workspace</span>
          <span
            className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
              isOperator ? 'bg-slate-900 text-white' : 'bg-blue-100 text-blue-800'
            }`}
          >
            {isOperator ? 'Operator' : 'Driver'}
          </span>
        </div>
        <div className="mt-1 truncate text-xs font-bold text-slate-900 hc-ink">{session.userName}</div>
        <button
          type="button"
          onClick={() => switchRole(isOperator ? 'driver' : 'operator')}
          className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white py-1.5 text-[11px] font-semibold text-slate-700 transition hover:border-blue-300 hover:text-blue-700"
        >
          <RefreshCw className="h-3 w-3" />
          Switch to {isOperator ? 'Driver Kiosk' : 'Operator'}
        </button>
      </div>

      {/* Navigation items */}
      <nav className="flex-1 space-y-1 overflow-y-auto px-3 thin-scroll" aria-label="Primary Navigation">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = view === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setView(item.id);
                setMobileMenuOpen(false);
              }}
              className={`group flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
                active
                  ? 'bg-blue-700 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 hc-text-muted'
              }`}
            >
              <span className="flex items-center gap-3">
                <Icon className={`h-4 w-4 ${active ? 'text-white' : 'text-slate-400 group-hover:text-slate-700'}`} />
                <span>{item.label}</span>
              </span>
              {item.live && !active && (
                <span className="flex h-2 w-2 rounded-full bg-blue-600 animate-ping" title="Carrier active" />
              )}
              {item.alert && !active && (
                <span className="flex h-2 w-2 rounded-full bg-red-600 animate-pulse" title="Emergency Lock" />
              )}
              {item.badge && (
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                    active ? 'bg-white text-blue-700' : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Bottom capacity snapshot + hardware E-Stop */}
      <div className="space-y-3 border-t border-slate-200 p-4 hc-subtle">
        <div>
          <div className="flex items-center justify-between text-[11px] font-semibold">
            <span className="text-slate-500 hc-text-muted">Tower Capacity</span>
            <span className="font-mono text-slate-900 hc-ink">
              {metrics.open}/{metrics.total} open
            </span>
          </div>
          <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-200">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                metrics.occupancyRate >= 85 ? 'bg-amber-500' : 'bg-emerald-600'
              }`}
              style={{ width: `${Math.max(4, metrics.occupancyRate)}%` }}
            />
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            if (!emergencyLock) engageEStop();
            setView('safety');
            setMobileMenuOpen(false);
          }}
          className={`flex w-full items-center justify-center gap-2 rounded-xl border-2 px-3 py-2.5 text-xs font-extrabold uppercase tracking-wide transition ${
            emergencyLock
              ? 'border-red-700 bg-red-600 text-white animate-pulse'
              : 'border-red-200 bg-red-50 text-red-700 hover:bg-red-600 hover:border-red-600 hover:text-white'
          }`}
        >
          <OctagonAlert className="h-4 w-4" />
          {emergencyLock ? 'E-Stop Locked' : 'Emergency Stop'}
        </button>
      </div>
    </div>
  );

  return (
    <div className={`min-h-screen w-full ${rootClasses}`}>
      {/* Toast Notification */}
      {notice && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed bottom-5 right-5 z-50 flex max-w-sm items-center gap-2.5 rounded-xl border px-4 py-3 text-xs font-bold shadow-xl ${
            notice.tone === 'error'
              ? 'border-red-700 bg-red-600 text-white'
              : notice.tone === 'warning'
                ? 'border-amber-500 bg-amber-400 text-slate-950'
                : notice.tone === 'success'
                  ? 'border-emerald-700 bg-emerald-600 text-white'
                  : 'border-slate-800 bg-slate-900 text-white'
          }`}
        >
          {notice.tone === 'error' || notice.tone === 'warning' ? (
            <AlertTriangle className="h-4 w-4 shrink-0" />
          ) : notice.tone === 'success' ? (
            <CheckCircle2 className="h-4 w-4 shrink-0" />
          ) : (
            <Info className="h-4 w-4 shrink-0 text-blue-300" />
          )}
          <span>{notice.message}</span>
        </div>
      )}

      <div className="flex min-h-screen">
        {/* Desktop Sidebar */}
        <aside className="hidden w-64 shrink-0 border-r border-slate-200 bg-white lg:block hc-card">
          <div className="sticky top-0 h-screen">{SidebarContent}</div>
        </aside>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs" onClick={() => setMobileMenuOpen(false)} />
            <div className="relative z-10 h-full w-72 bg-white shadow-2xl hc-card">
              <button
                type="button"
                aria-label="Close navigation menu"
                onClick={() => setMobileMenuOpen(false)}
                className="absolute right-3 top-4 rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
              {SidebarContent}
            </div>
          </div>
        )}

        {/* Main Content Area */}
        <div className="flex min-w-0 flex-1 flex-col">
          {/* Top Status & Accessibility Header */}
          <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-md hc-card">
            <div className="flex items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
              <div className="flex min-w-0 items-center gap-3">
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(true)}
                  aria-label="Open menu"
                  className="rounded-lg border border-slate-200 p-2 text-slate-700 lg:hidden"
                >
                  <Menu className="h-5 w-5" />
                </button>
                <div className="min-w-0">
                  <h1 className="truncate text-lg font-extrabold tracking-tight text-slate-900 hc-ink">
                    {meta.title}
                  </h1>
                  <p className="hidden truncate text-xs text-slate-500 sm:block hc-text-muted">{meta.subtitle}</p>
                </div>
              </div>

              {/* Right Accessibility & Telemetry Strip */}
              <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
                <button
                  type="button"
                  onClick={() => setView('shaft')}
                  className={`hidden items-center gap-2 rounded-full border px-3 py-1.5 font-mono text-[11px] font-semibold transition md:inline-flex ${
                    emergencyLock
                      ? 'border-red-300 bg-red-50 text-red-700'
                      : lift.running
                        ? 'border-blue-300 bg-blue-50 text-blue-800'
                        : 'border-emerald-200 bg-emerald-50 text-emerald-800'
                  }`}
                >
                  <Activity className={`h-3.5 w-3.5 ${lift.running ? 'animate-pulse' : ''}`} />
                  {emergencyLock
                    ? 'LOCKED'
                    : lift.running
                      ? `CARRIER L${lift.currentLevel === 0 ? 'G' : lift.currentLevel}`
                      : `READY · L${lift.currentLevel === 0 ? 'G' : lift.currentLevel}`}
                </button>

                <button
                  type="button"
                  onClick={() => setSoundOn((v) => !v)}
                  title={soundOn ? 'Mute alert chimes' : 'Enable alert chimes'}
                  aria-label="Toggle audio chimes"
                  className={`flex h-9 w-9 items-center justify-center rounded-lg border transition ${
                    soundOn
                      ? 'border-blue-200 bg-blue-50 text-blue-700'
                      : 'border-slate-200 bg-white text-slate-400 hover:text-slate-700'
                  }`}
                >
                  {soundOn ? <Bell className="h-4 w-4" /> : <BellOff className="h-4 w-4" />}
                </button>

                <button
                  type="button"
                  onClick={() => setVoiceOn((v) => !v)}
                  title={voiceOn ? 'Disable voice announcements' : 'Enable voice announcements'}
                  aria-label="Toggle voice announcements"
                  className={`flex h-9 w-9 items-center justify-center rounded-lg border transition ${
                    voiceOn
                      ? 'border-blue-200 bg-blue-50 text-blue-700'
                      : 'border-slate-200 bg-white text-slate-400 hover:text-slate-700'
                  }`}
                >
                  {voiceOn ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
                </button>

                <button
                  type="button"
                  onClick={() => setLargeTargets((v) => !v)}
                  title="Toggle larger touch targets (Fitts's Law accessibility)"
                  aria-label="Toggle larger touch targets"
                  className={`flex h-9 w-9 items-center justify-center rounded-lg border transition ${
                    largeTargets
                      ? 'border-amber-400 bg-amber-100 text-amber-900'
                      : 'border-slate-200 bg-white text-slate-500 hover:text-slate-900'
                  }`}
                >
                  <MousePointerClick className="h-4 w-4" />
                </button>

                <button
                  type="button"
                  onClick={() => setHighContrast((v) => !v)}
                  title="Toggle High-Contrast mode (WCAG AAA)"
                  aria-label="Toggle high contrast mode"
                  className={`flex h-9 w-9 items-center justify-center rounded-lg border transition ${
                    highContrast
                      ? 'border-yellow-400 bg-yellow-400 text-slate-950'
                      : 'border-slate-200 bg-white text-slate-500 hover:text-slate-900'
                  }`}
                >
                  <Contrast className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Persistent Live Carrier Status Strip when moving or locked */}
            {(lift.running || emergencyLock) && (
              <div
                className={`flex items-center justify-between gap-3 px-4 py-2 text-xs font-semibold sm:px-6 lg:px-8 ${
                  emergencyLock ? 'bg-red-600 text-white' : 'bg-blue-700 text-white'
                }`}
              >
                <div className="flex items-center gap-2 truncate">
                  {emergencyLock ? (
                    <OctagonAlert className="h-4 w-4 shrink-0" />
                  ) : (
                    <CarFront className="h-4 w-4 shrink-0 animate-bounce" />
                  )}
                  <span className="truncate">{lift.statusText}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setView(emergencyLock ? 'safety' : 'shaft')}
                  className="shrink-0 rounded-md bg-white/20 px-2.5 py-1 text-[11px] font-bold hover:bg-white/30"
                >
                  {emergencyLock ? 'Open Safety' : `ETA ${lift.etaSec}s · View`}
                </button>
              </div>
            )}
          </header>

          {/* Page Container */}
          <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
            {renderView()}
          </main>
        </div>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <TowerProvider>
      <SkyBayWorkspace />
    </TowerProvider>
  );
}
