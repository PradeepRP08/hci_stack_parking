import React from 'react';
import { VEHICLE_CATALOG } from '../core/towerRules';

export function CarSilhouette({ type = 'sedan', className = 'w-14 h-7', color }) {
  const fill = color || VEHICLE_CATALOG[type]?.accent || '#1d4ed8';

  if (type === 'suv') {
    return (
      <svg viewBox="0 0 96 42" className={className} aria-hidden="true">
        <path
          d="M8 28 L12 18 L24 10 H68 L82 18 L89 21 L90 29 C90 31 88 32 86 32 H11 C9 32 8 31 8 28Z"
          fill={fill}
        />
        <path d="M27 13 H47 V20 H18 Z M51 13 H67 L77 20 H51 Z" fill="#e2e8f0" opacity="0.92" />
        <rect x="6" y="23" width="5" height="3" rx="1" fill="#fde047" />
        <circle cx="24" cy="32" r="6.5" fill="#0f172a" />
        <circle cx="24" cy="32" r="2.8" fill="#cbd5e1" />
        <circle cx="71" cy="32" r="6.5" fill="#0f172a" />
        <circle cx="71" cy="32" r="2.8" fill="#cbd5e1" />
      </svg>
    );
  }

  if (type === 'hatchback') {
    return (
      <svg viewBox="0 0 96 42" className={className} aria-hidden="true">
        <path
          d="M14 28 L18 16 L31 11 H60 L74 20 L84 22 L85 29 C85 31 83 32 81 32 H17 C15 32 14 31 14 28Z"
          fill={fill}
        />
        <path d="M33 14 H48 V21 H23 Z M52 14 H59 L69 21 H52 Z" fill="#e2e8f0" opacity="0.92" />
        <circle cx="29" cy="32" r="6" fill="#0f172a" />
        <circle cx="29" cy="32" r="2.5" fill="#cbd5e1" />
        <circle cx="69" cy="32" r="6" fill="#0f172a" />
        <circle cx="69" cy="32" r="2.5" fill="#cbd5e1" />
      </svg>
    );
  }

  if (type === 'ev') {
    return (
      <svg viewBox="0 0 96 42" className={className} aria-hidden="true">
        <path
          d="M8 29 C10 21 20 13 33 11 H58 C68 11 77 18 85 22 C88 23 89 26 89 29 C89 31 87 32 85 32 H12 C10 32 8 31 8 29Z"
          fill={fill}
        />
        <path d="M34 14 H56 C63 14 69 18 73 21 H24 C27 17 30 14 34 14Z" fill="#e0e7ff" opacity="0.92" />
        <path d="M47 19 L43 26 H47 L45 30 L52 23 H48 Z" fill="#fde047" />
        <circle cx="25" cy="32" r="6" fill="#0f172a" />
        <circle cx="25" cy="32" r="2.6" fill="#a5b4fc" />
        <circle cx="71" cy="32" r="6" fill="#0f172a" />
        <circle cx="71" cy="32" r="2.6" fill="#a5b4fc" />
      </svg>
    );
  }

  // Default: Sedan
  return (
    <svg viewBox="0 0 96 42" className={className} aria-hidden="true">
      <path
        d="M7 29 L11 22 L23 19 L34 11 H62 L73 19 L87 22 L89 29 C89 31 87 32 85 32 H11 C9 32 7 31 7 29Z"
        fill={fill}
      />
      <path d="M36 14 H50 V20 H27 Z M54 14 H61 L69 20 H54 Z" fill="#e2e8f0" opacity="0.92" />
      <circle cx="25" cy="32" r="6" fill="#0f172a" />
      <circle cx="25" cy="32" r="2.6" fill="#cbd5e1" />
      <circle cx="70" cy="32" r="6" fill="#0f172a" />
      <circle cx="70" cy="32" r="2.6" fill="#cbd5e1" />
    </svg>
  );
}
