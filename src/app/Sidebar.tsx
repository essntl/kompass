import { motion } from 'motion/react';
import { useLayoutEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router';
import { Avatar, BrandMark, DemoBadge, useAiStatus } from '@/components/ui';
import { cn } from '@/lib/cn';
import { spring } from '@/lib/motion';
import { useSettingsStore } from '@/stores/settings';
import {
  FUTURE_NAV,
  isWithin,
  SETTINGS_NAV,
  SIDEBAR_PRIMARY_NAV,
  type NavDestination,
} from './navigation';
import { useNavBadges } from './useNavBadges';

/** Desktop navigation (≥1024px): brand, all ten destinations, and the student's name. */
export function Sidebar() {
  const { pathname } = useLocation();
  const badges = useNavBadges();
  const profile = useSettingsStore((state) => state.profile);
  const aiStatus = useAiStatus();

  // The pill behind the active item is one element that slides to the item's
  // measured offset inside the nav. Not a shared-layout (`layoutId`) animation:
  // those measure in page space and jump when a navigation also resets scroll.
  const navRef = useRef<HTMLElement>(null);
  const [pill, setPill] = useState<{ top: number; height: number } | null>(null);

  useLayoutEffect(() => {
    const nav = navRef.current;
    if (!nav) return;
    const measure = () => {
      const active = nav.querySelector<HTMLElement>('a[aria-current="page"]');
      setPill((previous) => {
        if (!active) return null;
        const top =
          active.getBoundingClientRect().top - nav.getBoundingClientRect().top + nav.scrollTop;
        const next = { top: Math.round(top), height: active.offsetHeight };
        return previous && previous.top === next.top && previous.height === next.height
          ? previous
          : next;
      });
    };
    measure();
    // The settings item is pushed to the bottom, so its offset follows the window height.
    const observer = new ResizeObserver(measure);
    observer.observe(nav);
    return () => observer.disconnect();
  }, [pathname]);

  const renderItem = (item: NavDestination) => (
    <li key={item.path}>
      <SidebarItem
        item={item}
        active={isWithin(item.path, pathname)}
        badge={badges[item.path]}
      />
    </li>
  );

  return (
    <aside className="fixed inset-y-0 left-0 z-30 flex w-(--sidebar-width) flex-col border-r border-line bg-surface">
      <Link
        to="/"
        aria-label="Kompass, til Hjem"
        className="mx-3 mt-5 mb-4 flex h-12 items-center gap-2.5 rounded-md px-3 focus-visible:-outline-offset-2"
      >
        <BrandMark className="size-8" />
        <span className="text-heading font-bold tracking-tight text-ink">
          Kompass
        </span>
      </Link>

      <nav
        ref={navRef}
        aria-label="Hovedmeny"
        className="scroll-area relative flex flex-1 flex-col px-3 pb-3"
      >
        {/* Mounted only once measured, so it starts in place and animates from then on. */}
        {pill ? (
          <motion.span
            aria-hidden
            initial={false}
            animate={{ y: pill.top }}
            transition={spring.indicator}
            style={{ height: pill.height }}
            className="pointer-events-none absolute inset-x-3 top-0 rounded-md bg-surface-2"
          />
        ) : null}
        <ul className="relative flex flex-col gap-0.5">{SIDEBAR_PRIMARY_NAV.map(renderItem)}</ul>
        <p
          id="sidebar-future"
          className="px-3 pt-6 pb-1.5 text-small font-semibold text-ink-3"
        >
          Veien videre
        </p>
        <ul aria-labelledby="sidebar-future" className="relative flex flex-col gap-0.5">
          {FUTURE_NAV.map(renderItem)}
        </ul>
        <ul className="relative mt-auto flex flex-col gap-0.5 pt-6">{renderItem(SETTINGS_NAV)}</ul>
      </nav>

      <div className="flex flex-col gap-3 border-t border-line px-6 py-4">
        <div className="flex items-center gap-3">
          <Avatar name={profile.name} color={1} size="sm" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-small font-semibold text-ink">{profile.name}</p>
            <p className="truncate text-caption text-ink-2">
              {[profile.year, profile.programme].filter(Boolean).join(' · ')}
            </p>
          </div>
        </div>
        {aiStatus === 'mock' ? <DemoBadge className="self-start" /> : null}
      </div>
    </aside>
  );
}

function SidebarItem({
  item,
  active,
  badge,
}: {
  item: NavDestination;
  active: boolean;
  badge?: number;
}) {
  const Icon = item.icon;
  const hasBadge = badge !== undefined && badge > 0;
  return (
    <Link
      to={item.path}
      aria-current={active ? 'page' : undefined}
      aria-label={hasBadge ? `${item.label}, ${badge} nye` : undefined}
      className={cn(
        'group relative flex h-10 items-center gap-3 rounded-md px-3 text-body select-none',
        'transition-[color,background-color] duration-150 focus-visible:-outline-offset-2',
        active
          ? 'font-semibold text-ink'
          : 'font-medium text-ink-2 hover:bg-surface-hover hover:text-ink',
      )}
    >
      <Icon
        aria-hidden
        strokeWidth={active ? 2.25 : 2}
        className={cn('relative size-5 shrink-0', active ? 'text-primary' : 'text-ink-3')}
      />
      <span className="relative min-w-0 flex-1 truncate">{item.label}</span>
      {hasBadge ? (
        <span
          aria-hidden
          className="nums relative grid h-5 min-w-5 place-items-center rounded-full bg-primary px-1.5 text-caption font-bold text-primary-ink"
        >
          {badge > 99 ? '99+' : badge}
        </span>
      ) : null}
    </Link>
  );
}
