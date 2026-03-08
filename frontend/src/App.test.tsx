import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import App from './App';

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

describe('App', () => {
  it('renders dashboard with session overview', () => {
    render(<App />);
    expect(screen.getByRole('heading', { name: /Medical System/i })).toBeInTheDocument();
  });

  it('shows sessions when data is loaded', async () => {
    render(<App />);
    await screen.findByText(/John Doe|Initial Assessment|completed/i);
    expect(screen.getByText(/completed/i)).toBeInTheDocument();
  });
});
