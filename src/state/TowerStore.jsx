import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  VEHICLE_CATALOG,
  chooseBestBay,
  computeParkingInvoice,
  evaluateBayCompatibility,
  formatPlate,
} from '../core/towerRules';
import { buildInitialActivity, buildInitialBays } from '../core/seedTower';
import { playChime, speakCue } from '../core/feedback';

const TowerContext = createContext(null);

function clockLabel() {
  return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function makeDefaultDraft() {
  const base = VEHICLE_CATALOG.sedan;
  return {
    plate: '',
    type: 'sedan',
    owner: '',
    heightM: base.heightM,
    lengthM: base.lengthM,
    weightKg: base.weightKg,
    preferredBayId: null,
  };
}

export function TowerProvider({ children }) {
  const [view, setView] = useState('portal');
  const [session, setSession] = useState({
    authenticated: false,
    role: 'driver',
    userName: 'Guest Driver',
  });

  const [bays, setBays] = useState(buildInitialBays);
  const [draft, setDraft] = useState(makeDefaultDraft);
  const [activeTicket, setActiveTicket] = useState(null);
  const [pendingCheckout, setPendingCheckout] = useState(null);
  const [lastReceipt, setLastReceipt] = useState(null);
  const [activityLog, setActivityLog] = useState(buildInitialActivity);
  const [revenueToday, setRevenueToday] = useState(1840);
  const [emergencyLock, setEmergencyLock] = useState(false);

  const [lift, setLift] = useState({
    running: false,
    operation: null, // 'park' | 'retrieve' | 'relocate' | 'jog'
    phase: 'idle', // 'idle' | 'locking' | 'elevating' | 'transferring' | 'extracting' | 'descending'
    currentLevel: 0, // 0 = Ground Bay G, 1..6 = Stack levels
    targetBayId: null,
    originBayId: null,
    carryingPlate: null,
    carryingType: null,
    statusText: 'Carrier docked at Ground Bay G — Ready',
    etaSec: 0,
  });

  // Safety buffer so a vehicle never disappears if E-Stop fires mid-relocation
  const [heldInTransit, setHeldInTransit] = useState(null);

  // Accessibility & HCI feedback preferences
  const [realNow, setRealNow] = useState(() => Date.now());
  const [simOffsetMs, setSimOffsetMs] = useState(0);
  const nowMs = realNow + simOffsetMs;

  const [theme, setTheme] = useState(() => {
    if (typeof window === 'undefined') return 'dark';
    return window.localStorage.getItem('skybay-theme') === 'light' ? 'light' : 'dark';
  });
  const [soundOn, setSoundOn] = useState(true);
  const [voiceOn, setVoiceOn] = useState(false);
  const [highContrast, setHighContrast] = useState(false);
  const [largeTargets, setLargeTargets] = useState(false);
  const [notice, setNotice] = useState(null);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const root = document.documentElement;
    root.classList.toggle('theme-light', theme === 'light');
    root.classList.toggle('hc-mode', highContrast);
    root.style.colorScheme = highContrast ? 'dark' : theme;
    try {
      window.localStorage.setItem('skybay-theme', theme);
    } catch {
      // Ignore storage quota / privacy mode errors
    }
  }, [theme, highContrast]);

  const timerRef = useRef(null);
  const noticeTimerRef = useRef(null);
  const liveRef = useRef({});

  useEffect(() => {
    const id = setInterval(() => setRealNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  liveRef.current = {
    bays,
    emergencyLock,
    soundOn,
    voiceOn,
    lift,
    role: session.role,
    pendingCheckout,
    heldInTransit,
    nowMs,
  };

  const stopTimer = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const notify = useCallback((message, tone = 'info') => {
    if (noticeTimerRef.current) clearTimeout(noticeTimerRef.current);
    setNotice({ id: Date.now(), message, tone });
    noticeTimerRef.current = setTimeout(() => setNotice(null), 4000);
  }, []);

  const advanceTime = useCallback(
    (deltaMs) => {
      const nextReal = Date.now();
      setRealNow(nextReal);
      setSimOffsetMs((prev) => {
        const nextOffset = Math.max(0, prev + deltaMs);
        const targetNow = nextReal + nextOffset;
        setPendingCheckout((curr) =>
          curr ? { ...curr, invoice: computeParkingInvoice(curr.vehicle, targetNow) } : null
        );
        return nextOffset;
      });
      const mins = Math.round(deltaMs / 60000);
      const label = mins >= 60 ? `${mins / 60} hour${mins >= 120 ? 's' : ''}` : `${mins} min`;
      notify(`Clock advanced by +${label}. Prices recalculated live.`, 'info');
    },
    [notify]
  );

  const resetSimTime = useCallback(() => {
    const nextReal = Date.now();
    setRealNow(nextReal);
    setSimOffsetMs(0);
    setPendingCheckout((curr) =>
      curr ? { ...curr, invoice: computeParkingInvoice(curr.vehicle, nextReal) } : null
    );
    notify('Clock synced back to real time.', 'info');
  }, [notify]);

  const recordEvent = useCallback((item) => {
    setActivityLog((prev) => [
      { id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, timestamp: clockLabel(), ...item },
      ...prev,
    ]);
  }, []);

  const vocalize = useCallback((phrase) => {
    if (liveRef.current.voiceOn) speakCue(phrase, true);
  }, []);

  const metrics = useMemo(() => {
    const total = bays.length;
    const open = bays.filter((b) => b.status === 'available').length;
    const occupied = bays.filter((b) => b.status === 'occupied').length;
    const reserved = bays.filter((b) => b.status === 'reserved').length;
    const maintenance = bays.filter((b) => b.status === 'maintenance').length;
    const openSuv = bays.filter((b) => b.status === 'available' && b.supportsSuv).length;
    const openEv = bays.filter((b) => b.status === 'available' && b.hasEvCharger).length;
    const occupancyRate = Math.round((occupied / total) * 100);
    return { total, open, occupied, reserved, maintenance, openSuv, openEv, occupancyRate };
  }, [bays]);

  const enterAs = useCallback(
    (role, customName) => {
      const fallback = role === 'operator' ? 'Tower Engineer' : 'Guest Driver';
      setSession({
        authenticated: true,
        role,
        userName: (customName || '').trim() || fallback,
      });
      playChime('success', liveRef.current.soundOn);
      setView('overview');
    },
    []
  );

  const switchRole = useCallback(
    (role) => {
      setSession((prev) => ({
        ...prev,
        authenticated: true,
        role,
        userName: role === 'operator' ? 'Tower Engineer' : 'Guest Driver',
      }));
      playChime('motion', liveRef.current.soundOn);
      notify(`Switched workspace to ${role === 'operator' ? 'Tower Operator' : 'Driver'} mode.`, 'info');
      setView('overview');
    },
    [notify]
  );

  const searchOccupied = useCallback(
    (query) => {
      const q = (query || '').trim().toUpperCase();
      return bays.filter((b) => {
        if (b.status !== 'occupied' || !b.vehicle) return false;
        if (!q) return true;
        return (
          b.vehicle.plate.toUpperCase().includes(q) ||
          b.id.toUpperCase().includes(q) ||
          (b.vehicle.owner || '').toUpperCase().includes(q) ||
          (b.vehicle.ticketId || '').toUpperCase().includes(q)
        );
      });
    },
    [bays]
  );

  const searchReserved = useCallback(
    (query) => {
      const q = (query || '').trim().toUpperCase();
      return bays.filter((b) => {
        if (b.status !== 'reserved' || !b.reservation) return false;
        if (!q) return true;
        return (
          b.reservation.plate.toUpperCase().includes(q) ||
          b.id.toUpperCase().includes(q) ||
          (b.reservation.owner || '').toUpperCase().includes(q)
        );
      });
    },
    [bays]
  );

  const runParkSequence = useCallback(
    (payload, explicitBayId = null) => {
      if (liveRef.current.emergencyLock) {
        playChime('warning', liveRef.current.soundOn);
        notify('Emergency Lock is engaged. Reset tower from Safety console.', 'error');
        return false;
      }
      if (liveRef.current.lift.running) {
        notify('Elevator carrier is busy with another task.', 'warning');
        return false;
      }

      const plate = formatPlate(payload.plate);
      if (plate.length < 4) {
        playChime('warning', liveRef.current.soundOn);
        notify('Enter a valid license plate (at least 4 characters).', 'warning');
        return false;
      }

      const alreadyParked = liveRef.current.bays.find(
        (b) => b.status === 'occupied' && b.vehicle?.plate === plate
      );
      if (alreadyParked) {
        playChime('warning', liveRef.current.soundOn);
        notify(`${plate} is already parked in ${alreadyParked.id}.`, 'error');
        return false;
      }

      const spec = VEHICLE_CATALOG[payload.type] || VEHICLE_CATALOG.sedan;
      const dims = {
        heightM: Number(payload.heightM ?? spec.heightM),
        lengthM: Number(payload.lengthM ?? spec.lengthM),
        weightKg: Number(payload.weightKg ?? spec.weightKg),
      };

      const targetBay = explicitBayId
        ? liveRef.current.bays.find((b) => b.id === explicitBayId)
        : chooseBestBay(liveRef.current.bays, payload.type, dims);

      if (!targetBay) {
        playChime('warning', liveRef.current.soundOn);
        notify('No open bay satisfies this vehicle’s height, length, or weight limits.', 'error');
        return false;
      }

      const check = evaluateBayCompatibility(targetBay, payload.type, dims);
      if (!check.allowed) {
        playChime('warning', liveRef.current.soundOn);
        notify(check.message, 'error');
        return false;
      }

      const ticketId = `SB-${Math.floor(4200 + Math.random() * 5700)}`;
      const vehicleObj = {
        plate,
        type: payload.type,
        owner: (payload.owner || '').trim() || 'Walk-in Driver',
        heightM: dims.heightM,
        lengthM: dims.lengthM,
        weightKg: dims.weightKg,
        parkedAt: liveRef.current.nowMs,
        ticketId,
      };

      stopTimer();
      setView('shaft');
      playChime('motion', liveRef.current.soundOn);
      vocalize(`Parking ${plate} into Level ${targetBay.level}, Bay ${targetBay.column}.`);

      let level = 0;
      let phase = 'locking';

      setLift({
        running: true,
        operation: 'park',
        phase: 'locking',
        currentLevel: 0,
        targetBayId: targetBay.id,
        originBayId: 'G',
        carryingPlate: plate,
        carryingType: payload.type,
        statusText: `Bay G: Securing ${plate} on carrier pallet...`,
        etaSec: targetBay.level + 2,
      });

      timerRef.current = setInterval(() => {
        if (liveRef.current.emergencyLock) {
          stopTimer();
          return;
        }

        if (phase === 'locking') {
          phase = 'elevating';
          setLift((prev) => ({
            ...prev,
            phase: 'elevating',
            statusText: `Hoisting ${plate} toward Level ${targetBay.level}...`,
            etaSec: targetBay.level + 1,
          }));
        } else if (phase === 'elevating') {
          if (level < targetBay.level) {
            level += 1;
            setLift((prev) => ({
              ...prev,
              currentLevel: level,
              statusText: `Passing Level ${level} of ${targetBay.level}...`,
              etaSec: Math.max(1, targetBay.level - level + 1),
            }));
          } else {
            phase = 'transferring';
            setLift((prev) => ({
              ...prev,
              phase: 'transferring',
              statusText: `Shuttle sliding ${plate} into ${targetBay.id}...`,
              etaSec: 1,
            }));
          }
        } else {
          stopTimer();
          setBays((prev) =>
            prev.map((b) =>
              b.id === targetBay.id ? { ...b, status: 'occupied', vehicle: vehicleObj, reservation: null } : b
            )
          );
          setActiveTicket({
            ticketId,
            plate,
            bayId: targetBay.id,
            vehicleType: spec.name,
            issuedAt: clockLabel(),
          });
          setDraft(makeDefaultDraft());
          setLift({
            running: false,
            operation: null,
            phase: 'idle',
            currentLevel: 0,
            targetBayId: null,
            originBayId: null,
            carryingPlate: null,
            carryingType: null,
            statusText: `Docked at Ground Bay G — Last stored ${plate} at ${targetBay.id}`,
            etaSec: 0,
          });
          recordEvent({
            plate,
            vehicleType: payload.type,
            bayId: targetBay.id,
            event: 'Parked',
            amount: null,
          });
          playChime('success', liveRef.current.soundOn);
          vocalize(`Vehicle ${plate} securely stored at ${targetBay.id}. Ticket ${ticketId}.`);
          notify(`Stored ${plate} in ${targetBay.id} · Ticket ${ticketId}`, 'success');
        }
      }, 650);

      return true;
    },
    [notify, recordEvent, stopTimer, vocalize]
  );

  const dispatchPark = useCallback(
    (payload, explicitBayId = null) => {
      if (liveRef.current.role !== 'driver') {
        playChime('warning', liveRef.current.soundOn);
        notify('Switch to Driver mode to check in a walk-in vehicle.', 'warning');
        return false;
      }
      return runParkSequence(payload, explicitBayId);
    },
    [notify, runParkSequence]
  );

  const dispatchRetrieve = useCallback(
    (bayId) => {
      if (liveRef.current.emergencyLock) {
        playChime('warning', liveRef.current.soundOn);
        notify('Emergency Lock active. Reset system before retrieval.', 'error');
        return false;
      }
      if (liveRef.current.lift.running) {
        notify('Elevator carrier is currently busy.', 'warning');
        return false;
      }
      if (liveRef.current.pendingCheckout) {
        notify(`Finish checkout for ${liveRef.current.pendingCheckout.vehicle.plate} first.`, 'warning');
        setView('checkout');
        return false;
      }

      const bay = liveRef.current.bays.find((b) => b.id === bayId);
      if (!bay || bay.status !== 'occupied' || !bay.vehicle) {
        notify('Selected bay has no parked vehicle.', 'warning');
        return false;
      }

      const car = bay.vehicle;
      stopTimer();
      setView('shaft');
      playChime('motion', liveRef.current.soundOn);
      vocalize(`Retrieving ${car.plate} from Level ${bay.level}.`);

      let level = 0;
      let phase = 'elevating';

      setLift({
        running: true,
        operation: 'retrieve',
        phase: 'elevating',
        currentLevel: 0,
        targetBayId: bay.id,
        originBayId: bay.id,
        carryingPlate: null,
        carryingType: null,
        statusText: `Dispatching empty carrier to ${bay.id}...`,
        etaSec: bay.level * 2 + 1,
      });

      timerRef.current = setInterval(() => {
        if (liveRef.current.emergencyLock) {
          stopTimer();
          return;
        }

        if (phase === 'elevating') {
          if (level < bay.level) {
            level += 1;
            setLift((prev) => ({
              ...prev,
              currentLevel: level,
              statusText: `Ascending to Level ${level} / ${bay.level}...`,
              etaSec: bay.level - level + bay.level + 1,
            }));
          } else {
            phase = 'extracting';
            setLift((prev) => ({
              ...prev,
              phase: 'extracting',
              carryingPlate: car.plate,
              carryingType: car.type,
              statusText: `Extracting ${car.plate} from ${bay.id} onto carrier...`,
              etaSec: bay.level + 1,
            }));
          }
        } else if (phase === 'extracting') {
          phase = 'descending';
          setBays((prev) =>
            prev.map((b) => (b.id === bay.id ? { ...b, status: 'available', vehicle: null } : b))
          );
          setLift((prev) => ({
            ...prev,
            phase: 'descending',
            statusText: `Lowering ${car.plate} to Ground Exit Bay G...`,
            etaSec: level,
          }));
        } else {
          if (level > 0) {
            level -= 1;
            setLift((prev) => ({
              ...prev,
              currentLevel: level,
              statusText: level === 0 ? `Arrived at Ground Exit Bay G!` : `Descending through Level ${level}...`,
              etaSec: level,
            }));
          } else {
            stopTimer();
            const invoice = computeParkingInvoice(car, liveRef.current.nowMs);
            setPendingCheckout({ vehicle: car, fromBayId: bay.id, invoice });
            setLift({
              running: false,
              operation: null,
              phase: 'idle',
              currentLevel: 0,
              targetBayId: null,
              originBayId: null,
              carryingPlate: car.plate,
              carryingType: car.type,
              statusText: `${car.plate} ready at Ground Exit Bay G — Awaiting payment`,
              etaSec: 0,
            });
            playChime('success', liveRef.current.soundOn);
            vocalize(`${car.plate} is at Ground Bay G. Please complete payment.`);
            notify(`${car.plate} ready at Bay G. Proceed to Checkout.`, 'success');
            setView('checkout');
          }
        }
      }, 580);

      return true;
    },
    [notify, stopTimer, vocalize]
  );

  const relocateVehicle = useCallback(
    (sourceId, destId) => {
      if (liveRef.current.role !== 'operator') {
        playChime('warning', liveRef.current.soundOn);
        notify('Operator privileges required to relocate vehicles.', 'warning');
        return false;
      }
      if (liveRef.current.emergencyLock) {
        notify('Emergency Lock is engaged. Reset before moving vehicles.', 'error');
        return false;
      }
      if (liveRef.current.lift.running) {
        notify('Carrier is currently occupied.', 'warning');
        return false;
      }

      const origin = liveRef.current.bays.find((b) => b.id === sourceId);
      const dest = liveRef.current.bays.find((b) => b.id === destId);
      if (!origin || origin.status !== 'occupied' || !origin.vehicle) {
        notify('Origin bay does not hold a vehicle.', 'warning');
        return false;
      }
      const compat = evaluateBayCompatibility(dest, origin.vehicle.type, origin.vehicle);
      if (!compat.allowed) {
        playChime('warning', liveRef.current.soundOn);
        notify(compat.message, 'error');
        return false;
      }

      const car = origin.vehicle;
      stopTimer();
      setHeldInTransit({ vehicle: car, originBayId: sourceId, destBayId: destId });
      setBays((prev) =>
        prev.map((b) => (b.id === sourceId ? { ...b, status: 'available', vehicle: null } : b))
      );

      let level = origin.level;
      playChime('motion', liveRef.current.soundOn);
      vocalize(`Relocating ${car.plate} from ${sourceId} to ${destId}.`);

      setLift({
        running: true,
        operation: 'relocate',
        phase: 'elevating',
        currentLevel: level,
        originBayId: sourceId,
        targetBayId: destId,
        carryingPlate: car.plate,
        carryingType: car.type,
        statusText: `Moving ${car.plate}: ${sourceId} → ${destId}`,
        etaSec: Math.abs(dest.level - origin.level) + 1,
      });

      timerRef.current = setInterval(() => {
        if (liveRef.current.emergencyLock) {
          stopTimer();
          return;
        }

        if (level !== dest.level) {
          level += dest.level > level ? 1 : -1;
          setLift((prev) => ({
            ...prev,
            currentLevel: level,
            statusText: `Transferring ${car.plate} past Level ${level}...`,
            etaSec: Math.abs(dest.level - level) + 1,
          }));
        } else {
          stopTimer();
          setBays((prev) =>
            prev.map((b) => (b.id === destId ? { ...b, status: 'occupied', vehicle: car } : b))
          );
          setHeldInTransit(null);
          setLift({
            running: false,
            operation: null,
            phase: 'idle',
            currentLevel: 0,
            targetBayId: null,
            originBayId: null,
            carryingPlate: null,
            carryingType: null,
            statusText: `Docked at Ground Bay G — Relocated ${car.plate} to ${destId}`,
            etaSec: 0,
          });
          recordEvent({
            plate: car.plate,
            vehicleType: car.type,
            bayId: `${sourceId} → ${destId}`,
            event: 'Moved',
            amount: null,
          });
          playChime('success', liveRef.current.soundOn);
          notify(`Relocated ${car.plate} from ${sourceId} to ${destId}.`, 'success');
        }
      }, 580);

      return true;
    },
    [notify, recordEvent, stopTimer, vocalize]
  );

  const jogLift = useCallback(
    (direction) => {
      if (liveRef.current.role !== 'operator') {
        playChime('warning', liveRef.current.soundOn);
        notify('Operator role required for manual carrier control.', 'warning');
        return;
      }
      if (liveRef.current.emergencyLock) {
        playChime('warning', liveRef.current.soundOn);
        notify('Emergency Lock engaged! Reset tower first.', 'error');
        return;
      }
      if (liveRef.current.lift.running && liveRef.current.lift.operation !== 'jog') {
        notify('Carrier is executing an automated job.', 'warning');
        return;
      }

      stopTimer();
      let level = liveRef.current.lift.currentLevel;

      if (direction === 'home') {
        if (level === 0) {
          notify('Carrier is already docked at Ground Bay G.', 'info');
          return;
        }
        playChime('motion', liveRef.current.soundOn);
        setLift((prev) => ({
          ...prev,
          running: true,
          operation: 'jog',
          phase: 'descending',
          statusText: 'Homing carrier to Ground Bay G...',
          etaSec: level,
        }));
        timerRef.current = setInterval(() => {
          if (liveRef.current.emergencyLock) return stopTimer();
          level -= 1;
          if (level <= 0) {
            stopTimer();
            setLift((prev) => ({
              ...prev,
              running: false,
              operation: null,
              phase: 'idle',
              currentLevel: 0,
              etaSec: 0,
              statusText: 'Carrier homed at Ground Bay G',
            }));
          } else {
            setLift((prev) => ({
              ...prev,
              currentLevel: level,
              etaSec: level,
              statusText: `Lowering through Level ${level}...`,
            }));
          }
        }, 420);
        return;
      }

      const step = direction === 'up' || direction === 'step-up' ? 1 : -1;
      const singleStep = direction === 'step-up' || direction === 'step-down';
      const next = level + step;

      if (next < 0 || next > 6) {
        notify(step > 0 ? 'Already at top limit (Level 6).' : 'Already at bottom limit (Ground G).', 'info');
        return;
      }

      if (singleStep) {
        playChime('motion', liveRef.current.soundOn);
        setLift((prev) => ({
          ...prev,
          running: false,
          operation: null,
          phase: 'idle',
          currentLevel: next,
          etaSec: 0,
          statusText: next === 0 ? 'Carrier nudged to Ground Bay G' : `Carrier nudged to Level ${next}`,
        }));
        return;
      }

      playChime('motion', liveRef.current.soundOn);
      setLift((prev) => ({
        ...prev,
        running: true,
        operation: 'jog',
        phase: step > 0 ? 'elevating' : 'descending',
        statusText: step > 0 ? `Travelling up to L6...` : `Travelling down to Ground G...`,
        etaSec: step > 0 ? 6 - level : level,
      }));

      timerRef.current = setInterval(() => {
        if (liveRef.current.emergencyLock) return stopTimer();
        level += step;
        const reached = (step > 0 && level >= 6) || (step < 0 && level <= 0);
        if (reached) {
          stopTimer();
          setLift((prev) => ({
            ...prev,
            running: false,
            operation: null,
            phase: 'idle',
            currentLevel: level,
            etaSec: 0,
            statusText: level === 0 ? 'Carrier parked at Ground Bay G' : `Carrier parked at Level ${level}`,
          }));
        } else {
          setLift((prev) => ({
            ...prev,
            currentLevel: level,
            etaSec: step > 0 ? 6 - level : level,
            statusText: `Manual jog · Level ${level}`,
          }));
        }
      }, 500);
    },
    [notify, stopTimer]
  );

  const haltLift = useCallback(() => {
    if (liveRef.current.role !== 'operator') {
      notify('Operator privileges required to halt motion.', 'warning');
      return;
    }
    stopTimer();
    setLift((prev) => ({
      ...prev,
      running: false,
      operation: null,
      phase: 'idle',
      etaSec: 0,
      statusText: `Motion halted at ${prev.currentLevel === 0 ? 'Ground G' : `Level ${prev.currentLevel}`}`,
    }));
    playChime('warning', liveRef.current.soundOn);
    notify('Carrier motion halted manually.', 'warning');
  }, [notify, stopTimer]);

  const reserveBay = useCallback(
    (bayId, info) => {
      if (liveRef.current.role !== 'driver') {
        playChime('warning', liveRef.current.soundOn);
        notify('Switch to Driver mode to reserve bays.', 'warning');
        return false;
      }
      const bay = liveRef.current.bays.find((b) => b.id === bayId);
      const check = evaluateBayCompatibility(bay, info.type);
      if (!check.allowed) {
        playChime('warning', liveRef.current.soundOn);
        notify(check.message, 'error');
        return false;
      }
      const plate = formatPlate(info.plate);
      if (plate.length < 4) {
        notify('Enter a valid vehicle plate number to hold this bay.', 'warning');
        return false;
      }
      setBays((prev) =>
        prev.map((b) =>
          b.id === bayId
            ? {
                ...b,
                status: 'reserved',
                reservation: {
                  plate,
                  type: info.type,
                  owner: (info.owner || '').trim() || 'Advance Booking',
                  window: info.window || 'Next 1 Hour',
                },
              }
            : b
        )
      );
      recordEvent({ plate, vehicleType: info.type, bayId, event: 'Reserved', amount: null });
      playChime('success', liveRef.current.soundOn);
      vocalize(`Bay ${bayId} reserved for ${plate}.`);
      notify(`Reserved ${bayId} for ${plate}.`, 'success');
      return true;
    },
    [notify, recordEvent, vocalize]
  );

  const releaseReservation = useCallback(
    (bayId) => {
      setBays((prev) =>
        prev.map((b) =>
          b.id === bayId && b.status === 'reserved' ? { ...b, status: 'available', reservation: null } : b
        )
      );
      notify(`Cleared reservation on ${bayId}.`, 'info');
    },
    [notify]
  );

  const checkInReservation = useCallback(
    (bayId) => {
      if (liveRef.current.emergencyLock) {
        playChime('warning', liveRef.current.soundOn);
        notify('Emergency Lock is engaged. Reset tower first.', 'error');
        return;
      }
      if (liveRef.current.lift.running) {
        notify('Elevator carrier is currently busy.', 'warning');
        return;
      }
      const bay = liveRef.current.bays.find((b) => b.id === bayId);
      if (!bay || bay.status !== 'reserved' || !bay.reservation) return;
      const res = bay.reservation;
      setBays((prev) =>
        prev.map((b) => (b.id === bayId ? { ...b, status: 'available', reservation: null } : b))
      );
      setTimeout(() => {
        runParkSequence({ plate: res.plate, type: res.type, owner: res.owner }, bayId);
      }, 60);
    },
    [notify, runParkSequence]
  );

  const settleInvoice = useCallback(
    (method = 'UPI') => {
      if (liveRef.current.role !== 'driver') {
        notify('Checkout payments are handled in Driver mode.', 'warning');
        return;
      }
      const current = liveRef.current.pendingCheckout;
      if (!current) return;

      const receipt = {
        receiptId: `SBR-${Math.floor(100000 + Math.random() * 900000)}`,
        plate: current.vehicle.plate,
        owner: current.vehicle.owner,
        vehicleType: VEHICLE_CATALOG[current.vehicle.type]?.name || current.vehicle.type,
        bayId: current.fromBayId,
        method,
        paidAt: clockLabel(),
        ...current.invoice,
      };
      setRevenueToday((sum) => sum + current.invoice.total);
      setLastReceipt(receipt);
      setPendingCheckout(null);
      setLift((prev) => ({
        ...prev,
        carryingPlate: null,
        carryingType: null,
        statusText: `Boom barrier opened — ${current.vehicle.plate} exited cleanly`,
      }));
      recordEvent({
        plate: current.vehicle.plate,
        vehicleType: current.vehicle.type,
        bayId: current.fromBayId,
        event: 'Exited',
        amount: current.invoice.total,
      });
      playChime('success', liveRef.current.soundOn);
      vocalize(`Payment confirmed via ${method}. Exit gate is open. Drive safely.`);
      notify(`Paid ₹${current.invoice.total} via ${method} · Gate Open!`, 'success');
    },
    [notify, recordEvent, vocalize]
  );

  const toggleMaintenance = useCallback(
    (bayId) => {
      if (liveRef.current.role !== 'operator') {
        playChime('warning', liveRef.current.soundOn);
        notify('Operator role required to toggle bay maintenance.', 'warning');
        return;
      }
      setBays((prev) =>
        prev.map((b) => {
          if (b.id !== bayId) return b;
          if (b.status === 'occupied') {
            notify('Retrieve the parked vehicle before locking this bay for maintenance.', 'warning');
            return b;
          }
          const next = b.status === 'maintenance' ? 'available' : 'maintenance';
          notify(`${bayId} set to ${next === 'maintenance' ? 'Service Lock' : 'Available'}.`, 'info');
          return {
            ...b,
            status: next,
            reservation: null,
            note: next === 'maintenance' ? 'Locked by Tower Operator' : '',
          };
        })
      );
    },
    [notify]
  );

  const engageEStop = useCallback(() => {
    stopTimer();
    setEmergencyLock(true);
    setLift((prev) => ({
      ...prev,
      running: false,
      phase: 'idle',
      etaSec: 0,
      statusText: 'EMERGENCY STOP ENGAGED — Brakes & hoist locked',
    }));
    playChime('alarm', liveRef.current.soundOn);
    vocalize('Emergency stop activated. All tower drives locked.');
    notify('Emergency Stop engaged! All motors locked.', 'error');
  }, [notify, stopTimer, vocalize]);

  const clearEStop = useCallback(() => {
    if (liveRef.current.role !== 'operator') {
      playChime('warning', liveRef.current.soundOn);
      notify('Only a Tower Operator can clear Emergency Lock.', 'error');
      return;
    }
    stopTimer();
    // Safety recovery: if a vehicle was mid-relocation when E-Stop hit, return it safely to origin bay
    const transit = liveRef.current.heldInTransit;
    if (transit) {
      setBays((prev) =>
        prev.map((b) =>
          b.id === transit.originBayId ? { ...b, status: 'occupied', vehicle: transit.vehicle } : b
        )
      );
      setHeldInTransit(null);
      notify(`Safety recovery restored ${transit.vehicle.plate} to ${transit.originBayId}.`, 'info');
    }

    setEmergencyLock(false);
    setLift({
      running: false,
      operation: null,
      phase: 'idle',
      currentLevel: 0,
      targetBayId: null,
      originBayId: null,
      carryingPlate: null,
      carryingType: null,
      statusText: 'Carrier docked at Ground Bay G — Safety check passed',
      etaSec: 0,
    });
    playChime('success', liveRef.current.soundOn);
    vocalize('Safety interlocks cleared. Tower back online.');
    notify('Emergency lock cleared. Tower operational.', 'success');
  }, [notify, stopTimer, vocalize]);

  const resetDemo = useCallback(() => {
    if (liveRef.current.role !== 'operator') return;
    stopTimer();
    setBays(buildInitialBays());
    setActivityLog(buildInitialActivity());
    setDraft(makeDefaultDraft());
    setActiveTicket(null);
    setPendingCheckout(null);
    setLastReceipt(null);
    setHeldInTransit(null);
    setEmergencyLock(false);
    setSimOffsetMs(0);
    setRevenueToday(1840);
    setLift({
      running: false,
      operation: null,
      phase: 'idle',
      currentLevel: 0,
      targetBayId: null,
      originBayId: null,
      carryingPlate: null,
      carryingType: null,
      statusText: 'Carrier docked at Ground Bay G — Ready',
      etaSec: 0,
    });
    notify('Demo tower reset to initial state.', 'info');
  }, [notify, stopTimer]);

  useEffect(() => {
    return () => {
      stopTimer();
      if (noticeTimerRef.current) clearTimeout(noticeTimerRef.current);
    };
  }, [stopTimer]);

  const value = {
    view,
    setView,
    session,
    enterAs,
    switchRole,
    bays,
    metrics,
    draft,
    setDraft,
    activeTicket,
    setActiveTicket,
    pendingCheckout,
    lastReceipt,
    setLastReceipt,
    activityLog,
    revenueToday,
    emergencyLock,
    heldInTransit,
    lift,
    nowMs,
    simOffsetMs,
    advanceTime,
    resetSimTime,
    theme,
    setTheme,
    toggleTheme,
    soundOn,
    setSoundOn,
    voiceOn,
    setVoiceOn,
    highContrast,
    setHighContrast,
    largeTargets,
    setLargeTargets,
    notice,
    notify,
    searchOccupied,
    searchReserved,
    dispatchPark,
    dispatchRetrieve,
    relocateVehicle,
    jogLift,
    haltLift,
    reserveBay,
    releaseReservation,
    checkInReservation,
    settleInvoice,
    toggleMaintenance,
    engageEStop,
    clearEStop,
    resetDemo,
  };

  return <TowerContext.Provider value={value}>{children}</TowerContext.Provider>;
}

export function useTower() {
  const ctx = useContext(TowerContext);
  if (!ctx) throw new Error('useTower must be used within TowerProvider');
  return ctx;
}
