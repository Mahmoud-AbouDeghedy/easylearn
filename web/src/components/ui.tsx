/**
 * The reusable UI primitives used across the app: Button, Card, Badge,
 * ProgressBar, Spinner, Alert, TextField, TextArea, EmptyState.
 *
 * Building on a small, consistent set of primitives (instead of styling every
 * page from scratch) is what makes a real product feel coherent.
 */
import {
  ButtonHTMLAttributes,
  forwardRef,
  InputHTMLAttributes,
  ReactNode,
  TextareaHTMLAttributes,
} from 'react';
import { cx } from '../lib/cx';
import styles from './ui.module.scss';

// --- Button ------------------------------------------------------------------
interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  block?: boolean;
  loading?: boolean;
}

export function Button({
  variant = 'primary',
  size = 'md',
  block,
  loading,
  disabled,
  children,
  className,
  ...rest
}: ButtonProps) {
  return (
    <button
      className={cx(
        styles.button,
        styles[variant],
        size === 'sm' && styles.sm,
        size === 'lg' && styles.lg,
        block && styles.block,
        className,
      )}
      disabled={disabled || loading}
      {...rest}
    >
      {loading && <Spinner size={16} />}
      {children}
    </button>
  );
}

// --- Card --------------------------------------------------------------------
export function Card({
  children,
  hover,
  className,
  ...rest
}: { children: ReactNode; hover?: boolean } & React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cx(styles.card, hover && styles.cardHover, className)} {...rest}>
      {children}
    </div>
  );
}

// --- Badge -------------------------------------------------------------------
type BadgeTone = 'primary' | 'success' | 'warning' | 'danger' | 'neutral';
const badgeToneClass: Record<BadgeTone, string> = {
  primary: styles.badgePrimary,
  success: styles.badgeSuccess,
  warning: styles.badgeWarning,
  danger: styles.badgeDanger,
  neutral: styles.badgeNeutral,
};
export function Badge({ children, tone = 'neutral' }: { children: ReactNode; tone?: BadgeTone }) {
  return <span className={cx(styles.badge, badgeToneClass[tone])}>{children}</span>;
}

// --- Progress bar ------------------------------------------------------------
export function ProgressBar({ value }: { value: number }) {
  const clamped = Math.max(0, Math.min(100, value));
  return (
    <div
      className={styles.progress}
      role="progressbar"
      aria-valuenow={clamped}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div className={styles.progressFill} style={{ width: `${clamped}%` }} />
    </div>
  );
}

// --- Spinner -----------------------------------------------------------------
export function Spinner({ size = 24 }: { size?: number }) {
  return <span className={styles.spinner} style={{ width: size, height: size }} aria-label="Loading" />;
}

// --- Alert -------------------------------------------------------------------
export function Alert({
  tone = 'info',
  children,
}: {
  tone?: 'error' | 'success' | 'info';
  children: ReactNode;
}) {
  const toneClass =
    tone === 'error' ? styles.alertError : tone === 'success' ? styles.alertSuccess : styles.alertInfo;
  return <div className={cx(styles.alert, toneClass)}>{children}</div>;
}

// --- TextField (works with react-hook-form's register via forwardRef) --------
interface TextFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
}
export const TextField = forwardRef<HTMLInputElement, TextFieldProps>(
  ({ label, error, id, className, ...rest }, ref) => {
    const fieldId = id ?? rest.name;
    return (
      <div className={styles.field}>
        {label && (
          <label className={styles.label} htmlFor={fieldId}>
            {label}
          </label>
        )}
        <input
          id={fieldId}
          ref={ref}
          className={cx(styles.input, error && styles.inputError, className)}
          {...rest}
        />
        {error && <span className={styles.errorText}>{error}</span>}
      </div>
    );
  },
);
TextField.displayName = 'TextField';

// --- TextArea ----------------------------------------------------------------
interface TextAreaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
}
export const TextArea = forwardRef<HTMLTextAreaElement, TextAreaProps>(
  ({ label, error, id, className, ...rest }, ref) => {
    const fieldId = id ?? rest.name;
    return (
      <div className={styles.field}>
        {label && (
          <label className={styles.label} htmlFor={fieldId}>
            {label}
          </label>
        )}
        <textarea
          id={fieldId}
          ref={ref}
          className={cx(styles.textarea, error && styles.inputError, className)}
          {...rest}
        />
        {error && <span className={styles.errorText}>{error}</span>}
      </div>
    );
  },
);
TextArea.displayName = 'TextArea';

// --- Empty state -------------------------------------------------------------
export function EmptyState({
  title,
  message,
  action,
}: {
  title: string;
  message?: string;
  action?: ReactNode;
}) {
  return (
    <div className={styles.empty}>
      <div className={styles.emptyTitle}>{title}</div>
      {message && <p>{message}</p>}
      {action && <div style={{ marginTop: 'var(--space-4)' }}>{action}</div>}
    </div>
  );
}
