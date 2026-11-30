import { GraduationCap, MapPin, Route } from 'lucide-react';
import { Link } from 'react-router';
import { Badge, Card, cn } from '@/components/ui';
import { formatDistance, KIND_LABELS, type StudyResult } from '../logic/list';
import { formatGrade, pathMark, PATH_MARK_LABELS } from '../logic/status';
import { SaveStudyIconButton } from './SaveStudyButton';
import { StudyStatusText } from './StudyStatusText';

/** The tag that says which step the study needs: "Krever påbygg", "Y-veien, uten påbygg". */
export function PathMarkBadge({ result }: { result: StudyResult }) {
  const mark = pathMark(result.study);
  // "Senere · Etter påbygg" already says it.
  if (mark === 'pabygg' && result.assessment.requirement.later !== 'pabygg') {
    return (
      <Badge tone="neutral" icon={<GraduationCap />}>
        {PATH_MARK_LABELS.pabygg}
      </Badge>
    );
  }
  if (mark === 'yvei') {
    return (
      <Badge tone="info" icon={<Route />}>
        {PATH_MARK_LABELS.yvei}
      </Badge>
    );
  }
  return null;
}

/**
 * One school or study: kind, title, institution and place, then the status against the
 * cut-off. The title link is stretched over the card; the bookmark sits above it.
 */
export function StudyCard({ result }: { result: StudyResult }) {
  const { study, assessment, distanceKm } = result;
  return (
    <Card
      as="article"
      className={cn(
        'relative transition-[scale,background-color] duration-150 ease-out',
        'hover:bg-surface-hover has-[.study-link:active]:scale-[0.985]',
      )}
    >
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-small text-ink-2">
            <span className="font-semibold">{KIND_LABELS[study.kind]}</span>
            <PathMarkBadge result={result} />
          </p>
          <h3 className="mt-1 font-bold tracking-tight wrap-break-word text-ink">
            <Link
              to={`/videre-utdanning/${study.id}`}
              className={cn(
                'study-link',
                'after:absolute after:inset-0 after:rounded-lg after:content-[""]',
                'focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-offset-2 focus-visible:after:outline-(--focus-ring)',
              )}
            >
              {study.title}
            </Link>
          </h3>
          <p className="mt-0.5 flex flex-col items-start text-small text-ink-2">
            <span className="font-medium text-ink">{study.institution}</span>
            <span className="nums inline-flex items-center gap-1">
              <MapPin aria-hidden className="size-3.5 shrink-0" />
              {distanceKm !== null ? `${study.town}, ${formatDistance(distanceKm)}` : study.town}
            </span>
          </p>
        </div>
        <SaveStudyIconButton study={study} className="relative z-10 -mt-1.5 -mr-1.5" />
      </div>

      <div className="mt-3 border-t border-line pt-3">
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
          <StudyStatusText assessment={assessment} />
          {study.cutoff !== null ? (
            <p className="nums text-small text-ink-2">
              Grense i fjor <span className="font-bold text-ink">{formatGrade(study.cutoff)}</span>
            </p>
          ) : !assessment.requirement.met ? (
            <p className="text-small text-ink-2">Ingen grense i fjor</p>
          ) : null}
        </div>
        {assessment.note ? <p className="mt-1 text-small text-ink-2">{assessment.note}</p> : null}
      </div>
    </Card>
  );
}
