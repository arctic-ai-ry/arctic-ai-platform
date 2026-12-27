import type { ButtonHTMLAttributes } from 'react';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost';
export type ButtonSize = 'sm' | 'md';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** Visual emphasis variant. Defaults to `'primary'`. */
  variant?: ButtonVariant;
  /** Padding and font size preset. Defaults to `'md'`. */
  size?: ButtonSize;
}

const BASE_CLASSES =
  'inline-flex cursor-pointer items-center justify-center gap-2 rounded-none border font-sans font-semibold leading-none transition-colors duration-200 ease-snap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring disabled:cursor-not-allowed disabled:opacity-55';

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary: 'border-transparent bg-primary text-primary-contrast hover:enabled:bg-primary-hover',
  secondary: 'border-border bg-surface text-text hover:enabled:bg-surface-muted',
  ghost: 'border-transparent bg-transparent text-text hover:enabled:bg-surface-muted',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'px-3 py-2 text-xs',
  md: 'px-4 py-3 text-sm',
};

/**
 * Accessible button primitive styled with `@arctic-ai-ry/tokens` and Tailwind CSS.
 */
export function Button({
  variant = 'primary',
  size = 'md',
  type = 'button',
  className,
  ...props
}: ButtonProps) {
  const classes = [BASE_CLASSES, VARIANT_CLASSES[variant], SIZE_CLASSES[size], className]
    .filter(Boolean)
    .join(' ');

  return <button type={type} className={classes} {...props} />;
}
