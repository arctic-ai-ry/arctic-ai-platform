import type { HTMLAttributes, ReactNode } from 'react';

export interface CardProps extends HTMLAttributes<HTMLElement> {
  /** Optional heading rendered at the top of the card. */
  title?: string;
  /** Optional supporting text rendered beneath `title`. */
  subtitle?: string;
  /** Optional action or badge rendered on the trailing side of the card header. */
  headerAside?: ReactNode;
}

/**
 * Sharp-cornered surface container for grouping related project content or controls.
 */
export function Card({ title, subtitle, headerAside, className, children, ...props }: CardProps) {
  const classes = [
    'rounded-none border border-border bg-surface p-6 font-sans text-text',
    className,
  ]
    .filter(Boolean)
    .join(' ');
  const hasHeader = title || subtitle || headerAside;

  return (
    <section className={classes} {...props}>
      {hasHeader && (
        <header className="mb-4 flex items-start justify-between gap-4">
          <div>
            {title && <h2 className="m-0 text-lg font-semibold leading-tight">{title}</h2>}
            {subtitle && <p className="mt-1 mb-0 text-sm text-text-muted">{subtitle}</p>}
          </div>
          {headerAside && <div>{headerAside}</div>}
        </header>
      )}
      {children}
    </section>
  );
}
