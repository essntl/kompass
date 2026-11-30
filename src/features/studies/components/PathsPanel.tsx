import { GraduationCap, Map, Route } from 'lucide-react';
import { Badge, ListRow, Panel, RowList } from '@/components/ui';
import { PATH_REQUIREMENT_LABELS, type PathRequirement, type ProgrammePath } from '../logic/paths';

function RequirementBadge({ requirement }: { requirement: PathRequirement }) {
  if (requirement === 'none') return null;
  const label = PATH_REQUIREMENT_LABELS[requirement];
  if (requirement === 'yvei') {
    return (
      <Badge tone="info" icon={<Route />}>
        {label}
      </Badge>
    );
  }
  if (requirement === 'gives-gsk') {
    return (
      <Badge tone="success" icon={<GraduationCap />}>
        {label}
      </Badge>
    );
  }
  return (
    <Badge tone="neutral" icon={<GraduationCap />}>
      {label}
    </Badge>
  );
}

/**
 * The paths from the student's programme, each with a tag for påbygg / Y-veien and a link
 * to the same step on the "Utdanningsveier" map (which explains it in full).
 */
export function PathsPanel({ paths, programme }: { paths: ProgrammePath[]; programme: string }) {
  return (
    <Panel
      title={`Veier videre fra ${programme}`}
      padding="none"
      footer={<ListRow to="/info/veier" leading={<Map />} title="Se hele kartet over utdanningsveier" />}
    >
      <RowList ordered aria-label="Veier videre" className="border-t border-line">
        {paths.map((path, index) => (
          <ListRow
            key={path.id}
            to={`/info/veier?steg=${path.id}`}
            leading={
              <span className="nums grid size-6 place-items-center rounded-full border border-line-strong text-caption font-bold text-ink-2">
                {index + 1}
              </span>
            }
            title={path.title}
            clampTitle={false}
            meta={
              <>
                <span className="w-full text-small text-ink-2">{path.detail}</span>
                <RequirementBadge requirement={path.requirement} />
                {path.offerCount ? (
                  <span className="nums text-caption text-ink-2">{path.offerCount} tilbud i listen</span>
                ) : null}
              </>
            }
          />
        ))}
      </RowList>
    </Panel>
  );
}
