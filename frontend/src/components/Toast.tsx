import { useEffect, useState } from 'react';
import './Toast.css';

const EXIT_ANIMATION_MS = 450;

export interface ToastItem {
  id: number;
  message: string;
  variant?: 'success' | 'error' | 'info' | 'warning' | 'discharged';
}

interface ToastProps {
  toasts: ToastItem[];
  removeToast: (id: number) => void;
  duration?: number;
}

export function Toast({ toasts, removeToast, duration = 3500 }: ToastProps) {
  return (
    <div className="toast-container" aria-live="polite">
      {toasts.map((t) => (
        <ToastItem key={t.id} item={t} removeToast={removeToast} duration={duration} />
      ))}
    </div>
  );
}

function ToastItem({
  item,
  removeToast,
  duration,
}: {
  item: ToastItem;
  removeToast: (id: number) => void;
  duration: number;
}) {
  const [isExiting, setIsExiting] = useState(false);

  useEffect(() => {
    const id = setTimeout(() => setIsExiting(true), duration);
    return () => clearTimeout(id);
  }, [duration]);

  useEffect(() => {
    if (!isExiting) return;
    const id = setTimeout(() => removeToast(item.id), EXIT_ANIMATION_MS);
    return () => clearTimeout(id);
  }, [isExiting, item.id, removeToast]);

  const variant = item.variant ?? 'info';
  return (
    <div
      className={`toast toast--${variant}${isExiting ? ' toast--exiting' : ''}`}
      role="alert"
    >
      {item.message}
    </div>
  );
}
