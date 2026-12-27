import type { HTMLAttributes } from 'react';

export type StatusBannerTone = 'info' | 'success' | 'warning' | 'danger';

export interface StatusBannerProps extends HTMLAttributes<HTMLDivElement> {
  /** Semantic alert level. Uses `role="alert"` for `'danger'`, `role="status"` otherwise. */
  tone?: StatusBannerTone;
  /** Short summary heading for the banner. */
  title?: string;
}

const BASE_CLASSES =
  'flex flex-col gap-1 rounded-none border px-4 py-3 font-sans text-sm leading-normal';

const TONE_CLASSES: Record<StatusBannerTone, string> = {
  info: 'border-info-border bg-info-bg text-info-text',
  success: 'border-success-border bg-success-bg text-success-text',
  warning: 'border-warning-border bg-warning-bg text-warning-text',
  danger: 'border-danger-border bg-danger-bg text-danger-text',
};

/**
 * Accessible inline notice banner for mock-mode notices, validation feedback, or errors.
 */
export function StatusBanner({
  tone = 'info',
  title,
  role,
  className,
  children,
  ...props
}: StatusBannerProps) {
  const classes = [BASE_CLASSES, TONE_CLASSES[tone], className].filter(Boolean).join(' ');
  const resolvedRole = role ?? (tone === 'danger' ? 'alert' : 'status');

  return (
    <div role={resolvedRole} className={classes} {...props}>
      {title && <p className="m-0 font-semibold">{title}</p>}
      <div className="m-0">{children}</div>
    </div>
  );
}
