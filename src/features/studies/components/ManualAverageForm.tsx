import { useId, useState, type FormEvent } from 'react';
import { Button, Input } from '@/components/ui';
import { useStudiesStore } from '@/stores/studies';
import { parseAverage } from '../logic/average';
import { formatGrade } from '../logic/status';

/** Typing in your own average (1–6). Saved on "Bruk"; Enter submits. */
export function ManualAverageForm({ onDone }: { onDone?: () => void }) {
  const manual = useStudiesStore((s) => s.manualAverage);
  const setManualAverage = useStudiesStore((s) => s.setManualAverage);
  const [text, setText] = useState(manual === null ? '' : formatGrade(manual));
  const [error, setError] = useState<string | undefined>();
  const id = useId();

  function submit(event: FormEvent) {
    event.preventDefault();
    const value = parseAverage(text);
    if (value === null) {
      setError('Skriv et tall mellom 1 og 6, for eksempel 4,2.');
      return;
    }
    setError(undefined);
    setManualAverage(value);
    setText(formatGrade(value));
    onDone?.();
  }

  return (
    <form onSubmit={submit} className="flex items-start gap-2" noValidate>
      <Input
        id={id}
        label="Snittet ditt (1–6)"
        inputMode="decimal"
        enterKeyHint="done"
        autoComplete="off"
        placeholder="For eksempel 4,2"
        value={text}
        onChange={(event) => setText(event.target.value)}
        error={error}
        wrapperClassName="min-w-0 flex-1"
      />
      <Button type="submit" variant="secondary" className="mt-6.5 h-12!">
        Bruk
      </Button>
    </form>
  );
}
