import type { WidgetSize } from '@shared/types';
import { ArrowDown, ArrowUp, GripVertical, LayoutGrid, Plus, RectangleHorizontal, RotateCcw, Square, X } from 'lucide-react';
import { AnimatePresence, Reorder, useDragControls } from 'motion/react';
import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Button, cn, IconButton, SegmentedControl } from '@/components/ui';
import { tween } from '@/lib/motion';
import { hiddenWidgetIds, useHomeLayoutStore, type HomeWidget, type HomeWidgetId } from '@/stores/homeLayout';
import { canResize, SIZE_LABELS } from '../widgets/catalog';
import { WIDGETS } from '../widgets/registry';

export interface EditLayoutProps {
  onDone: () => void;
  onReset: () => void;
  onAdd: () => void;
  announce: (text: string) => void;
}

type FocusTarget = { id: HomeWidgetId; action: 'up' | 'down' | 'remove' } | { id: 'add'; action: 'add' };

const SIZE_OPTIONS = [
  { value: 'small' as const, label: SIZE_LABELS.small, icon: <Square /> },
  { value: 'large' as const, label: SIZE_LABELS.large, icon: <RectangleHorizontal /> },
];

/**
 * "Tilpass Hjem": the widgets as a list (Sonos/Klarna style) that is clearly a mode.
 * Every change is saved at once; "Ferdig" only leaves the mode, so nothing is lost on a
 * reload. Reorder by dragging the handle (mouse and touch), with the arrow buttons, or by
 * focusing a row and pressing Space then the arrow keys (motion's Reorder). Moves are
 * announced in a polite live region.
 */
