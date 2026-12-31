import React, { useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  CreditCard,
  IndianRupee,
  Printer,
  QrCode,
  Zap,
} from 'lucide-react';
import { useTower } from '../state/TowerStore';
import { VEHICLE_CATALOG, formatCurrency, formatDuration } from '../core/towerRules';

const PAYMENT_METHODS = [
  { id: 'UPI', label: 'UPI / QR', icon: QrCode },
  { id: 'FASTag', label: 'FASTag', icon: Zap },
  { id: 'Card', label: 'Card', icon: CreditCard },
  { id: 'Cash', label: 'Cash', icon: IndianRupee },
];

// Deterministic clean decorative QR pattern SVG (non-scannable demo mock)
function DemoQrMatrix() {
  const cells = [];
  for (let r = 0; r < 9; r += 1) {
    for (let c = 0; c < 9; c += 1) {
      const isCorner =
        (r < 3 && c < 3) || (r < 3 && c > 5) || (r > 5 && c < 3);
      const isFilled = isCorner
        ? !(r === 1 && c === 1) && !(r === 1 && c === 7) && !(r === 7 && c === 1)
        : (r * 7 + c * 13 + r * c) % 3 === 0;
      if (isFilled) {
        cells.push(<rect key={`${r}-${c}`} x={c * 10 + 5} y={r * 10 + 5} width="8" height="8" rx="1.5" fill="#0f172a" />);
      }
    }
  }
  return (
    <svg viewBox="0 0 100 100" className="mx-auto h-36 w-36 rounded-xl border border-slate-200 bg-white p-2" aria-label="Demo UPI QR code">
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
  } = useTower();

  const [method, setMethod] = useState('UPI');
  const isDriver = session.role === 'driver';

  if (!isDriver) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center hc-card">
        <h2 className="text-lg font-extrabold text-slate-900 hc-ink">Checkout belongs to Driver Kiosk</h2>
        <p className="mx-auto mt-2 max-w-md text-sm text-slate-500">
          Switch to Driver Kiosk mode to process exit payments and issue digital gate passes.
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

  // Case 1: Active pending invoice awaiting payment
  if (pendingCheckout) {
    const { vehicle, fromBayId, invoice } = pendingCheckout;
    const spec = VEHICLE_CATALOG[vehicle.type] || VEHICLE_CATALOG.sedan;

    return (
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Itemized Invoice */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-7 hc-card">
          <div className="flex items-start justify-between border-b border-slate-100 pb-4">
            <div>
              <span className="rounded bg-amber-100 px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-amber-800">
                Awaiting Payment · Exit Bay G
              </span>
              <h2 className="mt-2 font-mono text-2xl font-extrabold text-slate-900 hc-ink">
                {vehicle.plate}
              </h2>
              <p className="text-xs text-slate-500">
                {spec.name} · Driver: {vehicle.owner} · Retrieved from <span className="font-mono font-bold">{fromBayId}</span>
              </p>
            </div>
            <div className="text-right font-mono">
              <div className="text-[10px] uppercase text-slate-400">Parked Duration</div>
              <div className="text-lg font-extrabold text-slate-900 hc-ink">
                {formatDuration(invoice.minutes)}
              </div>
              <div className="text-[10px] text-slate-500">({invoice.billableHours} billable hr)</div>
            </div>
          </div>

          <div className="mt-5 space-y-3 text-sm">
            <div className="flex justify-between">
              <span className="text-slate-600 hc-text-muted">Base fee (first hour)</span>
              <span className="font-mono font-bold text-slate-900 hc-ink">{formatCurrency(invoice.baseFee)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600 hc-text-muted">
                Additional time ({Math.max(0, invoice.billableHours - 1)} hr × {formatCurrency(spec.hourlyRate)})
              </span>
              <span className="font-mono font-bold text-slate-900 hc-ink">{formatCurrency(invoice.extraTimeFee)}</span>
            </div>
            {invoice.evFee > 0 && (
              <div className="flex justify-between">
                <span className="text-indigo-700">EV fast-charging session</span>
                <span className="font-mono font-bold text-indigo-700">{formatCurrency(invoice.evFee)}</span>
              </div>
            )}
            <div className="flex justify-between border-t border-slate-100 pt-3">
              <span className="text-slate-600 hc-text-muted">Subtotal</span>
              <span className="font-mono font-semibold text-slate-800 hc-ink">{formatCurrency(invoice.subtotal)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600 hc-text-muted">GST (18%)</span>
              <span className="font-mono font-semibold text-slate-800 hc-ink">{formatCurrency(invoice.gst)}</span>
            </div>
            <div className="flex items-baseline justify-between border-t-2 border-slate-900 pt-4">
              <span className="text-base font-extrabold text-slate-900 hc-ink">Total Payable</span>
              <span className="font-mono text-3xl font-extrabold text-blue-700">
                {formatCurrency(invoice.total)}
              </span>
            </div>
          </div>
        </section>

        {/* Payment Method Console */}
        <aside className="rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-5 hc-card">
          <h3 className="text-sm font-extrabold text-slate-900 hc-ink">Select Payment Method</h3>
          <div className="mt-3 grid grid-cols-2 gap-2">
            {PAYMENT_METHODS.map((m) => {
              const Icon = m.icon;
              const active = method === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setMethod(m.id)}
                  className={`flex items-center justify-center gap-2 rounded-xl border-2 px-3 py-3 text-center transition ${
                    active
                      ? 'border-blue-700 bg-blue-50 text-blue-800'
                      : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className="text-xs font-bold">{m.label}</span>
                </button>
              );
            })}
          </div>

          <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-4 text-center hc-subtle">
            {method === 'UPI' && (
              <>
                <DemoQrMatrix />
                <p className="mt-2 font-mono text-[11px] font-semibold text-slate-600">
                  skybay.tower@demo · {formatCurrency(invoice.total)}
                </p>
                <p className="text-[10px] text-slate-400">Simulated payment preview for kiosk demo</p>
              </>
            )}
            {method === 'FASTag' && (
              <div className="py-6">
                <Zap className="mx-auto h-10 w-10 text-indigo-600" />
                <p className="mt-2 text-xs font-bold text-slate-800 hc-ink">Auto-deduct via FASTag Sensor</p>
                <p className="mt-0.5 text-[11px] text-slate-500">RFID tag detected at Exit Bay G reader</p>
              </div>
            )}
            {method === 'Card' && (
              <div className="py-6">
                <CreditCard className="mx-auto h-10 w-10 text-blue-700" />
                <p className="mt-2 text-xs font-bold text-slate-800 hc-ink">Tap or Insert Card at Reader</p>
                <p className="mt-0.5 text-[11px] text-slate-500">Contactless Visa / Mastercard / RuPay supported</p>
              </div>
            )}
            {method === 'Cash' && (
              <div className="py-6">
                <IndianRupee className="mx-auto h-10 w-10 text-emerald-700" />
                <p className="mt-2 text-xs font-bold text-slate-800 hc-ink">Pay Attendant at Exit Booth</p>
                <p className="mt-0.5 text-[11px] text-slate-500">Boom barrier opens once attendant confirms receipt</p>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => settleInvoice(method)}
            className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 py-3.5 text-sm font-extrabold text-white shadow-sm transition hover:bg-emerald-700"
          >
            <CheckCircle2 className="h-5 w-5" />
            Confirm {formatCurrency(invoice.total)} & Open Gate
          </button>
        </aside>
      </div>
    );
  }

  // Case 2: Paid Gate Pass Receipt
  if (lastReceipt) {
    return (
      <div className="mx-auto max-w-lg space-y-4">
        <div className="printable-receipt rounded-2xl border-2 border-emerald-300 bg-white p-8 shadow-sm hc-card">
          <div className="flex items-center justify-between border-b border-dashed border-slate-300 pb-4">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
                <CheckCircle2 className="h-6 w-6" />
              </div>
              <div>
                <h2 className="text-lg font-extrabold text-slate-900 hc-ink">Exit Gate Open</h2>
                <p className="text-xs font-semibold text-emerald-700">Payment Verified · Safe Drive</p>
              </div>
            </div>
            <div className="text-right font-mono">
              <div className="text-[10px] text-slate-400">Receipt</div>
              <div className="text-xs font-bold text-slate-900 hc-ink">{lastReceipt.receiptId}</div>
            </div>
          </div>

          <div className="mt-5 space-y-2 text-xs font-mono">
            <div className="flex justify-between">
              <span className="font-sans text-slate-500">Vehicle Plate</span>
              <span className="font-bold text-slate-900 hc-ink">{lastReceipt.plate}</span>
            </div>
            <div className="flex justify-between">
              <span className="font-sans text-slate-500">Class / Bay</span>
              <span className="font-bold text-slate-900 hc-ink">
                {lastReceipt.vehicleType} · {lastReceipt.bayId}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="font-sans text-slate-500">Payment Method</span>
              <span className="font-bold text-blue-700">{lastReceipt.method}</span>
            </div>
            <div className="flex justify-between">
              <span className="font-sans text-slate-500">Paid At</span>
              <span className="font-bold text-slate-900 hc-ink">{lastReceipt.paidAt}</span>
            </div>
            <div className="flex justify-between">
              <span className="font-sans text-slate-500">Duration</span>
              <span className="font-bold text-slate-900 hc-ink">{formatDuration(lastReceipt.minutes)}</span>
            </div>
            <div className="flex justify-between border-t border-slate-200 pt-3 text-base">
              <span className="font-sans font-extrabold text-slate-900 hc-ink">Amount Paid</span>
              <span className="font-extrabold text-emerald-700">{formatCurrency(lastReceipt.total)}</span>
            </div>
          </div>
        </div>

        <div className="flex gap-3">
          <button
            type="button"
            onClick={() => window.print()}
            className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white py-3 text-xs font-bold text-slate-800 hover:bg-slate-50"
          >
            <Printer className="h-4 w-4" /> Print Gate Pass
          </button>
          <button
            type="button"
            onClick={() => setView('overview')}
            className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-blue-700 py-3 text-xs font-bold text-white hover:bg-blue-800"
          >
            Back to Home
          </button>
        </div>
      </div>
    );
  }

  // Case 3: No active checkout
  return (
    <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center hc-card">
      <CreditCard className="mx-auto h-10 w-10 text-slate-300" />
      <h2 className="mt-3 text-base font-extrabold text-slate-900 hc-ink">No payment due right now</h2>
      <p className="mx-auto mt-1 max-w-sm text-xs text-slate-500">
        Retrieve a parked vehicle to bring it down to Ground Bay G and generate an itemized GST checkout invoice.
      </p>
      <button
        type="button"
        onClick={() => setView('retrieve')}
        className="mt-5 inline-flex items-center gap-1.5 rounded-xl bg-blue-700 px-5 py-2.5 text-xs font-bold text-white hover:bg-blue-800"
      >
        Go to Retrieval <ArrowRight className="h-4 w-4" />
      </button>
    </div>
  );
}
