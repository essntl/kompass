import { FileText } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { Button } from '@/components/ui';
import { useHideBottomNavWhile } from '@/app/shellHandle';
import { tween } from '@/lib/motion';
import { MAX_SELECTION } from '../logic';

export interface SelectionBarProps {
  open: boolean;
  count: number;
  onCancel: () => void;
  onConfirm: () => void;
}

/**
 * Sticky bar while picking entries for an application text. On a phone the bottom nav is
 * hidden while selecting and the bar docks in its place (full width, hairline on top,
 * above the home indicator); on desktop it floats inside the content column. Slides up from the bottom edge and leaves
 * the same way, faster.
 */
export function SelectionBar({ open, count, onCancel, onConfirm }: SelectionBarProps) {
  useHideBottomNavWhile(open);
  return (
    <AnimatePresence>
      {open ? (
        <motion.div
          key="selection-bar"
          initial={{ y: '100%', opacity: 0 }}
          animate={{ y: 0, opacity: 1, transition: tween.slow }}
          exit={{ y: '100%', opacity: 0, transition: tween.base }}
          className="fixed inset-x-0 bottom-0 z-(--z-sticky) border-t border-line bg-surface pr-(--safe-right) pb-(--safe-bottom) pl-[calc(var(--shell-left)+var(--safe-left))] desktop:border-t-0 desktop:bg-transparent desktop:pb-0"
        >
          <div className="mx-auto max-w-[1080px] px-(--gutter) desktop:pb-6">
            <div
              role="region"
              aria-label="Valgte oppføringer"
              className="flex items-center gap-3 py-2 desktop:rounded-lg desktop:border desktop:border-line desktop:bg-surface desktop:py-2.5 desktop:pr-2.5 desktop:pl-4 desktop:shadow-2"
            >
              <p aria-live="polite" className="min-w-0 flex-1 text-small text-ink-2">
                <span className="font-semibold text-ink tabular-nums">
                  {count} av {MAX_SELECTION}
                </span>{' '}
                valgt
              </p>
              <Button variant="ghost" onClick={onCancel}>
                Avbryt
              </Button>
              <Button icon={<FileText />} disabled={count === 0} onClick={onConfirm}>
                Lag tekst
              </Button>
            </div>
          </div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
