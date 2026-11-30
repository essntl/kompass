import { Bookmark, BookmarkCheck } from 'lucide-react';
import { useAnimate, useReducedMotion } from 'motion/react';
import { Button, cn, toast } from '@/components/ui';
import { buttonClasses } from '@/components/ui/buttonStyles';
import type { Study } from '@/data/seed/studies';
import { spring } from '@/lib/motion';
import { useIsStudySaved, useStudiesStore } from '@/stores/studies';

function useToggle(study: Study) {
  const saved = useIsStudySaved(study.id);
  const toggleSaved = useStudiesStore((s) => s.toggleSaved);
  const toggle = () => {
    toggleSaved(study.id);
    if (!saved) toast.success('Lagret', { description: 'Du finner den under «Lagret».', id: 'study-saved' });
    return !saved;
  };
  return { saved, toggle };
}

/** Icon-only toggle for cards: a bookmark that fills when saved. */
export function SaveStudyIconButton({ study, className }: { study: Study; className?: string }) {
  const { saved, toggle } = useToggle(study);
  const reduce = useReducedMotion();
  const [scope, animate] = useAnimate<HTMLSpanElement>();

  return (
    <button
      type="button"
      aria-pressed={saved}
      aria-label={`Lagre ${study.title}, ${study.institution}`}
      title={saved ? 'Lagret' : 'Lagre'}
      onClick={() => {
        const nowSaved = toggle();
        if (!reduce && scope.current) animate(scope.current, { scale: nowSaved ? [0.75, 1] : [0.9, 1] }, spring.pop);
      }}
      className={cn(buttonClasses({ variant: 'ghost', size: 'md', iconOnly: true }), className)}
    >
      <span ref={scope} aria-hidden className="inline-flex">
        <Bookmark
          className={cn(
            'transition-[color,fill] duration-150 ease-out',
            saved ? 'fill-current text-primary' : 'fill-transparent text-ink-2',
          )}
        />
      </span>
    </button>
  );
}

/** Full "Lagre" button for the detail page. */
export function SaveStudyButton({ study, fullWidth }: { study: Study; fullWidth?: boolean }) {
  const { saved, toggle } = useToggle(study);
  return (
    <Button
      variant={saved ? 'secondary' : 'primary'}
      icon={saved ? <BookmarkCheck className="text-primary" /> : <Bookmark />}
      aria-pressed={saved}
      onClick={toggle}
      fullWidth={fullWidth}
    >
      {saved ? 'Lagret' : 'Lagre'}
    </Button>
  );
}
