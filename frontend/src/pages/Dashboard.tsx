import { useState, useEffect, useCallback, useRef } from 'react';
import { fetchSnapshot } from '../services/apiService';
import type { Snapshot } from '../models/types';
import { getPatientName, getSessionName, getMockPatients } from '../config/mapping';
import { SessionTable } from '../components/SessionTable';
import { Toast, type ToastItem } from '../components/Toast';
import './Dashboard.css';

const POLL_INTERVAL_MS = 2000;
const TOAST_DURATION_MS = 8000;
let toastId = 0;
function nextToastId() {
  return ++toastId;
}

function sessionKey(patientId: string, sessionId: string) {
  return `${patientId}:${sessionId}`;
}

/** Diff prev vs next snapshot and return toast messages for what changed. */
function getToastMessages(prev: Snapshot | null, next: Snapshot): { message: string; variant: ToastItem['variant'] }[] {
  const out: { message: string; variant: ToastItem['variant'] }[] = [];
  const prevPatientStatus = new Map<string, string>(prev?.patients.map((p) => [p.patientId, p.status]) ?? []);
  const prevSessionStatus = new Map<string, string>(
    prev?.sessions.map((s) => [sessionKey(s.patientId, s.sessionId), s.status]) ?? []
  );

  for (const p of next.patients) {
    if (p.status !== 'discharged') continue;
    const was = prevPatientStatus.get(p.patientId);
    if (was !== 'discharged') {
      out.push({ message: `${getPatientName(p.patientId)} discharged`, variant: 'discharged' });
    }
  }

  for (const s of next.sessions) {
    if (s.status !== 'completed' && s.status !== 'no_show') continue;
    const key = sessionKey(s.patientId, s.sessionId);
    const was = prevSessionStatus.get(key);
    if (was === s.status) continue;
    const patientName = getPatientName(s.patientId);
    const sessionName = getSessionName(s.sessionId);
    if (s.status === 'completed') {
      out.push({ message: `${patientName} completed ${sessionName}`, variant: 'success' });
    } else {
      out.push({ message: `${patientName} – No show: ${sessionName}`, variant: 'warning' });
    }
  }

  return out;
}

/** Build human-readable conflict message for red-flag toast (uses patient and session names, explains why it's incorrect). */
function getConflictToastMessage(snapshot: Snapshot): string {
  const patientId = snapshot.lastConflictPatientId ?? '';
  const sessionId = snapshot.lastConflictSessionId ?? '';
  const code = snapshot.lastConflictCode ?? '';
  const patientName = getPatientName(patientId);
  const sessionName = getSessionName(sessionId);
  switch (code) {
    case 'completed_cannot_no_show':
      return `Invalid request: cannot mark "${sessionName}" as no-show for ${patientName}. This session is already completed (patient attended).`;
    case 'session_event_patient_inactive':
      return `Invalid request: "${sessionName}" for ${patientName} was ignored because the patient is inactive (discharged).`;
    case 'session_event_patient_inactive_already_completed':
      return `Invalid request for ${patientName} – "${sessionName}": (1) Patient is inactive (discharged), so this request is incorrect. (2) This session was already completed.`;
    default:
      return `Invalid request for ${patientName} – ${sessionName}.`;
  }
}

export function Dashboard() {
  const [data, setData] = useState<Snapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const prevSnapshotRef = useRef<Snapshot | null>(null);
  const lastDuplicateAtShownRef = useRef<number | null>(null);
  const lastConflictAtShownRef = useRef<number | null>(null);

  const addToast = useCallback((message: string, variant: ToastItem['variant'] = 'info') => {
    const id = nextToastId();
    setToasts((prev) => [...prev, { id, message, variant }]);
  }, []);

  const removeToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const refresh = useCallback(async () => {
    try {
      setError(null);
      const snapshot = await fetchSnapshot();
      const prev = prevSnapshotRef.current;
      prevSnapshotRef.current = snapshot;
      if (prev !== null) {
        const items = getToastMessages(prev, snapshot);
        for (const { message, variant } of items) {
          addToast(message, variant);
        }
      }
      const dupAt = snapshot.lastDuplicateAt ?? null;
      if (dupAt != null && dupAt !== lastDuplicateAtShownRef.current) {
        lastDuplicateAtShownRef.current = dupAt;
        addToast('Duplicate request received', 'error');
      }
      const conflictAt = snapshot.lastConflictAt ?? null;
      if (conflictAt != null && conflictAt !== lastConflictAtShownRef.current) {
        lastConflictAtShownRef.current = conflictAt;
        addToast(getConflictToastMessage(snapshot), 'error');
      }
      setData(snapshot);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load');
    } finally {
      setLoading(false);
    }
  }, [addToast]);

  useEffect(() => {
    refresh();
    const id = setInterval(refresh, POLL_INTERVAL_MS);
    return () => clearInterval(id);
  }, [refresh]);

  return (
    <div className="dashboard">
      <Toast toasts={toasts} removeToast={removeToast} duration={TOAST_DURATION_MS} />
      <header className="dashboard-header">
        <h1>Medical System</h1>
      </header>
      <main className="dashboard-main">
        {error && (
          <div className="dashboard-error">
            {error}
            <p className="dashboard-error-hint">
              Make sure the backend is running on port 3001 (run <code>npm run dev:backend</code> from project root).
            </p>
          </div>
        )}
        {loading && !data && !error && <div className="dashboard-loading">Loading…</div>}
        <section className="dashboard-section">
          <h2>Patients &amp; Sessions</h2>
          {data ? (
            <SessionTable
              sessions={data.sessions}
              patients={
                data.patients.length === 0 && data.sessions.length === 0
                  ? getMockPatients()
                  : data.patients
              }
            />
          ) : (
            <div className="session-display session-display-empty">
              <p>{error ? 'Could not load data.' : 'No sessions yet. Use the Demo EHR to trigger events.'}</p>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