export function EditLayout({ onDone, onReset, onAdd, announce }: EditLayoutProps) {
  const widgets = useHomeLayoutStore((s) => s.widgets);
  const setLayout = useHomeLayoutStore((s) => s.setLayout);
  const moveWidgetBy = useHomeLayoutStore((s) => s.moveWidgetBy);
  const removeWidget = useHomeLayoutStore((s) => s.removeWidget);
  const setWidgetSize = useHomeLayoutStore((s) => s.setWidgetSize);

  const headingRef = useRef<HTMLHeadingElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const pendingFocus = useRef<FocusTarget | null>(null);
  const dragging = useRef<HomeWidgetId | null>(null);
  const hintId = useId();

  const ids = useMemo(() => widgets.map((w) => w.id), [widgets]);
  const hidden = hiddenWidgetIds(widgets);

  // Entering the mode: say so, and start at the top where "Ferdig" is.
  useEffect(() => {
    headingRef.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0 });
    document.title = 'Tilpass Hjem – Kompass';
    return () => {
      document.title = 'Kompass';
    };
  }, []);

  // After a button move or a removal, put focus back where the student expects it.
  useLayoutEffect(() => {
    const target = pendingFocus.current;
    if (!target) return;
    pendingFocus.current = null;
    if (target.id === 'add') {
      document.getElementById('home-edit-add')?.focus();
      return;
    }
    const row = listRef.current?.querySelector(`[data-widget-row="${target.id}"]`);
    const wanted = row?.querySelector<HTMLButtonElement>(`[data-action="${target.action}"]`);
    if (wanted && !wanted.disabled) {
      wanted.focus();
      return;
    }
    // Moved to the top or bottom: the other arrow is the one that still works.
    const other = target.action === 'up' ? 'down' : 'up';
    row?.querySelector<HTMLButtonElement>(`[data-action="${other}"]`)?.focus();
  });

  const titleOf = (id: HomeWidgetId) => WIDGETS[id].title;
  const position = (id: HomeWidgetId, order: HomeWidgetId[]) =>
    `${titleOf(id)} er flyttet til plass ${order.indexOf(id) + 1} av ${order.length}.`;

  function move(id: HomeWidgetId, delta: number) {
    const from = ids.indexOf(id);
    const to = Math.max(0, Math.min(ids.length - 1, from + delta));
    if (from === to) return;
    moveWidgetBy(id, delta);
    const order = [...ids];
    order.splice(to, 0, ...order.splice(from, 1));
    pendingFocus.current = { id, action: delta < 0 ? 'up' : 'down' };
    announce(position(id, order));
  }

  function remove(id: HomeWidgetId) {
    const index = ids.indexOf(id);
    const neighbour = ids[index + 1] ?? ids[index - 1];
    removeWidget(id);
    pendingFocus.current = neighbour ? { id: neighbour, action: 'remove' } : { id: 'add', action: 'add' };
    announce(`${titleOf(id)} er fjernet fra Hjem.`);
  }

  function resize(id: HomeWidgetId, size: WidgetSize) {
    setWidgetSize(id, size);
    announce(`${titleOf(id)}: ${SIZE_LABELS[size].toLowerCase()}.`);
  }

  function reorder(next: HomeWidgetId[], moved: HomeWidgetId) {
    const byId = new Map(widgets.map((w) => [w.id, w]));
    setLayout(next.map((id) => byId.get(id)).filter((w): w is HomeWidget => Boolean(w)));
    // Pointer drags announce once, when they end; keyboard moves announce each step.
    if (dragging.current !== moved) announce(position(moved, next));
  }

  return (
    <div className="mx-auto flex w-full max-w-(--content-max) flex-col gap-4">
      {/* The toolbar stays on screen: the student can always finish or start over. */}
      <div className="sticky top-0 z-20 -mx-(--gutter) border-b border-line bg-bg px-(--gutter) pt-[calc(var(--safe-top)+8px)] pb-2 desktop:-mt-4 desktop:pt-4">
        <div className="flex items-center justify-between gap-2">
          <Button variant="ghost" size="sm" icon={<RotateCcw />} onClick={onReset} className="-ml-3">
            Tilbakestill
          </Button>
          <h1
            ref={headingRef}
            tabIndex={-1}
            className="min-w-0 truncate text-center text-body font-bold tracking-tight focus:outline-none"
          >
            Tilpass Hjem
          </h1>
          <Button size="sm" onClick={onDone}>
            Ferdig
          </Button>
        </div>
      </div>

      <p id={hintId} className="text-small text-ink-2">
        Dra i <GripVertical aria-hidden className="inline size-4 align-text-bottom" /> eller bruk pilene for å
        flytte. Endringene lagres med en gang.
        <span className="sr-only">
          {' '}
          Du kan også gå til en widget i lista, trykke mellomrom og flytte den med piltastene.
        </span>
      </p>

      {ids.length === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-lg border border-dashed border-line-strong px-4 py-8 text-center">
          <LayoutGrid aria-hidden className="size-6 text-ink-3" />
          <p className="font-semibold">Ingen widgets på Hjem</p>
          <p className="text-small text-ink-2">Legg til det du vil se.</p>
        </div>
      ) : (
        <Reorder.Group
          ref={listRef}
          axis="y"
          values={ids}
          onReorder={reorder}
          aria-label="Widgets på Hjem, i rekkefølge"
          className="flex flex-col gap-2"
        >
          <AnimatePresence initial={false}>
            {widgets.map((widget, index) => (
              <EditRow
                key={widget.id}
                widget={widget}
                index={index}
                count={widgets.length}
                hintId={hintId}
                onMove={move}
                onRemove={remove}
                onResize={resize}
                onDragStart={() => {
                  dragging.current = widget.id;
                }}
                onDragEnd={() => {
                  dragging.current = null;
                  announce(position(widget.id, useHomeLayoutStore.getState().widgets.map((w) => w.id)));
                }}
              />
            ))}
          </AnimatePresence>
        </Reorder.Group>
      )}

      {hidden.length > 0 ? (
        <Button id="home-edit-add" variant="secondary" icon={<Plus />} onClick={onAdd} fullWidth>
          Legg til widget
        </Button>
      ) : (
        <p id="home-edit-add" tabIndex={-1} className="text-center text-small text-ink-2 focus:outline-none">
          Alle widgetene er på Hjem.
        </p>
      )}
    </div>
  );
}

