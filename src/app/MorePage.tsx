import { Avatar, Card, ListRow, Page, PageHeader, RowList } from '@/components/ui';
import { useSettingsStore } from '@/stores/settings';
import { MORE_NAV, SETTINGS_NAV, type NavDestination } from './navigation';

/**
 * `/mer`: the destinations that do not fit in the bottom navigation, as one plain list
 * like a native settings screen, with the student's profile on top.
 */
export function MorePage() {
  const profile = useSettingsStore((state) => state.profile);
  const schoolName = useSettingsStore((state) => state.schoolName);
  const places = MORE_NAV.filter((item) => item.path !== SETTINGS_NAV.path);
  const settingsListed = MORE_NAV.some((item) => item.path === SETTINGS_NAV.path);

  return (
    <Page>
      <PageHeader title="Mer" />

      <div className="flex items-center gap-4">
        <Avatar name={profile.name} color={1} size="lg" />
        <div className="min-w-0">
          <p className="truncate text-heading font-bold tracking-tight text-ink">{profile.name}</p>
          <p className="text-small text-ink-2">
            {[profile.year, profile.programme, schoolName].filter(Boolean).join(' · ')}
          </p>
        </div>
      </div>

      <nav aria-label="Mer" className="flex flex-col gap-4">
        <Card padding="none" className="overflow-hidden">
          <RowList>
            {places.map((item) => (
              <DestinationRow key={item.path} item={item} />
            ))}
          </RowList>
        </Card>
        {settingsListed ? (
          <Card padding="none" className="overflow-hidden">
            <DestinationRow item={SETTINGS_NAV} />
          </Card>
        ) : null}
      </nav>
    </Page>
  );
}

function DestinationRow({ item }: { item: NavDestination }) {
  const Icon = item.icon;
  return (
    <ListRow
      to={item.path}
      leading={<Icon className="text-ink-2" />}
      title={item.label}
      subtitle={item.description}
      className="min-h-16"
    />
  );
}
