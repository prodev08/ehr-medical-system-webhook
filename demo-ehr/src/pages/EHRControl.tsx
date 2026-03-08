import { useState, useCallback, useRef, useEffect } from 'react';
import { TriggerButton } from '../components/TriggerButton';
import { Toast, type ToastItem } from '../components/Toast';
import {
  PATIENT_OPTIONS,
  SESSION_OPTIONS,
  patientNameToPatientId,
  sessionNameToSessionId,
} from '../config/mapping';
import './EHRControl.css';

/** Snapshot from backend (patients + sessions) for pathway logic */
interface SnapshotSession {
  patientId: string;
  sessionId: string;
  status: string;
}
interface Snapshot {
  patients: { patientId: string; status: string }[];
  sessions: SnapshotSession[];
}

async function fetchSnapshot(): Promise<Snapshot | null> {
  try {
    const res = await fetch('/api/snapshot');
    if (!res.ok) return null;
    return (await res.json()) as Snapshot;
  } catch {
    return null;
  }
}

/** Care-pathway order: can't do session N without having completed sessions 0..N-1. Returns allowed session indices (0..6) for this patient. */
function getAllowedSessionIndices(patientId: string, sessions: SnapshotSession[]): number[] {
  const completedIndices = sessions
    .filter((s) => s.patientId === patientId && s.status === 'completed')
    .map((s) => SESSION_OPTIONS.findIndex((o) => o.id === s.sessionId))
    .filter((i) => i >= 0);
  const maxCompleted = completedIndices.length === 0 ? -1 : Math.max(...completedIndices);
  const nextIndex = Math.min(maxCompleted + 1, SESSION_OPTIONS.length - 1);
  return Array.from({ length: nextIndex + 1 }, (_, i) => i);
}

/** Patients who can still have sessions (not discharged). If snapshot is null, all patients are allowed. */
function getActivePatients(snapshot: Snapshot | null): typeof PATIENT_OPTIONS {
  if (!snapshot) return [...PATIENT_OPTIONS];
  const dischargedIds = new Set(
    snapshot.patients.filter((p) => p.status === 'discharged').map((p) => p.patientId)
  );
  return PATIENT_OPTIONS.filter((p) => !dischargedIds.has(p.id));
}

type EventType = 'session.completed' | 'session.no_show' | 'patient.discharged';

const EVENT_OPTIONS: { value: EventType; label: string }[] = [
  { value: 'session.completed', label: 'Session completed' },
  { value: 'session.no_show', label: 'Session no-show' },
  { value: 'patient.discharged', label: 'Patient discharged' },
];

async function triggerWebhook(payload: {
  event: string;
  idempotencyKey?: string;
  payload: Record<string, unknown>;
}): Promise<{ duplicate?: boolean }> {
  const res = await fetch('/webhooks/events', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error((data as { error?: string }).error || res.statusText);
  }
  return data as { duplicate?: boolean };
}

function getShortToastMessage(eventType: EventType, patientName: string): string {
  switch (eventType) {
    case 'session.completed':
      return 'Session Completed';
    case 'session.no_show':
      return 'No Show - Follow Up';
    case 'patient.discharged':
      return 'Patient Discharged';
    default:
      return 'Event sent';
  }
}

let toastId = 0;
function nextToastId() {
  return ++toastId;
}

/** Random item from array */
function pickRandom<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

/** Weighted random: mostly sessions, discharge rare (~75% completed, ~22% no_show, ~3% discharged) */
function pickRandomEventType(): EventType {
  const r = Math.random();
  if (r < 0.75) return 'session.completed';
  if (r < 0.97) return 'session.no_show';
  return 'patient.discharged';
}

/** Random delay between 2.5s and 6.5s for varied, realistic pacing */
function nextAutoDelayMs(): number {
  return 2500 + Math.random() * 4000;
}

