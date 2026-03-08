import type { Patient } from '../models/types';

/** Patient/session ID ↔ display name. Keep in sync with demo-ehr mapping. */

export const PATIENT_ID_TO_NAME: Record<string, string> = {
  P001: 'John Doe',
  P002: 'Jane Smith',
  P003: 'Tom Brown',
  P004: 'Emily Clark',
  P005: 'Alice Walker',
  P006: 'Charlie King',
  P007: 'David Lee',
  P008: 'Grace Carter',
  P009: 'Hannah Hill',
  P010: 'Isaac Adams',
  P011: 'Jack White',
  P012: 'Katherine Hall',
  P013: 'Liam Johnson',
  P014: 'Megan Scott',
  P015: 'Oliver Harris',
  P016: 'Nora Wilson',
  P017: 'Peter Martinez',
  P018: 'Quinn Taylor',
  P019: 'Rachel Green',
  P020: 'Samuel Moore',
  P021: 'Tina Davis',
  P022: 'Victor Rodriguez',
  P023: 'Wendy Baker',
  P024: 'Xavier Collins',
  P025: 'Yvonne Phillips',
};

export const SESSION_ID_TO_NAME: Record<string, string> = {
  S001: 'Initial Assessment',
  S002: 'Consultation',
  S003: 'Emergency Care',
  S004: 'Therapy',
  S005: 'Follow-up',
  S006: 'Check-up',
  S007: 'Medical Review',
};

export const SESSION_COLUMNS = [
  'Initial Assessment',
  'Consultation',
  'Therapy',
  'Follow-up',
  'Check-up',
  'Medical Review',
] as const;

export const SESSION_COLUMN_SHORT: Record<string, string> = {
  'Initial Assessment': 'Initial',
  'Consultation': 'Consult',
  'Therapy': 'Therapy',
  'Follow-up': 'Follow-up',
  'Check-up': 'Check-up',
  'Medical Review': 'Review',
};

export const PATIENT_ROW_ORDER = [
  'John Doe',
  'Jane Smith',
  'Tom Brown',
  'Emily Clark',
  'Alice Walker',
  'Charlie King',
  'David Lee',
  'Grace Carter',
  'Hannah Hill',
  'Isaac Adams',
  'Jack White',
  'Katherine Hall',
  'Liam Johnson',
  'Megan Scott',
  'Oliver Harris',
  'Nora Wilson',
  'Peter Martinez',
  'Quinn Taylor',
  'Rachel Green',
  'Samuel Moore',
  'Tina Davis',
  'Victor Rodriguez',
  'Wendy Baker',
  'Xavier Collins',
  'Yvonne Phillips',
] as const;

const sessionNameToId: Record<string, string> = {
  'Initial Assessment': 'S001',
  'Consultation': 'S002',
  'Emergency Care': 'S003',
  'Therapy': 'S004',
  'Follow-up': 'S005',
  'Check-up': 'S006',
  'Medical Review': 'S007',
};

const patientNameToId: Record<string, string> = {
  'John Doe': 'P001',
  'Jane Smith': 'P002',
  'Tom Brown': 'P003',
  'Emily Clark': 'P004',
  'Alice Walker': 'P005',
  'Charlie King': 'P006',
  'David Lee': 'P007',
  'Grace Carter': 'P008',
  'Hannah Hill': 'P009',
  'Isaac Adams': 'P010',
  'Jack White': 'P011',
  'Katherine Hall': 'P012',
  'Liam Johnson': 'P013',
  'Megan Scott': 'P014',
  'Oliver Harris': 'P015',
  'Nora Wilson': 'P016',
  'Peter Martinez': 'P017',
  'Quinn Taylor': 'P018',
  'Rachel Green': 'P019',
  'Samuel Moore': 'P020',
  'Tina Davis': 'P021',
  'Victor Rodriguez': 'P022',
  'Wendy Baker': 'P023',
  'Xavier Collins': 'P024',
  'Yvonne Phillips': 'P025',
};

export function getPatientName(patientId: string): string {
  return PATIENT_ID_TO_NAME[patientId] ?? patientId;
}

export function getSessionName(sessionId: string): string {
  return SESSION_ID_TO_NAME[sessionId] ?? sessionId;
}

export function getPatientId(patientName: string): string {
  return patientNameToId[patientName] ?? patientName;
}

export function getSessionId(sessionName: string): string {
  return sessionNameToId[sessionName] ?? sessionName;
}

/** Mock patients for initial/empty state (same 25 names, all active, no sessions). */
export function getMockPatients(): Patient[] {
  const now = new Date().toISOString();
  return PATIENT_ROW_ORDER.map((name) => ({
    patientId: getPatientId(name),
    status: 'active' as const,
    lastUpdated: now,
  }));
}
