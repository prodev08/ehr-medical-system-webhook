import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Dashboard } from './Dashboard';

const mockSnapshot = {
  patients: [
    { patientId: 'P001', status: 'active' as const, lastUpdated: '2025-03-06T10:00:00Z' },
  ],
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
  globalThis.fetch = vi.fn((url: string) => {
    if (String(url).includes('/api/snapshot')) {
      return Promise.resolve({
        ok: true,
        json: () => Promise.resolve(mockSnapshot),
      }) as Promise<Response>;
    }
    return Promise.reject(new Error('Unknown URL'));
  }) as typeof fetch;
});

describe('Dashboard', () => {
  it('renders header and section title', () => {
    render(<Dashboard />);
    expect(screen.getByRole('heading', { name: /Medical System/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Patients .* Sessions/i })).toBeInTheDocument();
  });

  it('shows loading initially then session data', async () => {
    render(<Dashboard />);
    await screen.findByText(/Session S001|Initial Assessment|Consultation|completed/i);
    expect(screen.getByText(/completed/i)).toBeInTheDocument();
  });

  it('shows error when fetch fails', async () => {
    (fetch as ReturnType<typeof vi.fn>).mockRejectedValueOnce(new Error('Network error'));
    render(<Dashboard />);
    await screen.findByText(/Network error|Failed to load/i);
    expect(screen.getAllByText(/3001|backend/i).length).toBeGreaterThan(0);
  });
});
