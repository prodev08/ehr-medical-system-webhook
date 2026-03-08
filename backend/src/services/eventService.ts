import type { WebhookRequest } from '../models/patientModel';
import { store } from '../config/store';

export type ProcessWebhookResult =
  | { duplicate: true }
  | { duplicate: false; conflict?: false; ignored?: false }
  | { duplicate: false; conflict: true; conflictReason: string }
  | { duplicate: false; ignored: true; ignoredReason: string };

function ignore(idempotencyKey: string | undefined, reason: string): ProcessWebhookResult {
  if (idempotencyKey) store.markIdempotencyKeyProcessed(idempotencyKey);
  return { duplicate: false, ignored: true, ignoredReason: reason };
}

function conflict(
  patientId: string,
  sessionId: string,
  code: string,
  conflictReason: string,
  idempotencyKey: string | undefined
): ProcessWebhookResult {
  store.recordConflict(patientId, sessionId, code);
  if (idempotencyKey) store.markIdempotencyKeyProcessed(idempotencyKey);
  return { duplicate: false, conflict: true, conflictReason };
}

export function processWebhook(body: WebhookRequest): ProcessWebhookResult {
  const { event, idempotencyKey, payload } = body;

  if (idempotencyKey && store.wasIdempotencyKeyProcessed(idempotencyKey)) {
    store.recordDuplicate();
    return { duplicate: true };
  }

  switch (event) {
    case 'session.completed': {
      const p = payload as { patientId: string; sessionId: string; completedAt: string; summary?: string };
      const patient = store.getPatient(p.patientId);
      const session = store.getSession(p.patientId, p.sessionId);

      // 1. Check patient status
      if (patient?.status === 'discharged') {
        const alreadyCompleted = session?.status === 'completed';
        const code = alreadyCompleted
          ? 'session_event_patient_inactive_already_completed'
          : 'session_event_patient_inactive';
        return conflict(
          p.patientId,
          p.sessionId,
          code,
          alreadyCompleted
            ? 'Patient is inactive (discharged) and session already completed.'
            : 'Patient is inactive (discharged); session event ignored.',
          idempotencyKey
        );
      }

      // 2. Check session status
      if (session?.status === 'completed') {
        return ignore(idempotencyKey, 'Session already completed (duplicate).');
      }

      // 3. Apply: scheduled or no_show → completed
      const pat = store.ensurePatient(p.patientId);
      const sess = store.ensureSession(p.patientId, p.sessionId);
      sess.status = 'completed';
      sess.completedAt = p.completedAt;
      sess.summary = p.summary;
      store.upsertSession(sess);
      const sessionsForPatient = store.getSessionsByPatient(p.patientId);
      const hasAnyNoShow = sessionsForPatient.some((s) => s.status === 'no_show');
      if (!hasAnyNoShow) {
        pat.flaggedForOutreach = false;
        store.updatePatient(pat);
      }
      break;
    }

    case 'session.no_show': {
      const p = payload as { patientId: string; sessionId: string; scheduledAt: string; reason?: string };
      const patient = store.getPatient(p.patientId);
      const session = store.getSession(p.patientId, p.sessionId);

      // 1. Check patient status
      if (patient?.status === 'discharged') {
        return conflict(
          p.patientId,
          p.sessionId,
          'session_event_patient_inactive',
          'Patient is inactive (discharged); session event ignored.',
          idempotencyKey
        );
      }

      // 2. Check session status
      if (session?.status === 'completed') {
        return conflict(
          p.patientId,
          p.sessionId,
          'completed_cannot_no_show',
          'Session already completed; cannot mark as no-show (patient attended).',
          idempotencyKey
        );
      }
      if (session?.status === 'no_show') {
        return ignore(idempotencyKey, 'Session already no_show (duplicate).');
      }

      // 3. Apply: scheduled → no_show
      const pat = store.ensurePatient(p.patientId);
      const sess = store.ensureSession(p.patientId, p.sessionId, p.scheduledAt);
      sess.status = 'no_show';
      sess.noShowReason = p.reason;
      store.upsertSession(sess);
      pat.flaggedForOutreach = true;
      store.updatePatient(pat);
      break;
    }

    case 'patient.discharged': {
      const p = payload as { patientId: string; dischargedAt: string; reason?: string };
      const patient = store.getPatient(p.patientId);

      // 1. Check patient status
      if (patient?.status === 'discharged') {
        return ignore(idempotencyKey, 'Patient already discharged (duplicate).');
      }

      // 2. Apply
      const pat = store.ensurePatient(p.patientId);
      pat.status = 'discharged';
      pat.dischargedAt = p.dischargedAt;
      pat.dischargeReason = p.reason;
      store.updatePatient(pat);
      break;
    }

    default:
      throw new Error(`Unknown event type: ${(body as { event: string }).event}`);
  }

  if (idempotencyKey) {
    store.markIdempotencyKeyProcessed(idempotencyKey);
  }
  return { duplicate: false };
}
