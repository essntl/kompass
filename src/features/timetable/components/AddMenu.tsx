import { CalendarPlus, FileUp, Plus } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { Button } from '@/components/ui';
import { tween } from '@/lib/motion';

export interface AddMenuProps {
  onNewEvent: () => void;
  onImport: () => void;
}

const ITEMS = [
  { key: 'new', icon: CalendarPlus, label: 'Ny hendelse', hint: 'En time, en frist eller noe eget' },
  { key: 'import', icon: FileUp, label: 'Importer timeplan', hint: 'Fra Visma InSchool eller en PDF' },
] as const;

/**
 * The timetable's one "add" entry point: a labelled button that opens a small menu with
 * "Ny hendelse" and "Importer timeplan". Esc, a click outside or Tab closes it; ↑/↓ move
 * between the two items.
 */
export function AddMenu({ onNewEvent, onImport }: AddMenuProps) {
  const [open, setOpen] = useState(false);
  const menuId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const itemRefs = useRef<Array<HTMLButtonElement | null>>([]);

  useEffect(() => {
    if (!open) return undefined;
    itemRefs.current[0]?.focus();
    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [open]);

  function close(returnFocus: boolean) {
    setOpen(false);
    if (returnFocus) buttonRef.current?.focus();
  }

  function choose(key: (typeof ITEMS)[number]['key']) {
    close(false);
    if (key === 'new') onNewEvent();
    else onImport();
  }

  function onMenuKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    // Arrow keys stay inside the menu (the page uses ←/→ to move in time).
    event.stopPropagation();
    if (event.key === 'Escape') {
      event.preventDefault();
      close(true);
      return;
    }
    if (event.key === 'Tab') {
      close(false);
      return;
    }
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    event.preventDefault();
    const items = itemRefs.current.filter((item): item is HTMLButtonElement => !!item);
    const index = items.indexOf(document.activeElement as HTMLButtonElement);
    const next = event.key === 'ArrowDown' ? index + 1 : index - 1;
    items[(next + items.length) % items.length]?.focus();
  }

  return (
    <div ref={rootRef} className="relative">
      <Button
        ref={buttonRef}
        // Adding is rare: the shared quiet header "add" (soft, small, plus and label), as on Portefølje.
        variant="soft"
        size="sm"
        icon={<Plus />}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={() => setOpen((value) => !value)}
      >
        Legg til
      </Button>
      <AnimatePresence>
        {open ? (
          <motion.div
            id={menuId}
            role="menu"
            aria-label="Legg til"
            onKeyDown={onMenuKeyDown}
            initial={{ opacity: 0, scale: 0.96, y: -4 }}
            animate={{ opacity: 1, scale: 1, y: 0, transition: tween.fast }}
            exit={{ opacity: 0, scale: 0.98, transition: tween.fast }}
            style={{ transformOrigin: 'top right' }}
            data-surface="raised"
            className="absolute top-full right-0 z-30 mt-2 flex w-72 max-w-[calc(100vw-32px)] flex-col rounded-lg bg-surface p-1.5 shadow-2"
          >
            {ITEMS.map((item, index) => (
              <button
                key={item.key}
                ref={(element) => {
                  itemRefs.current[index] = element;
                }}
                type="button"
                role="menuitem"
                onClick={() => choose(item.key)}
                className="flex min-h-14 items-center gap-3 rounded-md px-3 py-2 text-left transition-[background-color] duration-150 ease-out hover:bg-surface-hover focus-visible:bg-surface-hover"
              >
                <span
                  aria-hidden
                  className="grid size-9 shrink-0 place-items-center rounded-md bg-primary-soft text-primary-soft-ink [&_svg]:size-5"
                >
                  <item.icon />
                </span>
                <span className="min-w-0">
                  <span className="block text-body font-semibold text-ink">{item.label}</span>
                  <span className="block text-small text-ink-2">{item.hint}</span>
                </span>
              </button>
            ))}
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
