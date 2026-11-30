import type { SubjectColor } from '@shared/types';
import { motion } from 'motion/react';
import { Avatar, cn } from '@/components/ui';
import { formatTime } from '@/lib/date';
import { tween } from '@/lib/motion';
import type { MessageItem } from '../logic/chatItems';
import { AbsenceNoticeBubble } from './AbsenceNoticeBubble';
import { SuggestionCard } from './SuggestionCard';

/**
 * One message in the chat. Rows that exist when the thread opens are just there; rows
 * added while it is open rise and fade in (own bubbles slide in from the right, where
 * the composer is). The parent's `AnimatePresence initial={false}` makes that split.
 */
export function MessageRow({
  item,
  teacherId,
  teacherName,
  teacherColor,
  onSuggestionDismissed,
}: {
  item: MessageItem;
  teacherId: string | undefined;
  teacherName: string;
  /** Shows the teacher's avatar beside the last bubble of each of their groups. */
  teacherColor?: SubjectColor;
  onSuggestionDismissed: () => void;
}) {
  const { message, firstInGroup, lastInGroup } = item;
  const own = message.from === 'student';
  const withAvatar = !own && teacherColor !== undefined;

  return (
    <motion.li
      initial={{ opacity: 0, y: 8, x: own ? 12 : 0 }}
      animate={{ opacity: 1, y: 0, x: 0, transition: tween.base }}
      exit={{ opacity: 0, transition: tween.fast }}
      // `relative` keeps the absolutely positioned sr-only label inside the row (and so
      // inside the scroller) instead of letting it stretch the document.
      className={cn(
        'relative flex flex-col',
        own ? 'items-end' : 'items-start',
        firstInGroup ? 'mt-3' : 'mt-1',
      )}
    >
      <span className="sr-only">{own ? 'Du:' : `${teacherName}:`}</span>
      {message.kind === 'absence' ? (
        <AbsenceNoticeBubble message={message} teacherId={teacherId} joinedAbove={!firstInGroup} />
      ) : (
        <div className={cn('flex max-w-[85%] items-end gap-2 desktop:max-w-[70%]', withAvatar && '-ml-1')}>
          {withAvatar ? (
            lastInGroup ? (
              <Avatar name={teacherName} color={teacherColor} size="sm" />
            ) : (
              <span aria-hidden className="w-8 shrink-0" />
            )
          ) : null}
          <div
            className={cn(
              'min-w-0 px-4 py-2.5 text-body whitespace-pre-wrap break-words',
              own
                ? cn(
                    'rounded-lg rounded-br-sm bg-primary text-primary-ink',
                    !firstInGroup && 'rounded-tr-sm',
                  )
                : cn(
                    // White on the page, a neutral tint inside the white desktop pane.
                    'rounded-lg rounded-bl-sm border border-line bg-surface text-ink',
                    'group-data-[variant=pane]/chat:border-transparent group-data-[variant=pane]/chat:bg-surface-2',
                    !firstInGroup && 'rounded-tl-sm',
                  ),
            )}
          >
            {message.text}
          </div>
        </div>
      )}
      {lastInGroup ? (
        <time
          dateTime={message.sentAt}
          className={cn('mt-1 px-1 text-caption text-ink-3', withAvatar && 'pl-10')}
        >
          {formatTime(message.sentAt)}
        </time>
      ) : null}
      {own && message.kind === 'text' ? (
        <SuggestionCard messageId={message.id} onDismissed={onSuggestionDismissed} />
      ) : null}
    </motion.li>
  );
}
