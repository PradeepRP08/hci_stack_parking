import React from 'react';
import { CheckCircle2, Car, Clock, Wrench } from 'lucide-react';

const STATUS_STYLES = {
  available: {
    label: 'Open',
    icon: CheckCircle2,
    classes: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  },
  occupied: {
    label: 'Occupied',
    icon: Car,
    classes: 'bg-slate-900 text-white border-slate-900',
  },
  reserved: {
    label: 'Reserved',
    icon: Clock,
    classes: 'bg-amber-50 text-amber-800 border-amber-300',
  },
  maintenance: {
    label: 'Service',
    icon: Wrench,
    classes: 'bg-slate-200 text-slate-700 border-slate-300',
  },
};

export function StatusBadge({ status, compact = false }) {
  const meta = STATUS_STYLES[status] || STATUS_STYLES.available;
  const Icon = meta.icon;

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border font-semibold ${
        compact ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-0.5 text-xs'
      } ${meta.classes}`}
    >
      <Icon className={compact ? 'h-2.5 w-2.5' : 'h-3 w-3'} aria-hidden="true" />
      {meta.label}
    </span>
  );
}
