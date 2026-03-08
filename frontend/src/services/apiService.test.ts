import { describe, it, expect, vi, beforeEach } from 'vitest';
import { fetchSnapshot, fetchPatients, fetchSessions } from './apiService';

const mockSnapshot = {
  patients: [{ patientId: 'P001', status: 'active' as const, lastUpdated: '2025-03-06T10:00:00Z' }],
  sessions: [
    {
      patientId: 'P001',
      sessionId: 'S001',
      status: 'completed' as const,
      completedAt: '2025-03-06T10:00:00Z',
      lastUpdated: '2025-03-06T10:00:00Z',
    },
  ],
};

beforeEach(() => {
  globalThis.fetch = vi.fn();
});

describe('apiService', () => {
  it('fetchSnapshot returns snapshot when ok', async () => {
    (fetch as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
      ok: true,
      json: () => Promise.resolve(mockSnapshot),
    });
    const result = await fetchSnapshot();
    expect(result).toEqual(mockSnapshot);
    expect(fetch).toHaveBeenCalledWith('/api/snapshot');
  });

  it('fetchSnapshot throws when not ok', async () => {
    (fetch as ReturnType<typeof vi.fn>).mockResolvedValueOnce({ ok: false });
    await expect(fetchSnapshot()).rejects.toThrow('Failed to fetch snapshot');
  });

  it('fetchPatients returns patients when ok', async () => {
    (fetch as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
      ok: true,
      json: () => Promise.resolve(mockSnapshot.patients),
    });
    const result = await fetchPatients();
    expect(result).toEqual(mockSnapshot.patients);
    expect(fetch).toHaveBeenCalledWith('/api/patients');
  });

  it('fetchPatients throws when not ok', async () => {
    (fetch as ReturnType<typeof vi.fn>).mockResolvedValueOnce({ ok: false });
    await expect(fetchPatients()).rejects.toThrow('Failed to fetch patients');
  });

  it('fetchSessions returns sessions when ok', async () => {
    (fetch as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
      ok: true,
      json: () => Promise.resolve(mockSnapshot.sessions),
    });
    const result = await fetchSessions();
    expect(result).toEqual(mockSnapshot.sessions);
    expect(fetch).toHaveBeenCalledWith('/api/sessions');
  });

  it('fetchSessions throws when not ok', async () => {
    (fetch as ReturnType<typeof vi.fn>).mockResolvedValueOnce({ ok: false });
    await expect(fetchSessions()).rejects.toThrow('Failed to fetch sessions');
  });
});
