import { useLocation } from 'react-router';
import { Card, Page, PageHeader, Section, Stagger, StaggerItem } from '@/components/ui';
import { AskPanel } from './components/AskPanel';
import { PathTeaser } from './components/PathTeaser';
import { TopicCard } from './components/TopicCard';
import { INFO_TOPICS } from './data/topics';

/** Router state set by topic pages that start a question here. */
export interface InfoPageState {
  revealThread?: boolean;
}

/** /info – the assistant, the map of education paths and the eight topics. */
export function InfoPage() {
  const location = useLocation();
  const revealThread = Boolean((location.state as InfoPageState | null)?.revealThread);

  return (
    <Page>
      <PageHeader
        title="Info-hjørnet"
        subtitle="Spør om læreplass, fagbrev og rettighetene dine."
      />

      <AskPanel revealThread={revealThread} />

      <PathTeaser />

      <Section title="Temaer">
        <Card padding="none" className="overflow-hidden">
          <Stagger as="ul" aria-label="Temaer" className="flex flex-col divide-y divide-line">
            {INFO_TOPICS.map((topic) => (
              <StaggerItem as="li" key={topic.id}>
                <TopicCard topic={topic} />
              </StaggerItem>
            ))}
          </Stagger>
        </Card>
      </Section>
    </Page>
  );
}
