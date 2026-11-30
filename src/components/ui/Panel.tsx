import { useId, type ComponentPropsWithRef, type ReactNode } from 'react';
import { cn } from '@/lib/cn';

export interface PanelProps extends Omit<ComponentPropsWithRef<'section'>, 'title'> {
  /** The card's heading ("Påminnelser", "Når må jeg dra?"). */
  title: ReactNode;
  /** Heading level; 2 by default. Use 3 when the panel sits inside a `Section`. */
  headingLevel?: 2 | 3;
  /** Quiet text after the title on the right, e.g. "Mandag" or a count. */
  meta?: ReactNode;
  /** One small control on the right of the title row: a `ButtonLink` or `IconButton`. */
  action?: ReactNode;
  /** A row under the body, divided by a hairline: usually a "Se alle"-link. */
  footer?: ReactNode;
  /**
   * `md` (default) pads the body 16px. `none` lets lists (`RowList`) run edge to edge,
   * with their own 16px row padding.
   */
  padding?: 'md' | 'none';
  /** `sunken` is a grey block without border, for secondary groups on a white sheet. */
  tone?: 'default' | 'sunken';
}

/**
 * The standard card with a title row (identity v3): white, hairline, no shadow. Title on
 * the left, an optional meta text or action on the right, then the body. Use it for every
 * home-screen widget so they line up.
 */
export function Panel({
  title,
  headingLevel = 2,
  meta,
  action,
  footer,
  padding = 'md',
  tone = 'default',
  className,
  children,
  ...rest
}: PanelProps) {
  const headingId = useId();
  const Heading = headingLevel === 3 ? 'h3' : 'h2';
  return (
    <section
      aria-labelledby={headingId}
      className={cn(
        'flex flex-col overflow-hidden rounded-lg border text-ink',
        tone === 'sunken' ? 'border-transparent bg-surface-2' : 'border-line bg-surface',
        className,
      )}
      {...rest}
    >
      <div className="flex min-h-12 items-center justify-between gap-3 pt-3 pr-2 pb-1 pl-4">
        <Heading id={headingId} className="min-w-0 text-body font-bold tracking-tight text-ink">
          {title}
        </Heading>
        {meta || action ? (
          <div className="flex shrink-0 items-center gap-2 pr-2 text-small text-ink-2 has-[a,button]:pr-0">
            {meta}
            {action}
          </div>
        ) : null}
      </div>
      <div className={cn('min-w-0 flex-1', padding === 'md' ? 'px-4 pt-1 pb-4' : 'pb-1')}>
        {children}
      </div>
      {footer ? <div className="border-t border-line">{footer}</div> : null}
    </section>
  );
}
