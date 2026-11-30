import { LayoutGrid, Plus, SlidersHorizontal } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { Button, cn, EmptyState, Page, toast, useIsDesktop } from '@/components/ui';
import { fade, staggerContainer, staggerItem } from '@/lib/motion';
import { useNow } from '@/lib/timetable';
import { isDefaultLayout, useHomeLayoutStore } from '@/stores/homeLayout';
import { AddWidgetSheet } from './components/AddWidgetSheet';
import { EditLayout } from './components/EditLayout';
import { Greeting } from './components/Greeting';
import { DESKTOP_COLUMNS, MOBILE_COLUMNS, packWidgets } from './logic/layout';
import { useAnnouncer } from './useAnnouncer';
import { WIDGETS } from './widgets/registry';

/** The entrance wave plays once per visit to the app, not every time "Hjem" is tapped. */
let entrancePlayed = false;

const SPAN_CLASSES: Record<number, string> = {
  1: 'col-span-1',
  2: 'col-span-2',
  3: 'col-span-3',
};

/**
 * Hjem – calm by default, and the student decides what is on it.
 *
 * The widgets come from the layout store (`kompass:home`) and the registry. Phone: two
 * columns, large widgets full width, small ones two per row when they are next to each
 * other. Desktop: three columns, large widgets two of them. The grid never reorders
 * anything, so the focus order is the order the student chose.
 *
 * "Tilpass" switches the page into edit mode (`EditLayout`). Edits apply at once and
 * persist; "Ferdig" leaves the mode, "Tilbakestill" goes back to the default (with undo).
 */
export function DashboardPage() {
  const [editing, setEditing] = useState(false);
  const [adding, setAdding] = useState(false);
  /** After edit mode the home view fades back in; on a normal visit it just appears. */
  const [fromEdit, setFromEdit] = useState(false);
  const { announce, region } = useAnnouncer();
  const customiseRef = useRef<HTMLButtonElement>(null);

  const [animateIn] = useState(() => !entrancePlayed);
  useEffect(() => {
    entrancePlayed = true;
  }, []);

  function reset() {
    const before = useHomeLayoutStore.getState().widgets;
    if (isDefaultLayout(before)) {
      announce('Hjem har allerede standardoppsettet.');
      toast('Hjem har allerede standardoppsettet');
      return;
    }
    useHomeLayoutStore.getState().reset();
    announce('Hjem er tilbakestilt til standardoppsettet.');
    toast('Hjem er tilbakestilt', {
      id: 'home-reset',
      action: { label: 'Angre', onClick: () => useHomeLayoutStore.getState().setLayout(before) },
    });
  }

  return (
    <Page width="wide">
      {region}
      <AnimatePresence mode="wait" initial={false}>
        {editing ? (
          <motion.div key="edit" variants={fade} initial="hidden" animate="show" exit="exit">
            <EditLayout
              announce={announce}
              onAdd={() => setAdding(true)}
              onReset={reset}
              onDone={() => {
                setFromEdit(true);
                setEditing(false);
                announce('Ferdig. Hjem er lagret.');
              }}
            />
          </motion.div>
        ) : (
          <motion.div
            key="home"
            variants={animateIn ? staggerContainer : fade}
            initial={animateIn || fromEdit ? 'hidden' : false}
            animate="show"
            exit={{ opacity: 0, transition: { duration: 0.12 } }}
            className="flex flex-col gap-5"
          >
            <HomeView
              customiseRef={customiseRef}
              focusCustomise={fromEdit}
              onCustomise={() => setEditing(true)}
              onAdd={() => setAdding(true)}
            />
          </motion.div>
        )}
      </AnimatePresence>
      <AddWidgetSheet open={adding} onOpenChange={setAdding} announce={announce} />
    </Page>
  );
}

function HomeView({
  customiseRef,
  focusCustomise,
  onCustomise,
  onAdd,
}: {
  customiseRef: React.RefObject<HTMLButtonElement | null>;
  /** Back from edit mode: focus returns to the button that opened it. */
  focusCustomise: boolean;
  onCustomise: () => void;
  onAdd: () => void;
}) {
  const now = useNow(60_000);
  const isDesktop = useIsDesktop();
  const widgets = useHomeLayoutStore((s) => s.widgets);
  const reset = useHomeLayoutStore((s) => s.reset);
  const columns = isDesktop ? DESKTOP_COLUMNS : MOBILE_COLUMNS;
  const placed = packWidgets(widgets, columns);

  // Runs when the view mounts, i.e. after the edit view has faded out.
  useEffect(() => {
    if (focusCustomise) customiseRef.current?.focus({ preventScroll: true });
  }, []);

  return (
    <>
      <motion.div variants={staggerItem}>
        <Greeting now={now} onCustomise={onCustomise} customiseRef={customiseRef} />
      </motion.div>

      {placed.length === 0 ? (
        <motion.div variants={staggerItem} className="rounded-lg border border-dashed border-line-strong">
          <EmptyState
            icon={<LayoutGrid />}
            title="Hjem er tomt"
            description="Legg til det du vil se her, for eksempel neste time eller når du må dra."
            action={
              <div className="flex flex-wrap justify-center gap-2">
                <Button icon={<Plus />} onClick={onAdd}>
                  Legg til widget
                </Button>
                <Button variant="secondary" onClick={reset}>
                  Bruk standardoppsettet
                </Button>
              </div>
            }
          />
        </motion.div>
      ) : (
        <div className={cn('grid gap-4', isDesktop ? 'grid-cols-3' : 'grid-cols-2')}>
          {placed.map((widget) => {
            const { Component } = WIDGETS[widget.id];
            return (
              <motion.div
                key={widget.id}
                variants={staggerItem}
                data-widget-id={widget.id}
                data-size={widget.size}
                className={cn('min-w-0', SPAN_CLASSES[widget.span])}
              >
                <Component size={widget.size} />
              </motion.div>
            );
          })}
        </div>
      )}

      {placed.length > 0 ? (
        <motion.div variants={staggerItem} className="flex justify-center">
          <Button variant="ghost" size="sm" icon={<SlidersHorizontal />} onClick={onCustomise}>
            Tilpass Hjem
          </Button>
        </motion.div>
      ) : null}
    </>
  );
}
