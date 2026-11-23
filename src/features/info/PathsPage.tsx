import { useReducedMotion } from 'motion/react';
import { useRef } from 'react';
import { useSearchParams } from 'react-router';
import { Card, CompassRose, Page, PageHeader, useIsDesktop } from '@/components/ui';
import { PathDetail } from './components/PathDetail';
import { PathMap } from './components/PathMap';
import { useSettingsStore } from '@/stores/settings';
import { getPathNode, type PathNodeId } from './data/paths';
import { nodeForYear, USUAL_TARGET } from './logic/paths';

const DETAIL_ID = 'veier-detalj';

/** /info/veier – the interactive map of paths from Vg1 onward. `?steg=<id>` selects a step. */
export function PathsPage() {
  const [params, setParams] = useSearchParams();
  const selected = getPathNode(params.get('steg'))?.id ?? null;
  const isDesktop = useIsDesktop();
  const reduce = useReducedMotion();
  const detailRef = useRef<HTMLDivElement>(null);
  const profile = useSettingsStore((s) => s.profile);
  const current = nodeForYear(profile.year);
  const programmeName = profile.programme.trim()
    ? profile.programme.trim().charAt(0).toLocaleLowerCase('nb') + profile.programme.trim().slice(1)
    : 'yrkesfag';

  function select(id: PathNodeId) {
    setParams(id === selected ? {} : { steg: id }, { replace: true, preventScrollReset: true });
    // On a phone the explanation sits under the map: bring its top into view if it is off screen.
    requestAnimationFrame(() => {
      const detail = detailRef.current;
      if (!detail) return;
      const { top } = detail.getBoundingClientRect();
      if (top > window.innerHeight - 160) {
        detail.scrollIntoView({ block: 'start', behavior: reduce ? 'auto' : 'smooth' });
      }
    });
  }

  return (
    <Page width="wide">
      <PageHeader
        title="Utdanningsveier"
        subtitle="Veien fra Vg1 til fagbrev, og hva du kan gjøre etterpå."
        back="/info"
      />

      <Card padding="none" className="relative isolate flex flex-col gap-6 overflow-hidden p-4 desktop:p-6">
        <CompassRose className="absolute -top-16 -right-16 -z-10 size-52 text-primary opacity-10" />
        <p className="max-w-md pr-10 text-small text-ink-2">
          {selected
            ? 'Den vanlige veien til steget du valgte, er markert med tall. Trykk på det igjen for å se din egen vei.'
            : `Den vanlige veien på ${programmeName} er markert med tall: Vg1, Vg2, læretid og fagbrev. Trykk på et steg for å lese mer.`}{' '}
          Det finnes også andre veier, og noen fag er lagt opp annerledes.
        </p>
        <div role="group" aria-label="Kart over utdanningsveier" className="pt-2 pb-2">
          <PathMap
            selected={selected}
            onSelect={select}
            orientation={isDesktop ? 'horizontal' : 'vertical'}
            detailId={DETAIL_ID}
            defaultTarget={USUAL_TARGET}
            current={current}
          />
        </div>
      </Card>

      <PathDetail id={DETAIL_ID} selected={selected} ref={detailRef} />
    </Page>
  );
}
