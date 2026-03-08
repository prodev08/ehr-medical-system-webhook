export type WebhookEventType =
  | 'session.completed'
  | 'session.no_show'
  | 'patient.discharged';

export interface SessionCompletedPayload {
  patientId: string;
  sessionId: string;
  completedAt: string;
  summary?: string;
}

export interface SessionNoShowPayload {
  patientId: string;
  sessionId: string;
  scheduledAt: string;
  reason?: string;
}

export interface PatientDischargedPayload {
  patientId: string;
  dischargedAt: string;
  reason?: string;
}

export interface WebhookRequest {
  event: WebhookEventType;
  idempotencyKey?: string;
  payload: SessionCompletedPayload | SessionNoShowPayload | PatientDischargedPayload;
}

export interface PatientSession {
  patientId: string;
  sessionId: string;
  status: 'scheduled' | 'completed' | 'no_show';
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
  flaggedForOutreach?: boolean;
  lastUpdated: string;
}
