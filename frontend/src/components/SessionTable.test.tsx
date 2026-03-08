import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { SessionTable } from './SessionTable';

const patients = [
  {
    patientId: 'P001',
    status: 'active' as const,
    lastUpdated: '2025-03-06T10:00:00Z',
  },
  {
    patientId: 'P002',
    status: 'discharged' as const,
    dischargedAt: '2025-03-06T12:00:00Z',
    lastUpdated: '2025-03-06T12:00:00Z',
  },
];

const sessions = [
  {
    patientId: 'P001',
    sessionId: 'S001',
    status: 'completed' as const,
    completedAt: '2025-03-06T10:00:00Z',
    lastUpdated: '2025-03-06T10:00:00Z',
  },
  {
    patientId: 'P001',
    sessionId: 'S002',
    status: 'no_show' as const,
    scheduledAt: '2025-03-06T09:00:00Z',
    lastUpdated: '2025-03-06T09:00:00Z',
  },
];

describe('SessionTable', () => {
  it('renders table with No, Patient, Status, Outreach and Count headers', () => {
    render(<SessionTable sessions={[]} patients={[]} />);
    expect(screen.getByText('No')).toBeInTheDocument();
    expect(screen.getByText('Patient')).toBeInTheDocument();
    expect(screen.getByText('Status')).toBeInTheDocument();
    expect(screen.getByText('Outreach')).toBeInTheDocument();
    expect(screen.getByText('Count')).toBeInTheDocument();
  });

  it('renders patient names and Status only Active/Inactive; contact icon in Outreach column', () => {
    render(<SessionTable sessions={sessions} patients={patients} />);
    expect(screen.getByText('John Doe')).toBeInTheDocument();
    expect(screen.getByText('Jane Smith')).toBeInTheDocument();
    expect(screen.getByText('Active')).toBeInTheDocument();
    expect(screen.getByText('Inactive')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: /Contact for reschedule or assistance/i })).toBeInTheDocument();
  });

  it('shows completed session count for patient', () => {
    render(<SessionTable sessions={sessions} patients={patients} />);
    const cells = screen.getAllByRole('cell');
    const countCells = cells.filter((c) => c.textContent === '1');
    expect(countCells.length).toBeGreaterThanOrEqual(1);
  });
});
