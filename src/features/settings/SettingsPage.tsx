import { Field, Page, PageHeader, ThemeSwitcher } from '@/components/ui';
import { WalkSpeedControl } from '@/features/travel/components/WalkSpeedControl';
import { PlacesSection } from '@/features/travel/settings/PlacesSection';
import { AiStatusRow } from './components/AiStatusRow';
import { ProfileSection } from './components/ProfileSection';
import { ResetDemoRow } from './components/ResetDemoRow';
import { SettingsGroup } from './components/SettingsGroup';

export function SettingsPage() {
  return (
    <Page>
      <PageHeader title="Innstillinger" />

      <ProfileSection />

      <PlacesSection />

      <SettingsGroup title="Reise">
        <WalkSpeedControl />
      </SettingsGroup>

      <SettingsGroup title="Utseende">
        <Field label="Tema" as="group">
          {(control) => <ThemeSwitcher aria-labelledby={control['aria-labelledby']} />}
        </Field>
      </SettingsGroup>

      <SettingsGroup title="Om appen" variant="list">
        <AiStatusRow />
        <ResetDemoRow />
      </SettingsGroup>
    </Page>
  );
}
