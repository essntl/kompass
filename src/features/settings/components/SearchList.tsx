import { Check, Search, SearchX, X } from 'lucide-react';
import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { IconButton, Input, cn } from '@/components/ui';
import { filterPickerGroups, flattenGroups, type PickerGroup } from '../logic/picker';

/**
 * `className` for a `Sheet` holding a `SearchList`: a fixed height, so the sheet does not
 * jump as the list gets shorter while typing.
 */
export const PICKER_SHEET_HEIGHT = 'h-[88dvh] desktop:h-[min(680px,calc(100dvh-64px))]';

export interface SearchListProps {
  groups: PickerGroup[];
  /** Id of the current choice (gets a check mark and `aria-selected`). */
  value: string | null;
  onSelect: (id: string) => void;
  /** Visible label of the search field, e.g. "Søk etter skole". */
  searchLabel: string;
  /** Name of the list for screen readers, e.g. "Skoler". */
  listLabel: string;
  placeholder?: string;
  /** Focus the search field when it appears (desktop; on a phone it would hide the list). */
  autoFocus?: boolean;
  /** Scroll the current choice into view when the list appears (default true). */
  scrollToValue?: boolean;
}

/**
 * A searchable single-choice list for a sheet (ARIA 1.2 combobox with an always-visible
 * listbox). The search field keeps focus: ↑/↓, Home/End move through the options, Enter
 * picks. Typing filters at once; the first hit becomes active so Enter takes it.
 */
export function SearchList({
  groups,
  value,
  onSelect,
  searchLabel,
  listLabel,
  placeholder,
  autoFocus,
  scrollToValue = true,
}: SearchListProps) {
  const listId = useId();
  const optionId = (id: string) => `${listId}-${id}`;
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState('');

  const visible = useMemo(() => filterPickerGroups(groups, query), [groups, query]);
  const flat = useMemo(() => flattenGroups(visible), [visible]);
  const [activeId, setActiveId] = useState<string | null>(value);
  const activeIndex = flat.findIndex((o) => o.id === activeId);

  useEffect(() => {
    if (!autoFocus) return;
    // After the dialog has moved focus to itself (its effect runs after ours).
    const timer = window.setTimeout(() => inputRef.current?.focus({ preventScroll: true }), 0);
    return () => window.clearTimeout(timer);
  }, [autoFocus]);

  // Start with the current choice in view (on mount only).
  const initialValue = useRef(scrollToValue ? value : null);
  useEffect(() => {
    if (initialValue.current) {
      document.getElementById(`${listId}-${initialValue.current}`)?.scrollIntoView({ block: 'center' });
    }
  }, [listId]);

  function moveTo(index: number) {
    const option = flat[index];
    if (!option) return;
    setActiveId(option.id);
    document.getElementById(optionId(option.id))?.scrollIntoView({ block: 'nearest' });
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (flat.length === 0) return;
    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault();
        moveTo(activeIndex < 0 ? 0 : (activeIndex + 1) % flat.length);
        break;
      case 'ArrowUp':
        event.preventDefault();
        moveTo(activeIndex <= 0 ? flat.length - 1 : activeIndex - 1);
        break;
      case 'Home':
        if (event.ctrlKey || !query) {
          event.preventDefault();
          moveTo(0);
        }
        break;
      case 'End':
        if (event.ctrlKey || !query) {
          event.preventDefault();
          moveTo(flat.length - 1);
        }
        break;
      case 'Enter': {
        const option = flat[activeIndex] ?? flat[0];
        if (option) {
          event.preventDefault();
          onSelect(option.id);
        }
        break;
      }
    }
  }

  const count = flat.length;

  return (
    <div className="flex flex-col">
      <div className="sticky top-0 z-10 bg-surface pt-1 pb-2">
        <Input
          ref={inputRef}
          label={searchLabel}
          type="text"
          role="combobox"
          aria-expanded
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={activeIndex >= 0 ? optionId(flat[activeIndex]!.id) : undefined}
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          enterKeyHint="done"
          placeholder={placeholder}
          value={query}
          onChange={(event) => {
            const next = event.target.value;
            setQuery(next);
            const first = flattenGroups(filterPickerGroups(groups, next))[0];
            setActiveId(next.trim() ? (first?.id ?? null) : value);
            // Back to the top of the sheet, where the best hits are.
            inputRef.current?.closest('.scroll-area')?.scrollTo({ top: 0 });
          }}
          onKeyDown={onKeyDown}
          leading={<Search />}
          trailing={
            query ? (
              <IconButton
                label="Tøm søket"
                icon={<X />}
                size="sm"
                onClick={() => {
                  setQuery('');
                  setActiveId(value);
                  inputRef.current?.focus();
                }}
              />
            ) : undefined
          }
        />
        <p className="sr-only" aria-live="polite" aria-atomic>
          {query.trim() ? (count === 0 ? 'Ingen treff' : `${count} treff`) : ''}
        </p>
      </div>

      <div id={listId} role="listbox" aria-label={listLabel} className="pb-2">
        {count === 0 ? (
          <p className="flex items-center gap-2 px-1 py-6 text-small text-ink-2">
            <SearchX aria-hidden className="size-4 shrink-0" />
            Fant ingenting som passer «{query.trim()}». Prøv et annet ord.
          </p>
        ) : (
          visible.map(renderGroup)
        )}
      </div>
    </div>
  );

  function renderGroup(group: PickerGroup) {
    const headingId = `${listId}-group-${group.id}`;
    return (
      <div
        key={group.id}
        role="group"
        aria-labelledby={group.label ? headingId : undefined}
        className="pt-2 first:pt-0"
      >
        {group.label ? (
          <p id={headingId} className="px-3 pt-2 pb-1 text-small font-semibold text-ink-2">
            {group.label}
          </p>
        ) : null}
        {group.options.map((option) => {
          const selected = option.id === value;
          const active = option.id === flat[activeIndex]?.id;
          return (
            <div
              key={option.id}
              id={optionId(option.id)}
              role="option"
              aria-selected={selected}
              onClick={() => onSelect(option.id)}
              onPointerMove={() => setActiveId(option.id)}
              // Keep focus in the search field when a pointer picks.
              onMouseDown={(event) => event.preventDefault()}
              className={cn(
                'flex min-h-12 cursor-pointer items-center gap-3 rounded-md px-3 py-2.5',
                'transition-[background-color] duration-150 ease-out',
                active ? 'bg-surface-2' : 'hover:bg-surface-hover',
              )}
            >
              <span className="min-w-0 flex-1">
                <span className={cn('block text-body text-ink', selected ? 'font-semibold' : 'font-medium')}>
                  {option.label}
                </span>
                {option.description ? (
                  <span className="block text-small text-ink-2">{option.description}</span>
                ) : null}
              </span>
              {selected ? (
                <span className="flex shrink-0 items-center gap-1 text-small font-semibold text-primary-soft-ink">
                  <Check aria-hidden className="size-5" />
                  <span className="sr-only">Valgt</span>
                </span>
              ) : null}
            </div>
          );
        })}
      </div>
    );
  }
}
