import React, { useState } from 'react';
import { ArrowRight, CheckCircle2, Clock, CreditCard, IndianRupee, Printer, QrCode, RotateCcw, Wifi } from 'lucide-react';
import { useTower } from '../state/TowerStore';
import {
  VEHICLE_CATALOG,
  formatClockTime,
  formatCurrency,
  formatDuration,
  formatTimer,
} from '../core/towerRules';

const PAYMENT_METHODS = [
  { id: 'UPI', label: 'UPI / QR', icon: QrCode },
  { id: 'Card', label: 'Card', icon: CreditCard },
  { id: 'Cash', label: 'Cash', icon: IndianRupee },
];

function DemoQrMatrix() {
  const cells = [];
  for (let r = 0; r < 9; r += 1) {
    for (let c = 0; c < 9; c += 1) {
      const corner = (r < 3 && c < 3) || (r < 3 && c > 5) || (r > 5 && c < 3);
      const fill = corner
        ? !(r === 1 && c === 1) && !(r === 1 && c === 7) && !(r === 7 && c === 1)
        : (r * 7 + c * 13 + r * c) % 3 === 0;
      if (fill) {
        cells.push(<rect key={`${r}-${c}`} x={c * 10 + 5} y={r * 10 + 5} width="8" height="8" rx="1.5" fill="#0f172a" />);
      }
    }
  }
  return (
    <svg viewBox="0 0 100 100" className="mx-auto h-40 w-40 rounded-2xl border border-slate-200 bg-white p-2.5 shadow-lg" aria-label="Demo UPI QR">
      {cells}
    </svg>
  );
}

