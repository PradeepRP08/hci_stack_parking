export const TOWER_LEVELS = [6, 5, 4, 3, 2, 1]; // Rendered top (L6) to bottom (L1)
export const BAY_COLUMNS = ['A', 'B', 'C'];

export const TOWER_LIMITS = {
  heavy: { maxHeightM: 2.05, maxLengthM: 5.1, maxWeightKg: 2500, label: 'Heavy / SUV (L1–L3)' },
  compact: { maxHeightM: 1.65, maxLengthM: 5.1, maxWeightKg: 1750, label: 'Compact (L4–L6)' },
};

export const VEHICLE_CATALOG = {
  hatchback: {
    id: 'hatchback',
    name: 'Hatchback',
    tagline: 'City compact',
    heightM: 1.52,
    lengthM: 3.99,
    weightKg: 1180,
    baseFee: 40,
    hourlyRate: 25,
    evChargeFee: 0,
    accent: '#059669',
    softBg: 'bg-emerald-50 border-emerald-200 text-emerald-800',
  },
  sedan: {
    id: 'sedan',
    name: 'Sedan',
    tagline: 'Standard saloon',
    heightM: 1.48,
    lengthM: 4.58,
    weightKg: 1520,
    baseFee: 50,
    hourlyRate: 30,
    evChargeFee: 0,
    accent: '#1d4ed8',
    softBg: 'bg-blue-50 border-blue-200 text-blue-800',
  },
  suv: {
    id: 'suv',
    name: 'SUV / MPV',
    tagline: 'High clearance (L1–L3)',
    heightM: 1.85,
    lengthM: 4.72,
    weightKg: 2150,
    baseFee: 70,
    hourlyRate: 45,
    evChargeFee: 0,
    accent: '#d97706',
    softBg: 'bg-amber-50 border-amber-200 text-amber-800',
  },
  ev: {
    id: 'ev',
    name: 'Electric (EV)',
    tagline: 'Auto-prefers Bay C chargers',
    heightM: 1.62,
    lengthM: 4.45,
    weightKg: 1880,
    baseFee: 50,
    hourlyRate: 35,
    evChargeFee: 40,
    accent: '#4f46e5',
    softBg: 'bg-indigo-50 border-indigo-200 text-indigo-800',
  },
};

export const VEHICLE_LIST = Object.values(VEHICLE_CATALOG);

export function formatPlate(raw) {
  return (raw || '').toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 14);
}

export function formatCurrency(amount) {
  return `₹${Number(amount || 0).toLocaleString('en-IN')}`;
}

export function evaluateBayCompatibility(bay, vehicleType, dimensions = null) {
  if (!bay) return { allowed: false, message: 'Bay not found.' };
  if (bay.status !== 'available') {
    return { allowed: false, message: `Bay ${bay.id} is currently ${bay.status}.` };
  }

  const spec = VEHICLE_CATALOG[vehicleType] || VEHICLE_CATALOG.sedan;
  const h = Number(dimensions?.heightM ?? spec.heightM);
  const l = Number(dimensions?.lengthM ?? spec.lengthM);
  const w = Number(dimensions?.weightKg ?? spec.weightKg);

  if (Number.isNaN(h) || Number.isNaN(l) || Number.isNaN(w) || h <= 0 || l <= 0 || w <= 0) {
    return { allowed: false, message: 'Enter valid positive vehicle dimensions.' };
  }
  if (h > bay.maxHeightM) {
    return {
      allowed: false,
      message: `Height ${h.toFixed(2)}m exceeds ${bay.id} ceiling (${bay.maxHeightM.toFixed(2)}m). Choose L1–L3.`,
    };
  }
  if (l > bay.maxLengthM) {
    return {
      allowed: false,
      message: `Length ${l.toFixed(2)}m exceeds tower length cap (${bay.maxLengthM.toFixed(2)}m).`,
    };
  }
  if (w > bay.maxWeightKg) {
    return {
      allowed: false,
      message: `Weight ${w}kg exceeds ${bay.id} pallet capacity (${bay.maxWeightKg}kg).`,
    };
  }
  if (vehicleType === 'suv' && !bay.supportsSuv) {
    return {
      allowed: false,
      message: `SUV class requires reinforced Levels 1–3. Level ${bay.level} is compact only.`,
    };
  }
  return { allowed: true, message: 'Clearance verified' };
}

