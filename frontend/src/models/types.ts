export type SessionStatus = 'scheduled' | 'completed' | 'no_show';

export interface PatientSession {
  patientId: string;
  sessionId: string;
  status: SessionStatus;
  completedAt?: string;
  scheduledAt?: string;
  summary?: string;
  noShowReason?: string;
  lastUpdated: string;
}

export interface Patient {
  patientId: string;
  status: 'active' | 'discharged';
  dischargedAt?: string;
  dischargeReason?: string;
  /** True when patient has a no-show and should be flagged for outreach. */
  flaggedForOutreach?: boolean;
  lastUpdated: string;
}

export interface Snapshot {
  patients: Patient[];
  sessions: PatientSession[];
  /** Set when backend received a duplicate (idempotent) request; timestamp. */
  lastDuplicateAt?: number | null;
  /** Set when backend rejected an invalid transition (e.g. completed → no_show); timestamp. */
  lastConflictAt?: number | null;
  /** Patient ID for last conflict (frontend resolves to display name). */
  lastConflictPatientId?: string | null;
  /** Session ID for last conflict (frontend resolves to display name). */
  lastConflictSessionId?: string | null;
  /** Conflict code for building human-readable message (e.g. completed_cannot_no_show). */
  lastConflictCode?: string | null;
}
