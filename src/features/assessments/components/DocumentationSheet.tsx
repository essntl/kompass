import type { Subject } from '@shared/types';
import { FileCheck, Info } from 'lucide-react';
import { useId, useState } from 'react';
import { Button, Chip, ChipGroup, Field, Sheet, Textarea, toast } from '@/components/ui';
import {
  DOCUMENTATION_KINDS,
  DOCUMENTATION_KIND_LABELS,
  useAbsenceDocsStore,
  type DocumentationKind,
} from '../absenceDocsStore';

export interface DocumentationSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  subject: Subject | null;
  /** Maximum undocumented 45-minute lessons available to document for this subject. */
  maxLessons: number;
}

/**
 * Bottom sheet / dialog for documenting valid absence in a subject (demo mode).
 * Resets its fields each time it opens for a subject.
 */
export function DocumentationSheet({ open, onOpenChange, subject, maxLessons }: DocumentationSheetProps) {
  const key = `${subject?.id ?? 'none'}-${open ? 'open' : 'closed'}`;
  return (
    <DocumentationSheetBody
      key={key}
      open={open}
      onOpenChange={onOpenChange}
      subject={subject}
      maxLessons={maxLessons}
    />
  );
}

function DocumentationSheetBody({ open, onOpenChange, subject, maxLessons }: DocumentationSheetProps) {
  const addDocumentation = useAbsenceDocsStore((s) => s.addDocumentation);
  const [kind, setKind] = useState<DocumentationKind>('lege');
  const [lessons, setLessons] = useState(1);
  const [note, setNote] = useState('');
  const formId = useId();

  const limit = Math.max(1, Math.min(maxLessons, 6));
  const lessonChoices = Array.from({ length: limit }, (_, index) => index + 1);

  function submit() {
    if (!subject) return;
    addDocumentation({
      subjectId: subject.id,
      kind,
      lessons: Math.min(lessons, limit),
      note: note.trim() || undefined,
    });
    onOpenChange(false);
    toast.success('Dokumentasjon er lagt til', {
      description: `${subject.name}: ${lessons === 1 ? '1 time' : `${lessons} timer`} dokumentert.`,
    });
  }

  return (
    <Sheet
      open={open && subject !== null}
      onOpenChange={onOpenChange}
      title="Legg til dokumentasjon"
      description={
        subject
          ? `Gyldig dokumentasjon teller ikke mot 10 %-grensen i ${subject.name}.`
          : undefined
      }
      footer={
        <Button type="submit" form={formId} size="lg" fullWidth icon={<FileCheck />}>
          Lagre dokumentasjon
        </Button>
      }
    >
      <form
        id={formId}
        className="flex flex-col gap-5 pb-2"
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
      >
        <Field label="Type dokumentasjon" as="group">
          {(control) => (
            <ChipGroup aria-labelledby={control['aria-labelledby']}>
              {DOCUMENTATION_KINDS.map((option) => (
                <Chip key={option} selected={kind === option} onClick={() => setKind(option)}>
                  {DOCUMENTATION_KIND_LABELS[option]}
                </Chip>
              ))}
            </ChipGroup>
          )}
        </Field>

        <Field label="Hvor mange timer gjelder det?" as="group">
          {(control) => (
            <ChipGroup aria-labelledby={control['aria-labelledby']}>
              {lessonChoices.map((count) => (
                <Chip key={count} selected={lessons === count} onClick={() => setLessons(count)}>
                  {count === 1 ? '1 time' : `${count} timer`}
                </Chip>
              ))}
            </ChipGroup>
          )}
        </Field>

        <Textarea
          label="Notat"
          optional
          rows={2}
          maxLength={200}
          placeholder="For eksempel dato eller hvem som skrev bekreftelsen"
          value={note}
          onChange={(event) => setNote(event.target.value)}
        />

        <p className="flex items-start gap-2 rounded-md bg-surface-2 p-3 text-small text-ink-2">
          <Info aria-hidden className="mt-0.5 size-4 shrink-0 text-ink-3" />
          <span>Demomodus: Dokumentasjonen lagres lokalt i prototypen og sendes ikke til skolen.</span>
        </p>
      </form>
    </Sheet>
  );
}
