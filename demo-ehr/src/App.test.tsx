import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import App from './App';

describe('App', () => {
  it('renders Demo EHR control page', () => {
    render(<App />);
    expect(screen.getByRole('heading', { name: /Demo EHR – Control/i })).toBeInTheDocument();
    expect(screen.getByText(/Trigger events to simulate patient interactions/i)).toBeInTheDocument();
  });

  it('renders event type and patient selects', () => {
    render(<App />);
    expect(screen.getByLabelText(/Event type/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Patient name/i)).toBeInTheDocument();
  });
});
