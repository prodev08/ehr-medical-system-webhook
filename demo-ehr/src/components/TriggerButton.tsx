import './TriggerButton.css';

type TriggerButtonVariant = 'primary' | 'secondary' | 'danger';

interface TriggerButtonProps {
  label: string;
  onClick: () => void;
  variant?: TriggerButtonVariant;
  disabled?: boolean;
}

export function TriggerButton({
  label,
  onClick,
  variant = 'primary',
  disabled = false,
}: TriggerButtonProps) {
  return (
    <button
      type="button"
      className={`trigger-btn trigger-btn--${variant}`}
      onClick={onClick}
      disabled={disabled}
    >
      {label}
    </button>
  );
}
