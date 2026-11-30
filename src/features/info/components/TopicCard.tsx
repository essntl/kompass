import { ChevronRight } from 'lucide-react';
import { Link } from 'react-router';
import type { InfoTopic } from '../data/topics';

/**
 * A topic on /info as a plain row in the grouped topic list, linking to its page. The
 * topic's icon is a quiet line glyph, no coloured tile (identity v3).
 */
export function TopicCard({ topic }: { topic: InfoTopic }) {
  const Icon = topic.icon;
  return (
    <Link
      to={`/info/tema/${topic.id}`}
      className="flex min-h-16 items-center gap-3 px-4 py-3.5 transition-colors duration-150 ease-out hover:bg-surface-hover focus-visible:-outline-offset-2 active:bg-surface-2"
    >
      <Icon aria-hidden className="size-5 shrink-0 text-ink-2" />
      <span className="min-w-0 flex-1">
        <span className="block font-semibold text-ink">{topic.title}</span>
        <span className="block text-small text-ink-2">{topic.lead}</span>
      </span>
      <ChevronRight aria-hidden className="size-5 shrink-0 text-ink-3" />
    </Link>
  );
}