export default function CheckoutView() {
  const {
    session,
    switchRole,
    pendingCheckout,
    lastReceipt,
    settleInvoice,
    setView,
    simOffsetMs,
    advanceTime,
    resetSimTime,
  } = useTower();
  const [method, setMethod] = useState('UPI');
  const isDriver = session.role === 'driver';

  if (!isDriver) {
    return (
      <div className="glass-panel rounded-3xl p-12 text-center">
        <h2 className="text-xl font-semibold ink-1">Checkout belongs to Driver</h2>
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

  if (pendingCheckout) {
    const { vehicle, fromBayId, invoice } = pendingCheckout;
    const spec = VEHICLE_CATALOG[vehicle.type] || VEHICLE_CATALOG.sedan;

    return (
      <div className="grid gap-5 lg:grid-cols-12 items-stretch">
        <section className="glass-panel pass-shimmer rounded-3xl p-7 lg:col-span-7 flex flex-col justify-between">
          <div>
            <div className="hairline-b flex items-start justify-between pb-5">
              <div>
                <span className="state-reserved inline-flex items-center gap-1.5 rounded-full border px-3 py-0.5 font-mono text-[11px] uppercase">
                  Awaiting Settlement · Dock G
                </span>
                <h1 className="mt-3 font-mono text-3xl font-semibold tracking-wider ink-1">
                  {vehicle.plate}
                </h1>
                <p className="mt-1 text-sm ink-muted">
                  {spec.name} · {vehicle.owner} · From <span className="font-mono ink-1 font-medium">{fromBayId}</span>
                </p>
              </div>
              <div className="text-right font-mono tabular">
                <div className="text-xs uppercase ink-dim">Parked Time</div>
                <div className="text-2xl font-semibold ink-1">{formatTimer(invoice.elapsedMs)}</div>
                <div className="text-xs ink-muted">{invoice.billableHours}h billable slab</div>
              </div>
            </div>

            <div className="glass-inset mt-5 flex flex-wrap items-center justify-between gap-2 rounded-2xl px-4 py-2.5 font-mono text-xs tabular">
              <div className="inline-flex items-center gap-2 ink-2">
                <Clock className="h-3.5 w-3.5 txt-occ" />
                <span>In {formatClockTime(invoice.parkedAt || vehicle.parkedAt)}</span>
                <span className="ink-dim">→</span>
                <span>Out {formatClockTime(invoice.exitAt || Date.now())}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => advanceTime(30 * 60 * 1000)}
                  className="btn-ghost rounded-lg px-2 py-1 text-[11px] font-semibold"
                >
                  +30m
                </button>
                <button
                  type="button"
                  onClick={() => advanceTime(60 * 60 * 1000)}
                  className="btn-ghost rounded-lg px-2 py-1 text-[11px] font-semibold"
                >
                  +1h
                </button>
                {simOffsetMs > 0 && (
                  <button
                    type="button"
                    onClick={resetSimTime}
                    className="state-danger inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-semibold"
                  >
                    <RotateCcw className="h-3 w-3" /> Live
                  </button>
                )}
              </div>
            </div>

            <div className="mt-6 space-y-3.5 text-[15px] tabular">
              <div className="flex justify-between">
                <span className="ink-muted">Base stacking fee (1st hour)</span>
                <span className="font-mono ink-1 font-medium">{formatCurrency(invoice.baseFee)}</span>
              </div>
              <div className="flex justify-between">
                <span className="ink-muted">
                  Additional hours ({Math.max(0, invoice.billableHours - 1)} × {formatCurrency(spec.hourlyRate)})
                </span>
                <span className="font-mono ink-1 font-medium">{formatCurrency(invoice.extraTimeFee)}</span>
              </div>
              {invoice.evFee > 0 && (
                <div className="flex justify-between txt-ev font-medium">
                  <span>EV fast-charge session</span>
                  <span className="font-mono">{formatCurrency(invoice.evFee)}</span>
                </div>
              )}
              <div className="hairline-t flex justify-between pt-3.5">
                <span className="ink-muted">Subtotal</span>
                <span className="font-mono ink-1 font-medium">{formatCurrency(invoice.subtotal)}</span>
              </div>
              <div className="flex justify-between">
                <span className="ink-muted">GST (18%)</span>
                <span className="font-mono ink-1 font-medium">{formatCurrency(invoice.gst)}</span>
              </div>
            </div>
          </div>

          <div className="hairline-t mt-8 flex items-baseline justify-between pt-5 tabular">
            <span className="text-base font-medium ink-2">Total Payable</span>
            <span className="font-mono text-4xl font-semibold ink-1">
              {formatCurrency(invoice.total)}
            </span>
          </div>
        </section>

        <aside className="glass-panel rounded-3xl p-6 lg:col-span-5 flex flex-col justify-between gap-5">
          <div>
            <h2 className="text-base font-semibold ink-1">Select Payment Method</h2>
            <div className="mt-3 grid grid-cols-3 gap-2">
              {PAYMENT_METHODS.map((m) => {
                const Icon = m.icon;
                const active = method === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setMethod(m.id)}
                    className={`flex items-center justify-center gap-2 rounded-xl border py-3 text-sm font-medium transition ${
                      active
                        ? 'state-occupied shadow-[0_0_20px_-8px_#4c7eff]'
                        : 'btn-ghost'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    <span>{m.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="glass-inset mt-5 rounded-2xl p-6 text-center">
              {method === 'UPI' && (
                <>
                  <DemoQrMatrix />
                  <p className="mt-3 font-mono text-xs ink-muted">
                    skybay.tower@demo · {formatCurrency(invoice.total)}
                  </p>
                </>
              )}
              {method === 'Card' && (
                <div className="mx-auto max-w-[280px] rounded-2xl bg-gradient-to-br from-[#2a3040] via-[#171b24] to-[#0b0d12] p-5 text-left border border-white/15 shadow-2xl">
                  <div className="flex items-center justify-between text-[#9aa3b5]">
                    <span className="font-mono text-[11px] tracking-widest">SKYBAY PAY</span>
                    <Wifi className="h-4 w-4 rotate-90" />
                  </div>
                  <div className="mt-7 font-mono text-base tracking-[0.2em] text-white/95">
                    •••• •••• •••• 4821
                  </div>
                  <div className="mt-4 flex justify-between font-mono text-[11px] text-[#9aa3b5]">
                    <span>TAP READER READY</span>
                    <span>VISA / RUPAY</span>
                  </div>
                </div>
              )}
              {method === 'Cash' && (
                <div className="py-7">
                  <IndianRupee className="mx-auto h-10 w-10 txt-open" />
                  <p className="mt-2.5 text-base font-semibold ink-1">Cash at Exit Booth</p>
                  <p className="mt-1 text-sm ink-muted">Gate opens immediately after booth confirmation.</p>
                </div>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={() => settleInvoice(method)}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 py-3.5 text-[15px] font-semibold text-slate-950 shadow-[0_0_26px_-8px_rgba(16,185,129,0.65)] hover:bg-emerald-400 transition"
          >
            <CheckCircle2 className="h-5 w-5" />
            Pay {formatCurrency(invoice.total)} &amp; Open Gate
          </button>
        </aside>
      </div>
    );
  }

  if (lastReceipt) {
    return (
      <div className="mx-auto max-w-md space-y-4">
        <div className="printable-receipt glass-panel pass-shimmer rounded-3xl p-8" style={{ borderColor: 'var(--open-border)' }}>
          <div className="hairline-b flex items-start justify-between pb-4">
            <div>
              <span className="font-mono text-xs uppercase tracking-widest txt-open font-medium">
                Paid · Exit Barrier Open
              </span>
              <h2 className="mt-1 font-mono text-2xl font-semibold ink-1">{lastReceipt.receiptId}</h2>
            </div>
            <CheckCircle2 className="h-6 w-6 txt-open" />
          </div>

          <div className="mt-5 space-y-3 font-mono text-sm tabular">
            <div className="flex justify-between">
              <span className="ink-muted">Plate</span>
              <span className="font-semibold ink-1">{lastReceipt.plate}</span>
            </div>
            <div className="flex justify-between">
              <span className="ink-muted">Bay / Class</span>
              <span className="ink-1">{lastReceipt.bayId} · {lastReceipt.vehicleType}</span>
            </div>
            <div className="flex justify-between">
              <span className="ink-muted">Method</span>
              <span className="txt-ev font-medium">{lastReceipt.method}</span>
            </div>
            <div className="flex justify-between">
              <span className="ink-muted">Duration</span>
              <span className="ink-1">
                {lastReceipt.elapsedMs != null ? formatTimer(lastReceipt.elapsedMs) : formatDuration(lastReceipt.minutes)} ({lastReceipt.billableHours || 1}h)
              </span>
            </div>
            <div className="flex justify-between">
              <span className="ink-muted">Settled</span>
              <span className="ink-1">{lastReceipt.paidAt}</span>
            </div>
            <div className="hairline-t flex justify-between pt-3.5 text-lg font-semibold">
              <span className="ink-1">Amount Paid</span>
              <span className="txt-open">{formatCurrency(lastReceipt.total)}</span>
            </div>
          </div>
        </div>

        <div className="flex gap-2.5">
          <button
            type="button"
            onClick={() => window.print()}
            className="btn-ghost flex flex-1 items-center justify-center gap-2 rounded-xl py-3 text-sm font-semibold"
          >
            <Printer className="h-4 w-4" /> Print Pass
          </button>
          <button
            type="button"
            onClick={() => setView('overview')}
            className="cta-solid flex-1 rounded-xl py-3 text-sm font-semibold"
          >
            Done
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="glass-panel rounded-3xl p-12 text-center">
      <CreditCard className="mx-auto h-10 w-10 ink-dim" />
      <h2 className="mt-4 text-xl font-semibold ink-1">No payment pending</h2>
      <p className="mx-auto mt-1.5 max-w-sm text-sm ink-muted">
        Retrieve a vehicle to bring it to Dock G and generate its itemized GST invoice.
      </p>
      <button
        type="button"
        onClick={() => setView('retrieve')}
        className="cta-solid mt-6 inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold"
      >
        Go to Retrieval <ArrowRight className="h-4 w-4" />
      </button>
    </div>
  );
}