export function chooseBestBay(bays, vehicleType, dimensions = null) {
  const viable = bays.filter((b) => evaluateBayCompatibility(b, vehicleType, dimensions).allowed);
  if (viable.length === 0) return null;

  viable.sort((a, b) => {
    if (vehicleType === 'ev' && a.hasEvCharger !== b.hasEvCharger) {
      return a.hasEvCharger ? -1 : 1;
    }
    if (a.level !== b.level) return a.level - b.level;
    return a.column.localeCompare(b.column);
  });
  return viable[0];
}

export function computeParkingInvoice(vehicle, nowTimestamp = Date.now()) {
  if (!vehicle) {
    return {
      elapsedMs: 0,
      totalSeconds: 0,
      minutes: 0,
      billableHours: 1,
      baseFee: 40,
      extraTimeFee: 0,
      evFee: 0,
      subtotal: 40,
      gst: 7,
      total: 47,
      nextSlabSec: 3600,
      parkedAt: nowTimestamp,
      exitAt: nowTimestamp,
    };
  }
  const spec = VEHICLE_CATALOG[vehicle.type] || VEHICLE_CATALOG.sedan;
  const elapsedMs = Math.max(0, nowTimestamp - vehicle.parkedAt);
  const totalSeconds = Math.floor(elapsedMs / 1000);
  const minutes = Math.floor(elapsedMs / 60000);
  const billableHours = Math.max(1, Math.ceil(Math.max(1, elapsedMs) / 3600000));
  const baseFee = spec.baseFee;
  const extraTimeFee = (billableHours - 1) * spec.hourlyRate;
  const evFee = vehicle.type === 'ev' ? spec.evChargeFee : 0;
  const subtotal = baseFee + extraTimeFee + evFee;
  const gst = Math.round(subtotal * 0.18);
  const total = subtotal + gst;
  const nextSlabMs = billableHours * 3600000 - elapsedMs;
  const nextSlabSec = Math.max(0, Math.ceil(nextSlabMs / 1000));

  return {
    elapsedMs,
    totalSeconds,
    minutes,
    billableHours,
    baseFee,
    extraTimeFee,
    evFee,
    subtotal,
    gst,
    total,
    nextSlabSec,
    parkedAt: vehicle.parkedAt,
    exitAt: nowTimestamp,
  };
}

export function estimateParkingCost(vehicleType, hours = 1) {
  const spec = VEHICLE_CATALOG[vehicleType] || VEHICLE_CATALOG.sedan;
  const billableHours = Math.max(1, Math.round(Number(hours) || 1));
  const baseFee = spec.baseFee;
  const extraTimeFee = (billableHours - 1) * spec.hourlyRate;
  const evFee = vehicleType === 'ev' ? spec.evChargeFee : 0;
  const subtotal = baseFee + extraTimeFee + evFee;
  const gst = Math.round(subtotal * 0.18);
  return {
    billableHours,
    baseFee,
    extraTimeFee,
    evFee,
    subtotal,
    gst,
    total: subtotal + gst,
  };
}

export function formatTimer(elapsedMs) {
  const totalSec = Math.max(0, Math.floor(elapsedMs / 1000));
  const hrs = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  const pad = (n) => String(n).padStart(2, '0');
  return `${pad(hrs)}:${pad(mins)}:${pad(secs)}`;
}

export function formatCountdown(totalSeconds) {
  const s = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatClockTime(timestampMs) {
  return new Date(timestampMs).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

export function formatOffsetBadge(offsetMs) {
  const totalMin = Math.round(offsetMs / 60000);
  if (totalMin <= 0) return '';
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  if (h === 0) return `+${m}m`;
  if (m === 0) return `+${h}h`;
  return `+${h}h ${m}m`;
}

export function formatDuration(totalMinutes) {
  const mins = Math.max(0, Math.floor(totalMinutes));
  if (mins === 0) return '<1m';
  const hrs = Math.floor(mins / 60);
  const rem = mins % 60;
  if (hrs === 0) return `${rem}m`;
  if (rem === 0) return `${hrs}h`;
  return `${hrs}h ${rem}m`;
}