interface EditRowProps {
  widget: HomeWidget;
  index: number;
  count: number;
  hintId: string;
  onMove: (id: HomeWidgetId, delta: number) => void;
  onRemove: (id: HomeWidgetId) => void;
  onResize: (id: HomeWidgetId, size: WidgetSize) => void;
  onDragStart: () => void;
  onDragEnd: () => void;
}

function EditRow({ widget, index, count, hintId, onMove, onRemove, onResize, onDragStart, onDragEnd }: EditRowProps) {
  const controls = useDragControls();
  const [lifted, setLifted] = useState(false);
  const def = WIDGETS[widget.id];
  const Icon = def.icon;
  const resizable = canResize(widget.id);

  return (
    <Reorder.Item
      value={widget.id}
      dragListener={false}
      dragControls={controls}
      data-widget-row={widget.id}
      aria-label={`${def.title}, plass ${index + 1} av ${count}`}
      aria-roledescription="flyttbar widget"
      aria-describedby={hintId}
      // Opacity only: y belongs to the drag gesture.
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 0.98, transition: tween.fast }}
      transition={tween.base}
      onDragStart={() => {
        setLifted(true);
        onDragStart();
      }}
      onDragEnd={() => {
        setLifted(false);
        onDragEnd();
      }}
      className={cn(
        'relative rounded-lg border bg-surface focus-visible:outline-offset-2',
        lifted ? 'border-line-strong shadow-2' : 'border-line',
      )}
    >
      <div className="flex items-center gap-1 pt-2 pr-2">
        {/* Pointer-only drag handle; keyboard users have the arrows and Space on the row. */}
        <span
          aria-hidden
          onPointerDown={(event) => {
            event.preventDefault();
            controls.start(event);
          }}
          className="flex h-11 w-10 shrink-0 cursor-grab touch-none items-center justify-center text-ink-3 active:cursor-grabbing"
        >
          <GripVertical className="size-5" />
        </span>
        <Icon aria-hidden className="size-5 shrink-0 text-ink-2" />
        <p className="ml-2 min-w-0 flex-1 truncate font-semibold">{def.title}</p>
        <IconButton
          data-action="up"
          size="sm"
          label={`Flytt ${def.title} opp`}
          icon={<ArrowUp />}
          disabled={index === 0}
          onClick={() => onMove(widget.id, -1)}
        />
        <IconButton
          data-action="down"
          size="sm"
          label={`Flytt ${def.title} ned`}
          icon={<ArrowDown />}
          disabled={index === count - 1}
          onClick={() => onMove(widget.id, 1)}
        />
        <IconButton
          data-action="remove"
          size="sm"
          label={`Fjern ${def.title}`}
          icon={<X />}
          onClick={() => onRemove(widget.id)}
        />
      </div>
      {/* The description gets the full width under the title row, so it is never cut. */}
      <p className="pr-3 pb-2 pl-10 text-small text-ink-2">{def.description}</p>
      {/* Size control left, its hint to the right (wrapping in its own column) on every row. */}
      <div className="flex items-center gap-3 border-t border-line py-2 pr-3 pl-10">
        {resizable ? (
          <>
            <SegmentedControl
              size="sm"
              fullWidth={false}
              options={SIZE_OPTIONS}
              value={widget.size}
              onChange={(size) => onResize(widget.id, size)}
              aria-label={`Størrelse på ${def.title}`}
              className="shrink-0"
            />
            <span className="min-w-0 flex-1 text-small text-ink-2">{def.sizeHints[widget.size]}</span>
          </>
        ) : (
          <span className="flex min-h-9 items-center text-small text-ink-2">Finnes bare i stor størrelse</span>
        )}
      </div>
    </Reorder.Item>
  );
}
