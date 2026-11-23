import { ChevronRight } from 'lucide-react';
import { Link } from 'react-router';
import { Avatar, Card, Page, PageHeader } from '@/components/ui';
import { useSettingsStore } from '@/stores/settings';
import { MORE_NAV, SETTINGS_NAV, type NavDestination } from './navigation';

/**
 * `/mer`: the destinations that do not fit in the bottom navigation. The student's
 * places to go are tappable tiles in a two-column grid; settings is a plain row
 * underneath, because it is a different kind of place.
 */
export function MorePage() {
  const profile = useSettingsStore((state) => state.profile);
  const schoolName = useSettingsStore((state) => state.schoolName);
  const places = MORE_NAV.filter((item) => item.path !== SETTINGS_NAV.path);
  const settingsListed = MORE_NAV.some((item) => item.path === SETTINGS_NAV.path);

  return (
    <Page>
      <PageHeader title="Mer" />

      <Card className="flex items-center gap-4">
        <Avatar name={profile.name} color={1} size="lg" />
        <div className="min-w-0">
          <p className="truncate font-display text-heading font-semibold text-ink">{profile.name}</p>
          <p className="text-small text-ink-2">
            {[profile.year, profile.programme, schoolName].filter(Boolean).join(' · ')}
          </p>
        </div>
      </Card>

      <nav aria-label="Mer" className="flex flex-col gap-3">
        <ul className="grid grid-cols-2 gap-3">
          {places.map((item) => (
            <li key={item.path} className="min-w-0">
              <PlaceTile item={item} />
            </li>
          ))}
        </ul>
        {settingsListed ? <SettingsRow item={SETTINGS_NAV} /> : null}
      </nav>
    </Page>
  );
}

function IconTile({ item }: { item: NavDestination }) {
  const Icon = item.icon;
  return (
    <span
      aria-hidden
      className="grid size-11 shrink-0 place-items-center rounded-md bg-primary-soft text-primary-soft-ink"
    >
      <Icon className="size-5.5" />
    </span>
  );
}

function PlaceTile({ item }: { item: NavDestination }) {
  return (
    <Card
      as={Link}
      to={item.path}
      interactive
      className="flex h-full min-h-40 flex-col gap-3"
    >
      <IconTile item={item} />
      <span className="min-w-0">
        <span className="block font-display text-heading font-semibold tracking-tight wrap-break-word hyphens-auto text-ink">
          {item.label}
        </span>
        {item.description ? (
          <span className="mt-0.5 line-clamp-3 block text-small text-ink-2">{item.description}</span>
        ) : null}
      </span>
    </Card>
  );
}

function SettingsRow({ item }: { item: NavDestination }) {
  return (
    <Card as={Link} to={item.path} interactive className="flex min-h-18 items-center gap-4 py-3">
      <span
        aria-hidden
        className="grid size-11 shrink-0 place-items-center rounded-md bg-surface-2 text-ink-2"
      >
        <item.icon className="size-5.5" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-body font-semibold text-ink">{item.label}</span>
        {item.description ? (
          <span className="block text-small text-ink-2">{item.description}</span>
        ) : null}
      </span>
      <ChevronRight aria-hidden className="size-5 shrink-0 text-ink-3" />
    </Card>
  );
}
