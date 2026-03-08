import type { PatientSession, Patient } from '../models/types';
import './SessionDisplay.css';

interface SessionDisplayProps {
  sessions: PatientSession[];
  patients: Patient[];
}

function formatDate(iso: string | undefined): string {
  if (!iso) return '—';
  try {
    return new Date(iso).toLocaleString();
  } catch {
    return iso;
  }
}

function statusClass(status: string): string {
  switch (status) {
    case 'completed':
      return 'status-completed';
    case 'no_show':
      return 'status-no-show';
    default:
      return 'status-scheduled';
  }
}

export function SessionDisplay({ sessions, patients }: SessionDisplayProps) {
  const byPatient = new Map<string, Patient>();
  patients.forEach((p) => byPatient.set(p.patientId, p));

  if (sessions.length === 0) {
    return (
      <div className="session-display session-display-empty">
        <p>No sessions yet. Use the Demo EHR to trigger events.</p>
      </div>
    );
  }

  const sorted = [...sessions].sort(
    (a, b) =>
      new Date(b.lastUpdated).getTime() - new Date(a.lastUpdated).getTime()
  );

  return (
    <div className="session-display">
      <ul className="session-display-list">
        {sorted.map((s) => {
          const patient = byPatient.get(s.patientId);
          return (
            <li key={`${s.patientId}-${s.sessionId}`} className="session-card">
              <div className="session-header">
                <span className="session-id">Session {s.sessionId}</span>
                <span className={`session-status ${statusClass(s.status)}`}>
                  {s.status}
                </span>
              </div>
              <div className="session-meta">
                <span>Patient: {s.patientId}</span>
                {patient?.status === 'discharged' && (
                  <span className="patient-discharged">Inactive</span>
                )}
              </div>
              {s.scheduledAt && (
                <div className="session-detail">
                  Scheduled: {formatDate(s.scheduledAt)}
                </div>
              )}
              {s.completedAt && (
                <div className="session-detail">
                  Completed: {formatDate(s.completedAt)}
                </div>
              )}
              {s.summary && (
                <div className="session-detail session-summary">{s.summary}</div>
              )}
              {s.noShowReason && (
                <div className="session-detail session-no-show-reason">
                  Reason: {s.noShowReason}
                </div>
              )}
              <div className="session-footer">
                Updated: {formatDate(s.lastUpdated)}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
