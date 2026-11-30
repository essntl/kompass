import { ChevronsUpDown } from 'lucide-react';
import type { Ref } from 'react';
import { Field, cn } from '@/components/ui';

export interface PickerFieldProps {
  label: string;
  /** The chosen value; null shows the placeholder. */
  value: string | null;
  /** A quiet second line, e.g. the school's address. */
  detail?: string;
  placeholder: string;
  hint?: string;
  disabled?: boolean;
  onOpen: () => void;
  ref?: Ref<HTMLButtonElement>;
}

/**
 * A form field that opens a searchable list in a sheet. It looks like an input (label
 * above, value inside, a chevron on the right) and is a real button, so it works with the
 * keyboard and announces "dialog" to screen readers.
 */
export function PickerField({ label, value, detail, placeholder, hint, disabled, onOpen, ref }: PickerFieldProps) {
  return (
    <Field label={label} hint={hint}>
      {(control) => (
        <button
          ref={ref}
          type="button"
          {...control}
          aria-haspopup="dialog"
          disabled={disabled}
          onClick={onOpen}
          className={cn(
            'flex min-h-12 w-full min-w-0 items-center gap-3 rounded-md border border-line-strong bg-surface px-3 py-2 text-left',
            'transition-[border-color,background-color,scale] duration-150 ease-out active:scale-[0.99]',
            'hover:border-ink-3 disabled:cursor-not-allowed disabled:opacity-50',
          )}
        >
          <span className="min-w-0 flex-1">
            <span className={cn('block text-body', value ? 'text-ink' : 'text-placeholder')}>
              {value ?? placeholder}
            </span>
            {detail ? <span className="block truncate text-small text-ink-2">{detail}</span> : null}
          </span>
          <ChevronsUpDown aria-hidden className="size-5 shrink-0 text-ink-2" />
        </button>
      )}
    </Field>
  );
}
