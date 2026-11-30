import { Bookmark } from 'lucide-react';
import type { WidgetSize } from '@shared/types';
import { ButtonLink, EmptyState, ListRow, Panel, RowList } from '@/components/ui';
import { StudyStatusText } from '../components/StudyStatusText';
import { useSavedStudyResults } from '../useStudies';

export interface SavedStudiesWidgetProps {
  size: WidgetSize;
}

const MAX_ROWS: Record<WidgetSize, number> = { small: 2, large: 4 };

/**
 * Home-screen widget: the saved schools and studies with their status against "Ditt snitt"
 * (never the "Hva om?" value). Small shows two rows without the institution line; large
 * shows four with it. Empty: a short hint and a link to the page.
 */
export function SavedStudiesWidget({ size }: SavedStudiesWidgetProps) {
  const saved = useSavedStudyResults({ ignoreWhatIf: true });
  const shown = saved.slice(0, MAX_ROWS[size]);
  const more = saved.length - shown.length;

  return (
    <Panel
      data-widget="saved-studies"
      data-size={size}
      title="Lagrede studier"
      meta={saved.length > 0 && size === 'large' ? <span className="nums">{saved.length} lagret</span> : undefined}
      padding={saved.length > 0 ? 'none' : 'md'}
      footer={
        saved.length > 0 ? (
          <ListRow
            to="/videre-utdanning?vis=lagret"
            title={more > 0 ? `Se alle ${saved.length}` : 'Åpne Videre utdanning'}
            className="min-h-12"
          />
        ) : undefined
      }
      className="h-full"
    >
      {saved.length === 0 ? (
        <EmptyState
          size="compact"
          icon={<Bookmark />}
          title="Ingen lagrede studier ennå"
          description={size === 'large' ? 'Finn skoler og studier du kan søke på, og lagre dem her.' : undefined}
          action={
            <ButtonLink to="/videre-utdanning" variant="secondary" size="sm">
              Finn studier
            </ButtonLink>
          }
          className="py-3"
        />
      ) : (
        <RowList aria-label="Lagrede studier" className="border-t border-line">
          {shown.map(({ study, assessment }) => (
            <ListRow
              key={study.id}
              to={`/videre-utdanning/${study.id}`}
              title={study.title}
              subtitle={size === 'large' ? `${study.institution}, ${study.town}` : undefined}
              meta={<StudyStatusText as="span" assessment={assessment} compact={size === 'small'} />}
              chevron={size === 'large'}
            />
          ))}
        </RowList>
      )}
    </Panel>
  );
}
