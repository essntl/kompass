import { ArrowUpRight, Globe } from 'lucide-react';
import { Card, cn } from '@/components/ui';

export interface SourceCardProps {
  title: string;
  url: string;
  publisher?: string;
  /** One line on why the source is useful (from the model, or the curated summary). */
  why?: string;
  /** Clamp the description to a few lines (long curated summaries). */
  clamp?: boolean;
  /** `sunken` inside another card (answers, path details), `default` on the page ground. */
  tone?: 'default' | 'sunken';
}

/** "www.vilbli.no/nb/…" → "vilbli.no". */
export function displayDomain(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

/**
 * A link to an official page, opening in a new tab. The domain sits on top with a globe,
 * so it is clear before tapping that this leads to a real website.
 */
export function SourceCard({ title, url, publisher, why, clamp = false, tone = 'default' }: SourceCardProps) {
  const domain = displayDomain(url);
  // "vilbli.no (fylkeskommunene)" already names the site; otherwise show the owner under the title.
  const namesSite = !!publisher && publisher.toLowerCase().includes(domain);
  const owner = publisher && !namesSite ? publisher : undefined;
  return (
    <Card
      as="a"
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      interactive
      tone={tone}
      className="group flex h-full items-start gap-3"
    >
      <div className="min-w-0 flex-1">
        <p className="flex min-w-0 items-center gap-1.5 text-caption font-semibold text-primary-soft-ink">
          <Globe aria-hidden className="size-3.5 shrink-0" />
          <span className="truncate">{namesSite ? publisher : domain}</span>
        </p>
        <p className="mt-1 font-semibold text-ink">
          {title}
          <span className="sr-only"> (åpnes i ny fane)</span>
        </p>
        {owner ? <p className="text-small text-ink-2">{owner}</p> : null}
        {why ? <p className={cn('mt-1.5 text-small text-ink-2', clamp && 'line-clamp-3')}>{why}</p> : null}
      </div>
      <span
        aria-hidden
        className="grid size-8 shrink-0 place-items-center rounded-full bg-primary-soft text-primary-soft-ink transition-transform duration-150 ease-out group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
      >
        <ArrowUpRight className="size-4" />
      </span>
    </Card>
  );
}
