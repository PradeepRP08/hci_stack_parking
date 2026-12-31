import { BAY_COLUMNS, TOWER_LEVELS, TOWER_LIMITS } from './towerRules.js';

export const QUICK_SAMPLE_VEHICLES = [
  { plate: 'TN-38-PR-5102', type: 'sedan', owner: 'Pradeep K.' },
  { plate: 'TN-07-EV-2840', type: 'ev', owner: 'Keerthi R.' },
  { plate: 'KA-01-SZ-8891', type: 'suv', owner: 'Siddharth M.' },
  { plate: 'TN-45-HB-1490', type: 'hatchback', owner: 'Aishwarya N.' },
];

export function buildInitialBays() {
  const now = Date.now();
  const preset = {
    'L1-B': {
      status: 'occupied',
      vehicle: {
        plate: 'KA-01-MP-7740',
        type: 'sedan',
        owner: 'Naveen T.',
        heightM: 1.48,
        lengthM: 4.58,
        weightKg: 1520,
        parkedAt: now - 1000 * 60 * 112,
        ticketId: 'SB-4108',
      },
    },
    'L2-A': {
      status: 'occupied',
      vehicle: {
        plate: 'TN-38-KJ-4821',
        type: 'suv',
        owner: 'Harish B.',
        heightM: 1.85,
        lengthM: 4.72,
        weightKg: 2150,
        parkedAt: now - 1000 * 60 * 78,
        ticketId: 'SB-4112',
      },
    },
    'L2-C': {
      status: 'occupied',
      vehicle: {
        plate: 'TN-04-EV-3109',
        type: 'ev',
        owner: 'Divya L.',
        heightM: 1.62,
        lengthM: 4.45,
        weightKg: 1880,
        parkedAt: now - 1000 * 60 * 44,
        ticketId: 'SB-4119',
      },
    },
    'L3-B': {
      status: 'reserved',
      reservation: {
        plate: 'TN-37-AB-9012',
        type: 'sedan',
        owner: 'Gayathri S.',
        window: 'Next 2 Hours',
      },
    },
    'L4-A': {
      status: 'occupied',
      vehicle: {
        plate: 'TN-09-DX-6614',
        type: 'sedan',
        owner: 'Kiran P.',
        heightM: 1.48,
        lengthM: 4.58,
        weightKg: 1520,
        parkedAt: now - 1000 * 60 * 165,
        ticketId: 'SB-4095',
      },
    },
    'L5-C': {
      status: 'occupied',
      vehicle: {
        plate: 'TN-14-RQ-2258',
        type: 'hatchback',
        owner: 'Sneha G.',
        heightM: 1.52,
        lengthM: 3.99,
        weightKg: 1180,
        parkedAt: now - 1000 * 60 * 28,
        ticketId: 'SB-4124',
      },
    },
    'L6-A': {
      status: 'maintenance',
      note: 'Annual hydraulic rail calibration',
    },
  };

  const bays = [];
  for (const level of TOWER_LEVELS) {
    for (const column of BAY_COLUMNS) {
      const id = `L${level}-${column}`;
      const supportsSuv = level <= 3;
      const hasEvCharger = level <= 3 && column === 'C';
      const limits = supportsSuv ? TOWER_LIMITS.heavy : TOWER_LIMITS.compact;
      const entry = preset[id];

      bays.push({
        id,
        level,
        column,
        supportsSuv,
        hasEvCharger,
        maxHeightM: limits.maxHeightM,
        maxLengthM: limits.maxLengthM,
        maxWeightKg: limits.maxWeightKg,
        status: entry?.status || 'available',
        vehicle: entry?.vehicle || null,
        reservation: entry?.reservation || null,
        note: entry?.note || '',
      });
    }
  }
  return bays;
}

export function buildInitialActivity() {
  return [
    {
      id: 'act-1',
      plate: 'TN-14-RQ-2258',
      vehicleType: 'hatchback',
      bayId: 'L5-C',
      event: 'Parked',
      timestamp: '09:02 AM',
      amount: null,
    },
    {
      id: 'act-2',
      plate: 'TN-37-AB-9012',
      vehicleType: 'sedan',
      bayId: 'L3-B',
      event: 'Reserved',
      timestamp: '08:51 AM',
      amount: null,
    },
    {
      id: 'act-3',
      plate: 'TN-04-EV-3109',
      vehicleType: 'ev',
      bayId: 'L2-C',
      event: 'Parked',
      timestamp: '08:42 AM',
      amount: null,
    },
    {
      id: 'act-4',
      plate: 'TN-01-CD-5520',
      vehicleType: 'sedan',
      bayId: 'L1-A',
      event: 'Exited',
      timestamp: '08:19 AM',
      amount: 94,
    },
    {
      id: 'act-5',
      plate: 'TN-38-KJ-4821',
      vehicleType: 'suv',
      bayId: 'L2-A',
      event: 'Parked',
      timestamp: '08:08 AM',
      amount: null,
    },
  ];
}
