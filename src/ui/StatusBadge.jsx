import React from 'react';

const STATUS_MAP = {
  available: {
    label: 'Open',
    dot: 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.7)]',
    pill: 'state-open',
  },
  occupied: {
    label: 'Occupied',
    dot: 'bg-[#4c7eff] shadow-[0_0_8px_rgba(76,126,255,0.7)]',
    pill: 'state-occupied',
  },
  reserved: {
    label: 'Reserved',
    dot: 'bg-amber-500 shadow-[0_0_8px_rgba(245,158,11,0.65)]',
    pill: 'state-reserved',
  },
  maintenance: {
    label: 'Service',
    dot: 'bg-slate-400',
    pill: 'state-locked',
  },
};

export function StatusBadge({ status, compact = false }) {
  const meta = STATUS_MAP[status] || STATUS_MAP.available;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border font-mono uppercase tracking-wider font-medium ${
        compact ? 'px-2.5 py-0.5 text-[11px]' : 'px-3 py-1 text-xs'
      } ${meta.pill}`}
    >
      <span className={`h-2 w-2 rounded-full ${meta.dot}`} aria-hidden="true" />
      {meta.label}
    </span>
  );
}
