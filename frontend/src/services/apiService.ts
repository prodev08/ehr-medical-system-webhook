import type { Snapshot } from '../models/types';

const API_BASE = '/api';

export async function fetchSnapshot(): Promise<Snapshot> {
  const res = await fetch(`${API_BASE}/snapshot`);
  if (!res.ok) throw new Error('Failed to fetch snapshot');
  return res.json();
}

export async function fetchPatients(): Promise<Snapshot['patients']> {
  const res = await fetch(`${API_BASE}/patients`);
  if (!res.ok) throw new Error('Failed to fetch patients');
  return res.json();
}

export async function fetchSessions(): Promise<Snapshot['sessions']> {
  const res = await fetch(`${API_BASE}/sessions`);
  if (!res.ok) throw new Error('Failed to fetch sessions');
  return res.json();
}
