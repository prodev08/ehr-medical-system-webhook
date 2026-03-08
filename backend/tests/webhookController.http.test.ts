/// <reference types="jest" />
import { Request, Response } from 'express';
import { store } from '../src/config/store';
import { handleWebhook } from '../src/controllers/webhookController';

function mockRequest(body: unknown): Request {
  return { body } as Request;
}

function mockResponse(): { statusCode: number; body: unknown; res: Response } {
  const out: { statusCode: number; body: unknown; res: Response } = {
    statusCode: 0,
    body: undefined,
    res: undefined as unknown as Response,
  };
  out.res = {
    status(code: number) {
      out.statusCode = code;
      return out.res;
    },
    json(data: unknown) {
      out.body = data;
      return out.res;
    },
  } as Response;
  return out;
}

beforeEach(() => store.reset());

describe('handleWebhook', () => {
  describe('validation', () => {
    it('returns 400 when event is missing', () => {
      const res = mockResponse();
      handleWebhook(mockRequest({ payload: { patientId: 'P1' } }), res.res);
      expect(res.statusCode).toBe(400);
      expect((res.body as { error?: string }).error).toMatch(/missing event or payload/i);
    });

    it('returns 400 when payload is missing', () => {
      const res = mockResponse();
      handleWebhook(mockRequest({ event: 'session.completed' }), res.res);
      expect(res.statusCode).toBe(400);
      expect((res.body as { error?: string }).error).toMatch(/missing event or payload/i);
    });

    it('returns 400 for invalid event type', () => {
      const res = mockResponse();
      handleWebhook(mockRequest({ event: 'invalid.event', payload: { patientId: 'P1' } }), res.res);
      expect(res.statusCode).toBe(400);
      expect((res.body as { error?: string }).error).toMatch(/invalid event type/i);
    });

    it('returns 400 when session.completed payload missing required fields', () => {
      const res = mockResponse();
      handleWebhook(mockRequest({ event: 'session.completed', payload: { patientId: 'P1' } }), res.res);
      expect(res.statusCode).toBe(400);
      expect((res.body as { error?: string }).error).toMatch(/patientId|sessionId|completedAt/i);
    });

    it('returns 400 when payload is not an object', () => {
      const res = mockResponse();
      handleWebhook(mockRequest({ event: 'session.completed', payload: [] }), res.res);
      expect(res.statusCode).toBe(400);
      expect((res.body as { error?: string }).error).toMatch(/payload/i);
    });
  });

  describe('success', () => {
    it('returns 202 when event is accepted and applied', () => {
      const res = mockResponse();
      handleWebhook(
        mockRequest({
          event: 'session.completed',
          payload: {
            patientId: 'P1',
            sessionId: 'S1',
            completedAt: '2025-03-06T10:00:00Z',
          },
        }),
        res.res
      );
      expect(res.statusCode).toBe(202);
      expect((res.body as { received?: boolean }).received).toBe(true);
      expect((res.body as { duplicate?: boolean }).duplicate).toBe(false);
    });
  });

  describe('duplicate', () => {
    it('returns 200 with duplicate: true when idempotencyKey is repeated', () => {
      const key = `idem-${Date.now()}`;
      const body = {
        event: 'session.completed' as const,
        idempotencyKey: key,
        payload: {
          patientId: 'P1',
          sessionId: 'S1',
          completedAt: '2025-03-06T10:00:00Z',
        },
      };
      handleWebhook(mockRequest(body), mockResponse().res);
      const res = mockResponse();
      handleWebhook(mockRequest(body), res.res);
      expect(res.statusCode).toBe(200);
      expect((res.body as { duplicate?: boolean }).duplicate).toBe(true);
    });
  });

  describe('conflict (incorrect request)', () => {
    it('returns 200 with conflict when session.completed for discharged patient', () => {
      handleWebhook(
        mockRequest({ event: 'patient.discharged', payload: { patientId: 'P1', dischargedAt: '2025-03-06T10:00:00Z' } }),
        mockResponse().res
      );
      const res = mockResponse();
      handleWebhook(
        mockRequest({
          event: 'session.completed',
          payload: { patientId: 'P1', sessionId: 'S1', completedAt: '2025-03-06T11:00:00Z' },
        }),
        res.res
      );
      expect(res.statusCode).toBe(200);
      expect((res.body as { conflict?: boolean }).conflict).toBe(true);
      expect((res.body as { conflictReason?: string }).conflictReason).toMatch(/inactive|discharged/i);
    });

    it('returns 200 with conflict when no_show sent for already completed session', () => {
      handleWebhook(
        mockRequest({
          event: 'session.completed',
          payload: { patientId: 'P1', sessionId: 'S1', completedAt: '2025-03-06T10:00:00Z' },
        }),
        mockResponse().res
      );
      const res = mockResponse();
      handleWebhook(
        mockRequest({
          event: 'session.no_show',
          payload: { patientId: 'P1', sessionId: 'S1', scheduledAt: '2025-03-06T09:00:00Z', reason: 'Late' },
        }),
        res.res
      );
      expect(res.statusCode).toBe(200);
      expect((res.body as { conflict?: boolean }).conflict).toBe(true);
      expect((res.body as { conflictReason?: string }).conflictReason).toMatch(/already completed|no-show/i);
    });
  });
});
