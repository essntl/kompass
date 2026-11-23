import { cn } from '@/components/ui';

export interface TagListProps {
  tags: string[];
  /** Show at most this many; the rest become "+2". */
  max?: number;
  /** One line only: tags shrink and truncate instead of wrapping (gallery cards). */
  singleLine?: boolean;
  className?: string;
}

/** Skill tags as small neutral pills. */
export function TagList({ tags, max, singleLine = false, className }: TagListProps) {
  if (tags.length === 0) return null;
  const shown = max === undefined ? tags : tags.slice(0, max);
  const rest = tags.length - shown.length;
  return (
    <ul aria-label="Stikkord" className={cn('flex min-w-0 gap-1.5', singleLine ? 'overflow-hidden' : 'flex-wrap', className)}>
      {shown.map((tag) => (
        <li
          key={tag}
          className="inline-flex h-6 max-w-full min-w-0 items-center rounded-full bg-surface-2 px-2.5 text-caption font-medium text-ink-2"
        >
          <span className="truncate">{tag}</span>
        </li>
      ))}
      {rest > 0 ? (
        <li className="inline-flex h-6 shrink-0 items-center rounded-full px-1 text-caption font-medium text-ink-2">
          <span aria-hidden>+{rest}</span>
          <span className="sr-only">og {rest} til</span>
        </li>
      ) : null}
    </ul>
  );
}
