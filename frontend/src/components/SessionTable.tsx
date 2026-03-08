import type { PatientSession, Patient } from '../models/types';
import {
  SESSION_COLUMNS,
  SESSION_COLUMN_SHORT,
  PATIENT_ROW_ORDER,
  getPatientName,
  getSessionName,
  getPatientId,
  getSessionId,
} from '../config/mapping';
import './SessionTable.css';

interface SessionTableProps {
  sessions: PatientSession[];
  patients: Patient[];
}

function formatSessionStatusLabel(status: string): string {
  const labels: Record<string, string> = { completed: 'Completed', no_show: 'No show', scheduled: 'Scheduled' };
  return labels[status] ?? status;
}

const ICON_SIZE = 16;
const CONTACT_ICON_SIZE = 14;

function ContactForOutreachIcon({ disabled = false }: { disabled?: boolean }) {
  return (
    <span
      className={`session-table-contact-icon ${disabled ? 'session-table-contact-icon--disabled' : ''}`}
      role="img"
      aria-label={disabled ? 'No outreach needed' : 'Contact for reschedule or assistance'}
      title={disabled ? 'No outreach needed' : 'Reschedule or assist'}
    >
      <svg width={CONTACT_ICON_SIZE} height={CONTACT_ICON_SIZE} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
      </svg>
    </span>
  );
}

function SessionStatusIcon({ status }: { status: string | null }) {
  const displayStatus = status ?? 'scheduled';
  if (displayStatus === 'completed') {
    return (
      <span className="session-table-status-icon" role="img" aria-label="Completed">
        <svg width={ICON_SIZE} height={ICON_SIZE} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M20 6L9 17l-5-5" />
        </svg>
      </span>
    );
  }
  if (displayStatus === 'no_show') {
    return (
      <span className="session-table-status-icon" role="img" aria-label="No show">
        <svg width={ICON_SIZE} height={ICON_SIZE} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="10" />
          <path d="M4.9 4.9l14.2 14.2" />
        </svg>
      </span>
    );
  }
  return (
    <span className="session-table-status-icon" role="img" aria-label="Scheduled">
      <svg width={ICON_SIZE} height={ICON_SIZE} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="10" />
        <path d="M12 6v6l4 2" />
      </svg>
    </span>
  );
}

export function SessionTable({ sessions, patients }: SessionTableProps) {
  const sessionsByPatientAndType = new Map<string, Map<string, PatientSession>>();

  for (const s of sessions) {
    const key = s.patientId;
    if (!sessionsByPatientAndType.has(key)) {
      sessionsByPatientAndType.set(key, new Map());
    }
    sessionsByPatientAndType.get(key)!.set(s.sessionId, s);
  }

  const byPatientId = new Map(patients.map((p) => [p.patientId, p]));

  const hasNoShow = (m: Map<string, PatientSession> | undefined) =>
    m ? [...m.values()].some((s) => s.status === 'no_show') : false;
  const completedCount = (patientId: string) => {
    const m = sessionsByPatientAndType.get(patientId);
    return m ? [...m.values()].filter((s) => s.status === 'completed').length : 0;
  };

  const rowData: { patientId: string; patientName: string; rowIndex: number }[] = [
    ...PATIENT_ROW_ORDER.map((name, i) => ({ patientId: getPatientId(name), patientName: name, rowIndex: i + 1 })),
    ...patients
      .filter((p) => !(PATIENT_ROW_ORDER as readonly string[]).includes(getPatientName(p.patientId)))
      .map((p, i) => ({ patientId: p.patientId, patientName: getPatientName(p.patientId), rowIndex: PATIENT_ROW_ORDER.length + i + 1 })),
  ];

  return (
    <div className="session-table-wrap">
      <table className="session-table">
        <thead>
          <tr>
            <th className="session-table-no-col">No</th>
            <th className="session-table-patient-col">Patient</th>
            <th className="session-table-status-col">Status</th>
            <th className="session-table-needs-outreach-col" title="Contact if patient has no-show">Outreach</th>
            {SESSION_COLUMNS.map((name) => (
              <th key={name} title={name} className="session-table-session-sub">
                {SESSION_COLUMN_SHORT[name] ?? name}
              </th>
            ))}
            <th className="session-table-count-col" title="Completed sessions">Count</th>
          </tr>
        </thead>
        <tbody>
          {rowData.map(({ patientId, patientName, rowIndex }) => {
            const patient = byPatientId.get(patientId);
            const sessionMap = sessionsByPatientAndType.get(patientId);
            const isDischarged = patient?.status === 'discharged';
            const isOutreach = !isDischarged && hasNoShow(sessionMap);
            const rowTitle = isDischarged ? 'Patient inactive' : undefined;
            const count = completedCount(patientId);
            return (
              <tr key={patientId} className={isDischarged ? 'session-table-row--discharged' : undefined}>
                <td className="session-table-no-col" title={rowTitle}>{rowIndex}</td>
                <td className="session-table-patient-col" title={rowTitle}>
                  <span className="session-table-patient-name">{patientName}</span>
                </td>
                <td className="session-table-status-col" title={rowTitle}>
                  <span className={`session-table-status session-table-status--${isDischarged ? 'inactive' : 'active'}`}>
                    {isDischarged ? 'Inactive' : 'Active'}
                  </span>
                </td>
                <td className="session-table-needs-outreach-col" title={rowTitle ?? (isOutreach ? 'Reschedule or assist' : undefined)}>
                  <ContactForOutreachIcon disabled={!isOutreach} />
                </td>
                {SESSION_COLUMNS.map((sessionName) => {
                  const session = sessionMap?.get(getSessionId(sessionName));
                  const status = session?.status ?? null;
                  const cellTitle = isDischarged ? rowTitle : (session ? `${getSessionName(session.sessionId)}: ${formatSessionStatusLabel(session.status)}` : `${getSessionName(getSessionId(sessionName))}: Scheduled`);
                  return (
                    <td key={sessionName} className={`session-table-cell session-table-cell--${status ?? 'scheduled'}`} title={cellTitle}>
                      <SessionStatusIcon status={status} />
                    </td>
                  );
                })}
                <td className="session-table-count-col" title={rowTitle ?? (count ? `${count} completed` : undefined)}>{count}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
