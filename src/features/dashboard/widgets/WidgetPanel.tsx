import { ArrowRight, ChevronRight } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { cn, Panel } from '@/components/ui';

export interface WidgetPanelProps {
  title: string;
  /**
   * Small widgets: the whole card opens this page (the heading is a stretched link).
   * Large widgets put their own links in rows, the title row or the footer.
   */
  to?: string;
  meta?: ReactNode;
  action?: ReactNode;
  footer?: ReactNode;
  padding?: 'md' | 'none';
  busy?: boolean;
  className?: string;
  children?: ReactNode;
}

/**
 * The frame every home widget uses: a `Panel` that fills its grid cell, so widgets in
 * the same row line up. With `to`, the card is one big tap target; anything else
 * interactive inside it needs `relative z-10` to sit above the stretched link.
 */
export function WidgetPanel({ title, to, meta, action, footer, padding, busy, className, children }: WidgetPanelProps) {
  const heading = to ? (
    <Link
      to={to}
      data-stretched
      className={cn(
        'after:absolute after:inset-0 after:rounded-lg after:content-[""]',
        'focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:-outline-offset-2',
        'focus-visible:after:outline-(--focus-ring) focus-visible:after:outline-solid',
      )}
    >
      {title}
    </Link>
  ) : (
    title
  );

  return (
    <Panel
      title={heading}
      meta={meta}
      action={action ?? (to ? <ChevronRight aria-hidden className="size-5 text-ink-3" /> : undefined)}
      footer={footer}
      padding={padding}
      aria-busy={busy || undefined}
      className={cn(
        'h-full',
        to && 'relative transition-[background-color] duration-150 ease-out has-[a[data-stretched]:hover]:bg-surface-hover',
        className,
      )}
    >
      {children}
    </Panel>
  );
}

/** The "Se alle"-style footer row of a large widget. */
export function PanelLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <Link
      to={to}
      className="flex min-h-12 items-center justify-between gap-2 px-4 text-small font-semibold text-primary transition-[background-color] duration-150 hover:bg-surface-hover focus-visible:-outline-offset-2"
    >
      {children}
      <ArrowRight aria-hidden className="size-4" />
    </Link>
  );
}

/**
 * The one big line of a small widget: a value in large type with a quiet line under it.
 * `tone` colours the value only when it means something (now, urgent).
 */
export function BigLine({
  value,
  detail,
  tone = 'default',
  size = 'title',
}: {
  value: ReactNode;
  detail?: ReactNode;
  tone?: 'default' | 'primary' | 'warning' | 'danger';
  size?: 'title' | 'display' | 'hero';
}) {
  return (
    <div className="min-w-0">
      <p
        className={cn(
          'nums font-bold tracking-tight wrap-break-word',
          size === 'hero' ? 'text-hero leading-none' : size === 'display' ? 'text-display leading-tight' : 'text-title leading-tight',
          tone === 'primary' && 'text-primary',
          tone === 'warning' && 'text-accent-soft-ink',
          tone === 'danger' && 'text-danger',
          tone === 'default' && 'text-ink',
        )}
      >
        {value}
      </p>
      {detail ? <div className="mt-1.5 text-small text-ink-2">{detail}</div> : null}
    </div>
  );
}
