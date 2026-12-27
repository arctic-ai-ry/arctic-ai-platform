import type { HTMLAttributes } from 'react';

export type BadgeTone = 'neutral' | 'info' | 'success' | 'warning' | 'danger';

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  /** Semantic color tone for status or metadata labels. Defaults to `'neutral'`. */
  tone?: BadgeTone;
}

const BASE_CLASSES =
  'inline-flex items-center gap-1 whitespace-nowrap rounded-none border px-2 py-[0.2rem] font-sans text-xs font-semibold leading-[1.2]';

const TONE_CLASSES: Record<BadgeTone, string> = {
  neutral: 'border-border bg-surface-muted text-text-muted',
  info: 'border-info-border bg-info-bg text-info-text',
  success: 'border-success-border bg-success-bg text-success-text',
  warning: 'border-warning-border bg-warning-bg text-warning-text',
  danger: 'border-danger-border bg-danger-bg text-danger-text',
};

/**
 * Compact sharp-cornered label for statuses, project tiers, or LLM runtime modes.
 */
export function Badge({ tone = 'neutral', className, ...props }: BadgeProps) {
  const classes = [BASE_CLASSES, TONE_CLASSES[tone], className].filter(Boolean).join(' ');

  return <span className={classes} {...props} />;
}
