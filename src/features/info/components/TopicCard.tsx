import { ChevronRight } from 'lucide-react';
import { Link } from 'react-router';
import { cn, subjectColor } from '@/components/ui';
import type { InfoTopic } from '../data/topics';

/** A topic on /info as a row in the grouped topic list, linking to its page. */
export function TopicCard({ topic }: { topic: InfoTopic }) {
  const color = subjectColor(topic.color);
  const Icon = topic.icon;
  return (
    <Link
      to={`/info/tema/${topic.id}`}
      className="flex min-h-16 items-center gap-3 px-4 py-3.5 transition-colors duration-150 ease-out hover:bg-surface-hover focus-visible:-outline-offset-2 active:bg-surface-2"
    >
      <span aria-hidden className={cn('grid size-10 shrink-0 place-items-center rounded-md', color.soft, color.ink)}>
        <Icon className="size-5" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-semibold text-ink">{topic.title}</span>
        <span className="block text-small text-ink-2">{topic.lead}</span>
      </span>
      <ChevronRight aria-hidden className="size-5 shrink-0 text-ink-3" />
    </Link>
  );
}
