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
 * hidden while selecting and the bar takes its place (above the home indicator); on
 * desktop it sits inside the content column. Slides up from the bottom edge and leaves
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
          className="fixed inset-x-0 bottom-0 z-(--z-sticky) pr-(--safe-right) pl-[calc(var(--shell-left)+var(--safe-left))]"
        >
          <div className="mx-auto max-w-[1080px] px-(--gutter) pb-(--nav-offset) desktop:pb-6">
            <div
              role="region"
              aria-label="Valgte oppføringer"
              className="flex items-center gap-3 rounded-xl border border-line bg-surface py-2.5 pr-2.5 pl-4 shadow-2"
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
