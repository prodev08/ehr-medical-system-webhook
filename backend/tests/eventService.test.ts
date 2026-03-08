/// <reference types="jest" />
import { store } from '../src/config/store';
import { processWebhook } from '../src/services/eventService';

beforeEach(() => store.reset());

describe('processWebhook', () => {
  describe('validation', () => {
    it('throws on unknown event type', () => {
      expect(() =>
        processWebhook({
          event: 'unknown.event',
          payload: {},
        } as unknown as Parameters<typeof processWebhook>[0])
      ).toThrow('Unknown event type: unknown.event');
    });
  });

  describe('session.completed', () => {
    it('applies when patient active and session scheduled', () => {
      const result = processWebhook({
        event: 'session.completed',
        payload: {
          patientId: 'P1',
          sessionId: 'S1',
          completedAt: '2025-03-06T10:00:00Z',
          summary: 'Checkup done',
        },
      });
      expect(result.duplicate).toBe(false);
      const sessions = store.getSessionsByPatient('P1');
      expect(sessions).toHaveLength(1);
      expect(sessions[0].status).toBe('completed');
      expect(sessions[0].summary).toBe('Checkup done');
    });

    it('applies when session was no_show (out-of-order correction)', () => {
      processWebhook({
        event: 'session.no_show',
        payload: {
          patientId: 'P1',
          sessionId: 'S1',
          scheduledAt: '2025-03-06T09:00:00Z',
        },
      });
      processWebhook({
        event: 'session.completed',
        payload: {
          patientId: 'P1',
          sessionId: 'S1',
          completedAt: '2025-03-06T10:00:00Z',
        },
      });
      expect(store.getSession('P1', 'S1')?.status).toBe('completed');
    });

    it('clears flaggedForOutreach when no other no_show remains', () => {
      processWebhook({
        event: 'session.no_show',
        payload: {
          patientId: 'P1',
          sessionId: 'S1',
          scheduledAt: '2025-03-06T09:00:00Z',
        },
      });
      expect(store.getPatient('P1')?.flaggedForOutreach).toBe(true);
      processWebhook({
        event: 'session.completed',
        payload: {
          patientId: 'P1',
          sessionId: 'S1',
          completedAt: '2025-03-06T10:00:00Z',
        },
      });
      expect(store.getPatient('P1')?.flaggedForOutreach).toBe(false);
    });

    it('keeps flaggedForOutreach when patient has another no_show', () => {
      processWebhook({
        event: 'session.no_show',
        payload: { patientId: 'P1', sessionId: 'S1', scheduledAt: '2025-03-06T09:00:00Z' },
      });
      processWebhook({
        event: 'session.no_show',
        payload: { patientId: 'P1', sessionId: 'S2', scheduledAt: '2025-03-06T10:00:00Z' },
      });
      processWebhook({
        event: 'session.completed',
        payload: { patientId: 'P1', sessionId: 'S1', completedAt: '2025-03-06T11:00:00Z' },
      });
      expect(store.getPatient('P1')?.flaggedForOutreach).toBe(true);
    });

    it('returns conflict when patient is discharged', () => {
      processWebhook({
        event: 'patient.discharged',
        payload: { patientId: 'P1', dischargedAt: '2025-03-06T10:00:00Z' },
      });
      const result = processWebhook({
        event: 'session.completed',
        payload: {
          patientId: 'P1',
          sessionId: 'S1',
          completedAt: '2025-03-06T11:00:00Z',
        },
      });
      expect(result).toMatchObject({
        duplicate: false,
        conflict: true,
        conflictReason: expect.stringContaining('inactive'),
      });
      expect(store.getLastConflict()?.code).toBe('session_event_patient_inactive');
      expect(store.getSessionsByPatient('P1')).toHaveLength(0);
    });

    it('returns conflict with both reasons when discharged and session already completed', () => {
      processWebhook({
        event: 'session.completed',
        payload: { patientId: 'P1', sessionId: 'S1', completedAt: '2025-03-06T10:00:00Z' },
      });
      processWebhook({
        event: 'patient.discharged',
        payload: { patientId: 'P1', dischargedAt: '2025-03-06T11:00:00Z' },
      });
      const result = processWebhook({
        event: 'session.completed',
        payload: { patientId: 'P1', sessionId: 'S1', completedAt: '2025-03-06T12:00:00Z' },
      });
      expect(result).toMatchObject({
        duplicate: false,
        conflict: true,
        conflictReason: expect.stringMatching(/inactive|already completed/),
      });
      expect(store.getLastConflict()?.code).toBe('session_event_patient_inactive_already_completed');
      expect(store.getSession('P1', 'S1')?.completedAt).toBe('2025-03-06T10:00:00Z');
    });

    it('returns ignored when session already completed (duplicate)', () => {
      processWebhook({
        event: 'session.completed',
        payload: { patientId: 'P1', sessionId: 'S1', completedAt: '2025-03-06T10:00:00Z' },
      });
      const result = processWebhook({
        event: 'session.completed',
        payload: { patientId: 'P1', sessionId: 'S1', completedAt: '2025-03-06T11:00:00Z' },
      });
      expect(result).toMatchObject({
        duplicate: false,
        ignored: true,
        ignoredReason: expect.stringContaining('already completed'),
      });
      expect(store.getSession('P1', 'S1')?.completedAt).toBe('2025-03-06T10:00:00Z');
    });
  });

  describe('session.no_show', () => {
    it('applies when patient active and session scheduled', () => {
      processWebhook({
        event: 'session.no_show',
        payload: {
          patientId: 'P2',
          sessionId: 'S2',
          scheduledAt: '2025-03-06T09:00:00Z',
          reason: 'Patient unavailable',
        },
      });
      const sessions = store.getSessionsByPatient('P2');
      expect(sessions).toHaveLength(1);
      expect(sessions[0].status).toBe('no_show');
      expect(sessions[0].noShowReason).toBe('Patient unavailable');
      expect(store.getPatient('P2')?.flaggedForOutreach).toBe(true);
    });

    it('returns conflict when patient is discharged', () => {
      processWebhook({
        event: 'patient.discharged',
        payload: { patientId: 'P1', dischargedAt: '2025-03-06T10:00:00Z' },
      });
      const result = processWebhook({
        event: 'session.no_show',
        payload: {
          patientId: 'P1',
          sessionId: 'S1',
          scheduledAt: '2025-03-06T09:00:00Z',
        },
      });
      expect(result).toMatchObject({
        duplicate: false,
        conflict: true,
        conflictReason: expect.stringContaining('inactive'),
      });
      expect(store.getLastConflict()?.code).toBe('session_event_patient_inactive');
    });

    it('returns conflict when session already completed', () => {
      processWebhook({
        event: 'session.completed',
        payload: { patientId: 'P1', sessionId: 'S1', completedAt: '2025-03-06T10:00:00Z' },
      });
      const result = processWebhook({
        event: 'session.no_show',
        payload: {
          patientId: 'P1',
          sessionId: 'S1',
          scheduledAt: '2025-03-06T09:00:00Z',
          reason: 'Late',
        },
      });
      expect(result).toMatchObject({
        duplicate: false,
        conflict: true,
        conflictReason: expect.stringContaining('already completed'),
      });
      expect(store.getLastConflict()?.code).toBe('completed_cannot_no_show');
      expect(store.getSession('P1', 'S1')?.status).toBe('completed');
      expect(store.getPatient('P1')?.flaggedForOutreach).toBeFalsy();
    });

    it('returns ignored when session already no_show (duplicate)', () => {
      processWebhook({
        event: 'session.no_show',
        payload: {
          patientId: 'P1',
          sessionId: 'S1',
          scheduledAt: '2025-03-06T09:00:00Z',
          reason: 'First',
        },
      });
      const result = processWebhook({
        event: 'session.no_show',
        payload: {
          patientId: 'P1',
          sessionId: 'S1',
          scheduledAt: '2025-03-06T10:00:00Z',
          reason: 'Second',
        },
      });
      expect(result).toMatchObject({
        duplicate: false,
        ignored: true,
        ignoredReason: expect.stringContaining('no_show'),
      });
      expect(store.getSession('P1', 'S1')?.noShowReason).toBe('First');
    });
  });

  describe('patient.discharged', () => {
    it('applies when patient active', () => {
      processWebhook({
        event: 'patient.discharged',
        payload: {
          patientId: 'P3',
          dischargedAt: '2025-03-06T12:00:00Z',
          reason: 'Transfer',
        },
      });
      const patient = store.getPatient('P3');
      expect(patient?.status).toBe('discharged');
      expect(patient?.dischargeReason).toBe('Transfer');
    });

    it('returns ignored when patient already discharged (duplicate)', () => {
      processWebhook({
        event: 'patient.discharged',
        payload: { patientId: 'P1', dischargedAt: '2025-03-06T10:00:00Z', reason: 'First' },
      });
      const result = processWebhook({
        event: 'patient.discharged',
        payload: { patientId: 'P1', dischargedAt: '2025-03-06T11:00:00Z', reason: 'Second' },
      });
      expect(result).toMatchObject({
        duplicate: false,
        ignored: true,
        ignoredReason: expect.stringContaining('already discharged'),
      });
      expect(store.getPatient('P1')?.dischargeReason).toBe('First');
    });
  });

  describe('idempotency', () => {
    it('returns duplicate when idempotencyKey was already processed', () => {
      const key = `idem-${Date.now()}`;
      const payload = {
        patientId: 'P4',
        sessionId: 'S4',
        completedAt: '2025-03-06T10:00:00Z',
      };
      const first = processWebhook({
        event: 'session.completed',
        idempotencyKey: key,
        payload,
      });
      const second = processWebhook({
        event: 'session.completed',
        idempotencyKey: key,
        payload: { ...payload, completedAt: '2025-03-06T11:00:00Z' },
      });
      expect(first.duplicate).toBe(false);
      expect(second.duplicate).toBe(true);
      expect(store.getSession('P4', 'S4')?.completedAt).toBe('2025-03-06T10:00:00Z');
    });
  });
});
