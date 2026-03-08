import type { Patient, PatientSession } from '../models/patientModel';

class Store {
  private patients: Map<string, Patient> = new Map();
  private sessions: Map<string, PatientSession> = new Map();
  private idempotencyProcessed: Set<string> = new Set();
  private lastDuplicateAt: number | null = null;
  private lastConflictAt: number | null = null;
  private lastConflictPatientId: string | null = null;
  private lastConflictSessionId: string | null = null;
  private lastConflictCode: string | null = null;

  private sessionKey(patientId: string, sessionId: string): string {
    return `${patientId}:${sessionId}`;
  }

  ensurePatient(patientId: string): Patient {
    let p = this.patients.get(patientId);
    if (!p) {
      p = {
        patientId,
        status: 'active',
        lastUpdated: new Date().toISOString(),
      };
      this.patients.set(patientId, p);
    }
    return p;
  }

  getPatient(patientId: string): Patient | undefined {
    return this.patients.get(patientId);
  }

  getAllPatients(): Patient[] {
    return Array.from(this.patients.values());
  }

  updatePatient(patient: Patient): void {
    patient.lastUpdated = new Date().toISOString();
    this.patients.set(patient.patientId, patient);
  }

  getSession(patientId: string, sessionId: string): PatientSession | undefined {
    return this.sessions.get(this.sessionKey(patientId, sessionId));
  }

  getAllSessions(): PatientSession[] {
    return Array.from(this.sessions.values());
  }

  getSessionsByPatient(patientId: string): PatientSession[] {
    return this.getAllSessions().filter((s) => s.patientId === patientId);
  }

  upsertSession(session: PatientSession): void {
    session.lastUpdated = new Date().toISOString();
    this.sessions.set(this.sessionKey(session.patientId, session.sessionId), session);
  }

  ensureSession(patientId: string, sessionId: string, scheduledAt?: string): PatientSession {
    const key = this.sessionKey(patientId, sessionId);
    let s = this.sessions.get(key);
    if (!s) {
      s = {
        patientId,
        sessionId,
        status: 'scheduled',
        scheduledAt,
        lastUpdated: new Date().toISOString(),
      };
      this.sessions.set(key, s);
    }
    return s;
  }

  wasIdempotencyKeyProcessed(key: string): boolean {
    return this.idempotencyProcessed.has(key);
  }

  markIdempotencyKeyProcessed(key: string): void {
    this.idempotencyProcessed.add(key);
  }

  recordDuplicate(): void {
    this.lastDuplicateAt = Date.now();
  }

  getLastDuplicateAt(): number | null {
    return this.lastDuplicateAt;
  }

  recordConflict(patientId: string, sessionId: string, code: string): void {
    this.lastConflictAt = Date.now();
    this.lastConflictPatientId = patientId;
    this.lastConflictSessionId = sessionId;
    this.lastConflictCode = code;
  }

  getLastConflict(): { at: number; patientId: string; sessionId: string; code: string } | null {
    if (
      this.lastConflictAt == null ||
      this.lastConflictPatientId == null ||
      this.lastConflictSessionId == null ||
      this.lastConflictCode == null
    )
      return null;
    return {
      at: this.lastConflictAt,
      patientId: this.lastConflictPatientId,
      sessionId: this.lastConflictSessionId,
      code: this.lastConflictCode,
    };
  }

  getSnapshot(): {
    patients: Patient[];
    sessions: PatientSession[];
    lastDuplicateAt: number | null;
    lastConflictAt: number | null;
    lastConflictPatientId: string | null;
    lastConflictSessionId: string | null;
    lastConflictCode: string | null;
  } {
    return {
      patients: this.getAllPatients(),
      sessions: this.getAllSessions(),
      lastDuplicateAt: this.lastDuplicateAt,
      lastConflictAt: this.lastConflictAt,
      lastConflictPatientId: this.lastConflictPatientId,
      lastConflictSessionId: this.lastConflictSessionId,
      lastConflictCode: this.lastConflictCode,
    };
  }

  reset(): void {
    this.patients.clear();
    this.sessions.clear();
    this.idempotencyProcessed.clear();
    this.lastDuplicateAt = null;
    this.lastConflictAt = null;
    this.lastConflictPatientId = null;
    this.lastConflictSessionId = null;
    this.lastConflictCode = null;
  }
}

export const store = new Store();
