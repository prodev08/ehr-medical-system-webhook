import { useEffect } from 'react';
import './Toast.css';

export interface ToastItem {
  id: number;
  message: string;
  variant?: 'success' | 'error' | 'info';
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
        <ToastItem key={t.id} item={t} onDismiss={() => removeToast(t.id)} duration={duration} />
      ))}
    </div>
  );
}

function ToastItem({
  item,
  onDismiss,
  duration,
}: {
  item: ToastItem;
  onDismiss: () => void;
  duration: number;
}) {
  useEffect(() => {
    const id = setTimeout(onDismiss, duration);
    return () => clearTimeout(id);
  }, [onDismiss, duration]);

  return (
    <div className={`toast toast--${item.variant ?? 'info'}`} role="alert">
      {item.message}
    </div>
  );
}
