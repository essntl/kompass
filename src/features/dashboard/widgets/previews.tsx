import { Bookmark, Bus, Image, Link2, Mail, MessageCircle, School } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn, railClass, type RailColor } from '@/components/ui';
import type { HomeWidgetId } from '@/stores/homeLayout';

/*
 * Miniatures for the "Legg til widget" sheet: the widget's shape in a few strokes, with
 * its one emphasis in real type so the student recognises it on the home screen. All
 * decorative (aria-hidden); the title and description next to them carry the meaning.
 */

function Frame({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div
      aria-hidden
      className={cn(
        'flex h-18 w-24 shrink-0 flex-col gap-1.5 overflow-hidden rounded-md border border-line bg-surface p-2 text-ink',
        className,
      )}
    >
      {children}
    </div>
  );
}

const WIDTHS = { xs: 'w-4', sm: 'w-7', md: 'w-10', lg: 'w-14', full: 'w-full' } as const;

function Bar({ w = 'md', strong }: { w?: keyof typeof WIDTHS; strong?: boolean }) {
  return <span className={cn('block h-1.5 rounded-full', strong ? 'bg-ink-3' : 'bg-line-strong', WIDTHS[w])} />;
}

function Row({ rail, w = 'lg', end }: { rail: RailColor; w?: keyof typeof WIDTHS; end?: ReactNode }) {
  return (
    <span className="flex h-3 items-center gap-1.5">
      <span className={cn('h-full w-0.5 shrink-0 rounded-full', railClass(rail))} />
      <Bar w={w} />
      {end ? <span className="ml-auto">{end}</span> : null}
    </span>
  );
}

const Caption = ({ children }: { children: ReactNode }) => (
  <span className="text-caption leading-none font-semibold text-ink-2">{children}</span>
);
const Value = ({ children, className }: { children: ReactNode; className?: string }) => (
  <span className={cn('nums text-small leading-none font-bold tracking-tight', className)}>{children}</span>
);

export const WIDGET_PREVIEWS: Record<HomeWidgetId, () => ReactNode> = {
  'next-class': () => (
    <Frame>
      <Caption>Neste time</Caption>
      <Value>om 12 min</Value>
      <Row rail={5} w="md" />
    </Frame>
  ),
  travel: () => (
    <Frame>
      <Caption>Gå kl.</Caption>
      <Value>07:41</Value>
      <span className="flex items-center gap-1 text-ink-3">
        <Bus className="size-3" />
        <Bar w="lg" />
      </span>
    </Frame>
  ),
  today: () => (
    <Frame className="justify-center">
      <Row rail={1} w="lg" />
      <Row rail={5} w="md" />
      <Row rail={3} w="sm" />
    </Frame>
  ),
  reminders: () => (
    <Frame>
      <span className="flex items-center gap-1.5 text-ink-3">
        <MessageCircle className="size-3.5" />
        <Bar w="lg" strong />
      </span>
      <Bar w="full" />
      <Bar w="md" />
    </Frame>
  ),
  assessments: () => (
    <Frame className="justify-center">
      <Row rail={5} w="md" end={<Bar w="xs" strong />} />
      <Row rail={6} w="sm" end={<Bar w="xs" />} />
      <Row rail={3} w="md" end={<Bar w="xs" />} />
    </Frame>
  ),
  grades: () => (
    <Frame>
      <Value className="text-title">5</Value>
      <Bar w="lg" strong />
      <Bar w="md" />
    </Frame>
  ),
  absence: () => (
    <Frame>
      <Value>3,1 %</Value>
      <span className="block h-1.5 w-full overflow-hidden rounded-full bg-surface-2">
        <span className="block h-full w-1/3 rounded-full bg-subj-8" />
      </span>
      <span className="block h-1.5 w-full overflow-hidden rounded-full bg-surface-2">
        <span className="block h-full w-3/4 rounded-full bg-accent" />
      </span>
    </Frame>
  ),
  exams: () => (
    <Frame>
      <Caption>Heldag</Caption>
      <Value>om 12 dager</Value>
      <Row rail={5} w="md" />
    </Frame>
  ),
  'year-plan': () => (
    <Frame className="justify-center">
      <Row rail="success" w="lg" end={<Bar w="xs" />} />
      <Row rail={2} w="md" end={<Bar w="xs" />} />
      <Row rail="accent" w="md" end={<Bar w="xs" />} />
    </Frame>
  ),
  // Plain rows (company, then the deadline right-aligned), as in the widget: no colour tiles.
  'saved-listings': () => (
    <Frame className="justify-center">
      {(['lg', 'md'] as const).map((w, i) => (
        <span key={w} className="flex flex-col gap-1">
          <span className="flex items-center gap-1.5">
            <Bar w={w} strong />
            <span className="ml-auto">
              <Bar w="xs" strong={i === 0} />
            </span>
          </span>
          <Bar w="sm" />
        </span>
      ))}
    </Frame>
  ),
  'saved-studies': () => (
    <Frame className="justify-center">
      {['lg', 'md'].map((w) => (
        <span key={w} className="flex items-center gap-1.5 text-ink-3">
          <Bookmark className="size-3 shrink-0" />
          <Bar w={w as 'lg' | 'md'} />
        </span>
      ))}
      <span className="flex items-center gap-1.5 text-ink-3">
        <School className="size-3 shrink-0" />
        <Bar w="sm" />
      </span>
    </Frame>
  ),
  portfolio: () => (
    <Frame className="flex-row items-center gap-2">
      <span className="grid h-full w-9 shrink-0 place-items-center rounded-sm bg-surface-2 text-ink-3">
        <Image className="size-4" />
      </span>
      <span className="flex flex-1 flex-col gap-1.5">
        <Bar w="full" strong />
        <Bar w="sm" />
      </span>
    </Frame>
  ),
  'quick-links': () => (
    <Frame className="justify-center">
      {[Mail, School, Link2].map((Icon, i) => (
        <span key={i} className="flex items-center gap-1.5 text-ink-3">
          <Icon className="size-3 shrink-0" />
          <Bar w={i === 1 ? 'lg' : 'md'} />
        </span>
      ))}
    </Frame>
  ),
};
