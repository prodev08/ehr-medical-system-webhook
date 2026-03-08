import { Request, Response } from 'express';
import type { WebhookRequest } from '../models/patientModel';
import { processWebhook } from '../services/eventService';

const VALID_EVENTS = ['session.completed', 'session.no_show', 'patient.discharged'] as const;

function isNonEmptyString(v: unknown): v is string {
  return typeof v === 'string' && v.length > 0;
}

function validatePayload(event: WebhookRequest['event'], payload: unknown): string | null {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return 'Payload must be an object';
  }
  const p = payload as Record<string, unknown>;
  switch (event) {
    case 'session.completed':
      if (!isNonEmptyString(p.patientId) || !isNonEmptyString(p.sessionId) || !isNonEmptyString(p.completedAt)) {
        return 'session.completed requires payload.patientId, payload.sessionId, payload.completedAt';
      }
      break;
    case 'session.no_show':
      if (!isNonEmptyString(p.patientId) || !isNonEmptyString(p.sessionId) || !isNonEmptyString(p.scheduledAt)) {
        return 'session.no_show requires payload.patientId, payload.sessionId, payload.scheduledAt';
      }
      break;
    case 'patient.discharged':
      if (!isNonEmptyString(p.patientId) || !isNonEmptyString(p.dischargedAt)) {
        return 'patient.discharged requires payload.patientId, payload.dischargedAt';
      }
      break;
  }
  return null;
}

export function handleWebhook(req: Request, res: Response): void {
  try {
    const body = req.body as WebhookRequest;
    if (!body?.event || !body?.payload) {
      res.status(400).json({ error: 'Missing event or payload' });
      return;
    }
    if (!VALID_EVENTS.includes(body.event)) {
      res.status(400).json({ error: `Invalid event type: ${body.event}` });
      return;
    }
    const payloadError = validatePayload(body.event, body.payload);
    if (payloadError) {
      res.status(400).json({ error: payloadError });
      return;
    }
    const result = processWebhook(body);
    if (result.duplicate) {
      res.status(200).json({ received: true, duplicate: true });
    } else if ('conflict' in result && result.conflict) {
      res.status(200).json({ received: true, duplicate: false, conflict: true, conflictReason: result.conflictReason });
    } else if ('ignored' in result && result.ignored) {
      res.status(200).json({ received: true, duplicate: false, ignored: true, ignoredReason: result.ignoredReason });
    } else {
      res.status(202).json({ received: true, duplicate: false });
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    res.status(500).json({ error: message });
  }
}
