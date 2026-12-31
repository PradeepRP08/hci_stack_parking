import React from 'react';

const PALETTE = {
  hatchback: { body: '#34d399', shade: '#059669', glass: '#d1fae5' },
  sedan: { body: '#94a3b8', shade: '#475569', glass: '#e2e8f0' },
  suv: { body: '#fbbf24', shade: '#b45309', glass: '#fef3c7' },
  ev: { body: '#38bdf8', shade: '#0284c7', glass: '#e0f2fe' },
};

export function CarSilhouette({ type = 'sedan', className = 'w-14 h-6', color }) {
  const p = PALETTE[type] || PALETTE.sedan;
  const fill = color || p.body;
  const id = `car-${type}-${color ? 'custom' : 'std'}`;

  return (
    <svg viewBox="0 0 112 42" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={fill} stopOpacity="1" />
          <stop offset="100%" stopColor={color || p.shade} stopOpacity="0.95" />
        </linearGradient>
      </defs>

      {type === 'suv' && (
        <>
          <path d="M6 27 L10 15 L24 7 H79 L94 15 L104 19 L105 28 C105 30 103 31 101 31 H10 C8 31 6 29 6 27Z" fill={`url(#${id})`} stroke="rgba(15,23,42,0.18)" strokeWidth="0.9" />
          <path d="M28 10 H52 V17 H17 Z M56 10 H77 L88 17 H56 Z" fill={p.glass} opacity="0.78" />
          <rect x="6" y="21" width="5" height="2.6" rx="1" fill="#fef9c3" />
          <rect x="101" y="20" width="4" height="3.2" rx="1" fill="#fb7185" />
        </>
      )}

      {type === 'hatchback' && (
        <>
          <path d="M12 27 L17 14 L32 8 H68 L84 18 L97 21 L98 28 C98 30 96 31 94 31 H16 C14 31 12 29 12 27Z" fill={`url(#${id})`} stroke="rgba(15,23,42,0.18)" strokeWidth="0.9" />
          <path d="M35 11 H54 V18 H23 Z M58 11 H67 L79 18 H58 Z" fill={p.glass} opacity="0.78" />
          <rect x="12" y="21" width="4.5" height="2.5" rx="1" fill="#fef9c3" />
          <rect x="94" y="21" width="3.8" height="3" rx="1" fill="#fb7185" />
        </>
      )}

      {type === 'ev' && (
        <>
          <path d="M6 28 C9 19 22 10 38 8 H68 C79 8 90 15 100 20 C103 21 105 24 105 28 C105 30 103 31 101 31 H11 C8 31 6 30 6 28Z" fill={`url(#${id})`} stroke="rgba(15,23,42,0.18)" strokeWidth="0.9" />
          <path d="M39 11 H65 C74 11 81 15 86 18 H25 C29 14 33 11 39 11Z" fill={p.glass} opacity="0.78" />
          <path d="M55 15 L51 22 H55.5 L53.5 26.5 L61 19 H56.5 Z" fill="#fef08a" />
          <rect x="7" y="22" width="6" height="2" rx="1" fill="#bae6fd" />
          <rect x="99" y="21" width="5" height="2.2" rx="1" fill="#fb7185" />
        </>
      )}

      {type === 'sedan' && (
        <>
          <path d="M5 28 L10 20 L25 17 L38 8 H71 L84 17 L101 20 L104 28 C104 30 102 31 100 31 H10 C7 31 5 30 5 28Z" fill={`url(#${id})`} stroke="rgba(15,23,42,0.18)" strokeWidth="0.9" />
          <path d="M40 11 H56 V17 H29 Z M60 11 H69 L80 17 H60 Z" fill={p.glass} opacity="0.78" />
          <rect x="6" y="22" width="5" height="2.4" rx="1" fill="#fef9c3" />
          <rect x="99" y="21" width="4.5" height="2.8" rx="1" fill="#fb7185" />
        </>
      )}

      <circle cx="27" cy="31" r="6.8" fill="#0f172a" stroke="rgba(255,255,255,0.28)" strokeWidth="1" />
      <circle cx="27" cy="31" r="2.9" fill="#cbd5e1" opacity="0.9" />
      <circle cx="84" cy="31" r="6.8" fill="#0f172a" stroke="rgba(255,255,255,0.28)" strokeWidth="1" />
      <circle cx="84" cy="31" r="2.9" fill="#cbd5e1" opacity="0.9" />
    </svg>
  );
}