export function EHRControl() {
  const [eventType, setEventType] = useState<EventType>('session.completed');
  const [patientName, setPatientName] = useState(PATIENT_OPTIONS[0].name);
  const [sessionName, setSessionName] = useState(SESSION_OPTIONS[0].name);
  const [message, setMessage] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [autoRunning, setAutoRunning] = useState(false);
  const autoTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const autoRunningRef = useRef(false);
  autoRunningRef.current = autoRunning;

  const patientId = patientNameToPatientId(patientName);
  const sessionId = sessionNameToSessionId(sessionName);

  const addToast = useCallback((message: string, variant: ToastItem['variant'] = 'success') => {
    const id = nextToastId();
    setToasts((prev) => [...prev, { id, message, variant }]);
  }, []);

  const removeToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const sendEvent = useCallback(
    async (useRandomIdempotency: boolean) => {
      const idempotencyKey = useRandomIdempotency
        ? `idem-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
        : eventType === 'patient.discharged'
          ? `idem-${eventType}-${patientId}`
          : `idem-${eventType}-${patientId}-${sessionId}`;
      let payload: Record<string, unknown>;
      switch (eventType) {
        case 'session.completed':
          payload = {
            patientId,
            sessionId,
            completedAt: new Date().toISOString(),
            summary: 'Demo checkup completed',
          };
          break;
        case 'session.no_show':
          payload = {
            patientId,
            sessionId,
            scheduledAt: new Date().toISOString(),
            reason: 'Demo no-show',
          };
          break;
        case 'patient.discharged':
          payload = {
            patientId,
            dischargedAt: new Date().toISOString(),
            reason: 'Demo discharge',
          };
          break;
        default:
          payload = {};
      }
      try {
        const data = await triggerWebhook({ event: eventType, idempotencyKey, payload });
        if (!data.duplicate) {
          addToast(getShortToastMessage(eventType, patientName), 'success');
        }
        setMessage('Event sent.');
        setTimeout(() => setMessage(null), 3000);
      } catch (e) {
        const errMsg = e instanceof Error ? e.message : 'Unknown error';
        setMessage('Error: ' + errMsg);
        addToast('Request failed', 'error');
      }
    },
    [eventType, patientId, sessionId, patientName, addToast]
  );

  useEffect(() => {
    if (!autoRunning) {
      if (autoTimeoutRef.current) {
        clearTimeout(autoTimeoutRef.current);
        autoTimeoutRef.current = null;
      }
      return;
    }

    async function runAuto() {
      const snapshot = await fetchSnapshot();
      const activePatients = getActivePatients(snapshot);
      if (activePatients.length === 0) {
        if (autoRunningRef.current) {
          autoTimeoutRef.current = setTimeout(runAuto, nextAutoDelayMs());
        }
        return;
      }

      const nextEventType = pickRandomEventType();
      const patient = pickRandom(activePatients);

      let session = SESSION_OPTIONS[0];
      if (nextEventType !== 'patient.discharged') {
        if (snapshot) {
          const allowedIndices = getAllowedSessionIndices(patient.id, snapshot.sessions);
          const allowedSessions = allowedIndices.length > 0
            ? allowedIndices.map((i) => SESSION_OPTIONS[i])
            : SESSION_OPTIONS;
          session = pickRandom(allowedSessions);
        } else {
          session = pickRandom(SESSION_OPTIONS);
        }
      }

      setEventType(nextEventType);
      setPatientName(patient.name);
      setSessionName(session.name);

      const payload =
        nextEventType === 'patient.discharged'
          ? { patientId: patient.id, dischargedAt: new Date().toISOString(), reason: 'Demo discharge' }
          : nextEventType === 'session.no_show'
            ? { patientId: patient.id, sessionId: session.id, scheduledAt: new Date().toISOString(), reason: 'Demo no-show' }
            : { patientId: patient.id, sessionId: session.id, completedAt: new Date().toISOString(), summary: 'Demo checkup' };

      const idempotencyKey = `idem-auto-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

      triggerWebhook({ event: nextEventType, payload, idempotencyKey }).then(
        (data) => {
          if (!data.duplicate) {
            addToast(getShortToastMessage(nextEventType, patient.name), 'success');
          }
        },
        () => addToast('Request failed', 'error')
      );

      if (autoRunningRef.current) {
        autoTimeoutRef.current = setTimeout(runAuto, nextAutoDelayMs());
      }
    }

    autoTimeoutRef.current = setTimeout(runAuto, nextAutoDelayMs());
    return () => {
      if (autoTimeoutRef.current) clearTimeout(autoTimeoutRef.current);
    };
  }, [autoRunning, addToast]);

  return (
    <div className="ehr-control">
      <Toast toasts={toasts} removeToast={removeToast} />
      <h1 className="ehr-control-title">Demo EHR – Control</h1>
      <p className="ehr-control-subtitle">
        Trigger events to simulate patient interactions. View results on the Frontend dashboard.
      </p>
      <div className="ehr-control-form">
        <label>
          Event type
          <select
            value={eventType}
            onChange={(e) => setEventType(e.target.value as EventType)}
          >
            {EVENT_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </label>
        <label>
          Patient name
          <select
            value={patientName}
            onChange={(e) => setPatientName(e.target.value)}
          >
            {PATIENT_OPTIONS.map((p) => (
              <option key={p.id} value={p.name}>
                {p.name}
              </option>
            ))}
          </select>
        </label>
        {eventType !== 'patient.discharged' && (
          <label>
            Session name
            <select
              value={sessionName}
              onChange={(e) => setSessionName(e.target.value)}
            >
              {SESSION_OPTIONS.map((s) => (
                <option key={s.id} value={s.name}>
                  {s.name}
                </option>
              ))}
            </select>
          </label>
        )}
        <div className="ehr-control-actions">
          <TriggerButton label="Send event" onClick={() => sendEvent(false)} variant="primary" />
          <span className="ehr-control-auto-wrap">
            <TriggerButton
              label={autoRunning ? 'Stop auto' : 'Start auto'}
              onClick={() => setAutoRunning((v) => !v)}
              variant={autoRunning ? 'danger' : 'secondary'}
            />
            <span className="ehr-control-auto-hint">Random patient & next allowed session (pathway order), ~2.5–6.5s</span>
          </span>
        </div>
      </div>
      {message && (
        <p className={`ehr-control-message ${message.startsWith('Error') ? 'error' : ''}`}>
          {message}
        </p>
      )}
    </div>
  );
}
