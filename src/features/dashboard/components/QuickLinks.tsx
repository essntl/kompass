import type { QuickLink } from '@shared/types';
import { ArrowUpRight, Pencil, Plus } from 'lucide-react';
import { useState } from 'react';
import { Button, ListRow, Panel, RowList } from '@/components/ui';
import { useSettingsStore } from '@/stores/settings';
import { displayHost } from '../logic/quickLinks';
import { QuickLinksSheet } from './QuickLinksSheet';
import { quickLinkIcon } from './quickLinkIcons';

/** "Snarveier": the student's own links, opening in a new tab, editable in a sheet. */
export function QuickLinks({ className }: { className?: string }) {
  const links = useSettingsStore((s) => s.quickLinks);
  const [editing, setEditing] = useState(false);
  const [startWithNew, setStartWithNew] = useState(false);

  function openEditor(addNew: boolean) {
    setStartWithNew(addNew);
    setEditing(true);
  }

  return (
    <Panel
      className={className}
      title="Snarveier"
      padding={links.length === 0 ? 'md' : 'none'}
      action={
        links.length > 0 ? (
          <Button variant="ghost" size="sm" icon={<Pencil />} onClick={() => openEditor(false)}>
            Rediger
          </Button>
        ) : null
      }
    >
      {links.length === 0 ? (
        <div className="flex flex-col items-start gap-3">
          <p className="text-small text-ink-2">
            Legg til sidene du bruker mest, for eksempel skole-e-posten.
          </p>
          <Button variant="secondary" size="sm" icon={<Plus />} onClick={() => openEditor(true)}>
            Legg til snarvei
          </Button>
        </div>
      ) : (
        <RowList className="border-t border-line">
          {links.map((link) => (
            <QuickLinkRow key={link.id} link={link} />
          ))}
        </RowList>
      )}

      <QuickLinksSheet open={editing} onOpenChange={setEditing} startWithNew={startWithNew} />
    </Panel>
  );
}

/** One link: its icon, name and site, and an arrow that says "opens elsewhere". */
function QuickLinkRow({ link }: { link: QuickLink }) {
  const Icon = quickLinkIcon(link.icon);
  return (
    <ListRow
      href={link.url}
      leading={<Icon />}
      title={link.label}
      subtitle={displayHost(link.url)}
      trailing={<ArrowUpRight aria-hidden className="size-4 text-ink-3" />}
      className="min-h-0 py-2.5"
    />
  );
}
