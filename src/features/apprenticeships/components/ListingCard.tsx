import { CircleCheck, MapPin, Users } from 'lucide-react';
import { Link } from 'react-router';
import type { Listing } from '@shared/types';
import { Avatar, Badge, Card, cn } from '@/components/ui';
import { useApplicationFor } from '@/stores/apprenticeships';
import { isExpired } from '../logic/deadline';
import { formatPositions } from '../logic/filters';
import { DeadlineBadge } from './DeadlineBadge';
import { SaveHeart } from './SaveHeart';

export interface ListingCardProps {
  listing: Listing;
  now?: Date;
}

/**
 * One listing, built to compare at a glance: company avatar, title, trade and place,
 * then the deadline and the number of places on one line. The title link is stretched
 * over the whole card (one tap target); the heart sits above it as its own button.
 */
export function ListingCard({ listing, now }: ListingCardProps) {
  const application = useApplicationFor(listing.id);
  const expired = isExpired(listing.deadline, now);

  return (
    <Card
      as="article"
      className={cn(
        'relative transition-[scale,background-color] duration-150 ease-out',
        'hover:bg-surface-hover has-[.listing-link:active]:scale-[0.98]',
      )}
    >
      <div className="flex items-start gap-3">
        <Avatar
          name={listing.company}
          initials={listing.logo.initials}
          color={listing.logo.color}
          shape="square"
          size="lg"
          className={cn(expired && 'opacity-60')}
        />
        <div className="min-w-0 flex-1">
          <p className="truncate text-small text-ink-2">{listing.company}</p>
          <h2 className="font-semibold text-ink">
            <Link
              to={`/laerlingplass/${listing.id}`}
              className={cn(
                'listing-link',
                // Stretched link: the whole card opens the listing.
                'after:absolute after:inset-0 after:rounded-lg after:content-[""]',
                'focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-offset-2 focus-visible:after:outline-(--focus-ring)',
              )}
            >
              {listing.title}
            </Link>
          </h2>
          <p className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-small text-ink-2">
            <span className="font-medium text-ink">{listing.trade}</span>
            <span aria-hidden>·</span>
            <span className="inline-flex items-center gap-1">
              <MapPin aria-hidden className="size-3.5 shrink-0" />
              {listing.location}
            </span>
          </p>
        </div>
        <SaveHeart listing={listing} className="relative z-10 -mt-1.5 -mr-1.5" />
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2 border-t border-line pt-3">
        <DeadlineBadge deadline={listing.deadline} now={now} />
        <span className="inline-flex items-center gap-1 text-small text-ink-2">
          <Users aria-hidden className="size-3.5 shrink-0" />
          {formatPositions(listing.positions)}
        </span>
        {application ? (
          <Badge tone="success" icon={<CircleCheck />} className="ml-auto">
            Søknad sendt
          </Badge>
        ) : null}
      </div>
    </Card>
  );
}
