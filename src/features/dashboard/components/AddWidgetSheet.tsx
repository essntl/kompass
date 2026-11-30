import { Check, Plus } from 'lucide-react';
import { useLayoutEffect, useRef, useState } from 'react';
import { Button, Sheet } from '@/components/ui';
import { useHomeLayoutStore, type HomeWidgetId } from '@/stores/homeLayout';
import { SIZE_LABELS, widgetsByGroup } from '../widgets/catalog';
import { WIDGETS } from '../widgets/registry';

export interface AddWidgetSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  announce: (text: string) => void;
}

/**
 * "Legg til widget": every widget, grouped, with a miniature, one sentence and the sizes
 * it comes in. Widgets already on Hjem are marked instead of hidden, so the list is the
 * same every time. Adding keeps the sheet open, so several can be added in one go.
 */
export function AddWidgetSheet({ open, onOpenChange, announce }: AddWidgetSheetProps) {
  const widgets = useHomeLayoutStore((s) => s.widgets);
  const addWidget = useHomeLayoutStore((s) => s.addWidget);
  const shown = new Set(widgets.map((w) => w.id));
  const [justAdded, setJustAdded] = useState<HomeWidgetId | null>(null);
  const statusRefs = useRef(new Map<HomeWidgetId, HTMLElement>());

  // The button turns into a status line; keep focus on that row.
  useLayoutEffect(() => {
    if (!justAdded) return;
    statusRefs.current.get(justAdded)?.focus();
    setJustAdded(null);
  }, [justAdded]);

  function add(id: HomeWidgetId) {
    addWidget(id);
    setJustAdded(id);
    announce(`${WIDGETS[id].title} er lagt til nederst på Hjem.`);
  }

  return (
    <Sheet
      open={open}
      onOpenChange={onOpenChange}
      title="Legg til widget"
      description="Velg hva du vil se på Hjem. Nye widgets havner nederst."
      size="lg"
      flush
    >
      <div className="flex flex-col gap-2 pb-4">
        {widgetsByGroup().map(({ group, ids }) => (
          <section key={group.id} aria-labelledby={`add-group-${group.id}`}>
            <h3 id={`add-group-${group.id}`} className="px-4 pt-3 pb-1 text-small font-semibold text-ink-2 desktop:px-6">
              {group.title}
            </h3>
            <ul className="divide-y divide-line">
              {ids.map((id) => {
                const def = WIDGETS[id];
                const isShown = shown.has(id);
                return (
                  <li key={id} className="flex items-center gap-3 px-4 py-3 desktop:px-6">
                    <def.Preview />
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold">{def.title}</p>
                      <p className="text-small text-ink-2">{def.description}</p>
                      <p className="mt-0.5 text-caption text-ink-2">
                        {def.sizes.map((size) => SIZE_LABELS[size]).join(' eller ')}
                      </p>
                    </div>
                    {isShown ? (
                      <span
                        ref={(node) => {
                          if (node) statusRefs.current.set(id, node);
                          else statusRefs.current.delete(id);
                        }}
                        tabIndex={-1}
                        className="flex shrink-0 items-center gap-1 text-small font-semibold text-success-soft-ink focus:outline-none"
                      >
                        <Check aria-hidden className="size-4" />
                        På Hjem
                      </span>
                    ) : (
                      <Button
                        variant="secondary"
                        size="sm"
                        icon={<Plus />}
                        onClick={() => add(id)}
                        aria-label={`Legg til ${def.title}`}
                        className="shrink-0"
                      >
                        Legg til
                      </Button>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>
    </Sheet>
  );
}
