/**
 * Mockup data and mapping for Demo EHR.
 * Patient Name <-> Patient ID, Session Name <-> Session ID.
 * Must match frontend mapping for table display.
 */

export const PATIENT_OPTIONS = [
  { name: 'John Doe', id: 'P001' },
  { name: 'Jane Smith', id: 'P002' },
  { name: 'Tom Brown', id: 'P003' },
  { name: 'Emily Clark', id: 'P004' },
  { name: 'Alice Walker', id: 'P005' },
  { name: 'Charlie King', id: 'P006' },
  { name: 'David Lee', id: 'P007' },
  { name: 'Grace Carter', id: 'P008' },
  { name: 'Hannah Hill', id: 'P009' },
  { name: 'Isaac Adams', id: 'P010' },
  { name: 'Jack White', id: 'P011' },
  { name: 'Katherine Hall', id: 'P012' },
  { name: 'Liam Johnson', id: 'P013' },
  { name: 'Megan Scott', id: 'P014' },
  { name: 'Oliver Harris', id: 'P015' },
  { name: 'Nora Wilson', id: 'P016' },
  { name: 'Peter Martinez', id: 'P017' },
  { name: 'Quinn Taylor', id: 'P018' },
  { name: 'Rachel Green', id: 'P019' },
  { name: 'Samuel Moore', id: 'P020' },
  { name: 'Tina Davis', id: 'P021' },
  { name: 'Victor Rodriguez', id: 'P022' },
  { name: 'Wendy Baker', id: 'P023' },
  { name: 'Xavier Collins', id: 'P024' },
  { name: 'Yvonne Phillips', id: 'P025' },
] as const;

/** 6 session types; order must match frontend table columns (Initial Assessment, Consultation, Therapy, Follow-up, Check-up, Medical Review). */
export const SESSION_OPTIONS = [
  { name: 'Initial Assessment', id: 'S001' },
  { name: 'Consultation', id: 'S002' },
  { name: 'Therapy', id: 'S004' },
  { name: 'Follow-up', id: 'S005' },
  { name: 'Check-up', id: 'S006' },
  { name: 'Medical Review', id: 'S007' },
] as const;

export const PATIENT_NAMES = PATIENT_OPTIONS.map((p) => p.name);
export const SESSION_NAMES = SESSION_OPTIONS.map((s) => s.name);

const patientNameToId = new Map(PATIENT_OPTIONS.map((p) => [p.name, p.id]));
const sessionNameToId = new Map(SESSION_OPTIONS.map((s) => [s.name, s.id]));

export function patientNameToPatientId(name: string): string {
  return patientNameToId.get(name) ?? name;
}

export function sessionNameToSessionId(name: string): string {
  return sessionNameToId.get(name) ?? name;
}
