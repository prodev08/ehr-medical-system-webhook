import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { TriggerButton } from './TriggerButton';

describe('TriggerButton', () => {
  it('renders label and applies variant class', () => {
    render(<TriggerButton label="Send event" onClick={() => {}} variant="primary" />);
    const btn = screen.getByRole('button', { name: /Send event/i });
    expect(btn).toBeInTheDocument();
    expect(btn.className).toMatch(/trigger-btn--primary/);
  });

  it('calls onClick when clicked', () => {
    const onClick = vi.fn();
    render(<TriggerButton label="Click me" onClick={onClick} />);
    fireEvent.click(screen.getByRole('button', { name: /Click me/i }));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('renders as disabled when disabled is true', () => {
    render(<TriggerButton label="Disabled" onClick={() => {}} disabled />);
    expect(screen.getByRole('button', { name: /Disabled/i })).toBeDisabled();
  });

  it('uses secondary variant class when variant is secondary', () => {
    render(<TriggerButton label="Secondary" onClick={() => {}} variant="secondary" />);
    expect(screen.getByRole('button').className).toMatch(/trigger-btn--secondary/);
  });
});
