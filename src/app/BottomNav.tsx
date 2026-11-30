import { motion } from 'motion/react';
import type { MouseEvent } from 'react';
import { Link, useLocation } from 'react-router';
import { cn } from '@/lib/cn';
import { spring } from '@/lib/motion';
import { activeBottomPath, BOTTOM_NAV, type NavDestination } from './navigation';
import { useNavBadges } from './useNavBadges';

/**
 * Mobile tab bar (identity v3, §13 rule 6): docked full width to the bottom edge, white
 * with a hairline on top, and it grows by the home-indicator inset. The active item is
 * emerald and bold; a short emerald bar on the top edge slides between items.
 */
export function BottomNav() {
  const { pathname } = useLocation();
  const badges = useNavBadges();
  const activePath = activeBottomPath(pathname);

  const activeIndex = BOTTOM_NAV.findIndex((item) => item.path === activePath);

  return (
    <nav
      aria-label="Hovedmeny"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface pr-(--safe-right) pb-(--safe-bottom) pl-(--safe-left)"
    >
      <div className="relative mx-auto h-(--nav-height) max-w-[560px]">
        {/*
          The indicator: one element that slides by whole columns (x = index × its own
          width) on a spring, so it can be interrupted mid-flight. Not a shared-layout
          (`layoutId`) animation: those measure in page space and jump on scroll reset.
        */}
        {activeIndex >= 0 ? (
          <motion.span
            aria-hidden
            initial={false}
            animate={{ x: `${activeIndex * 100}%` }}
            transition={spring.indicator}
            className="pointer-events-none absolute top-0 left-0 flex w-1/5 justify-center"
          >
            <span className="-mt-px block h-0.5 w-8 rounded-b-sm bg-primary" />
          </motion.span>
        ) : null}
        <ul className="relative grid h-full grid-cols-5">
          {BOTTOM_NAV.map((item) => (
            <li key={item.path} className="min-w-0">
              <BottomNavItem
                item={item}
                active={item.path === activePath}
                exact={item.path === pathname}
                badge={badges[item.path]}
              />
            </li>
          ))}
        </ul>
      </div>
    </nav>
  );
}

function BottomNavItem({
  item,
  active,
  exact,
  badge,
}: {
  item: NavDestination;
  active: boolean;
  /** Already on the tab's root page (not a sub-page). */
  exact: boolean;
  badge?: number;
}) {
  const Icon = item.icon;
  const hasBadge = badge !== undefined && badge > 0;

  function onClick(event: MouseEvent<HTMLAnchorElement>) {
    // Tapping the tab you are on scrolls to the top, like a native tab bar.
    if (exact) {
      event.preventDefault();
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
    }
  }

  return (
    <Link
      to={item.path}
      onClick={onClick}
      aria-current={active ? 'page' : undefined}
      aria-label={hasBadge ? `${item.label}, ${badge} nye` : undefined}
      draggable={false}
      className="group relative flex h-full flex-col items-center justify-center select-none [-webkit-touch-callout:none] focus-visible:-outline-offset-2"
    >
      <span className="relative flex flex-col items-center gap-0.5 transition-[scale] duration-150 ease-out group-active:scale-[0.94]">
        <span className="relative grid size-6 place-items-center">
          <Icon
            aria-hidden
            strokeWidth={active ? 2.25 : 2}
            className={cn(
              'size-5.5 transition-colors duration-150',
              active ? 'text-primary' : 'text-ink-2',
            )}
          />
          {hasBadge ? (
            <span
              aria-hidden
              className="nums absolute -top-1.5 -right-2.5 grid h-4.5 min-w-4.5 place-items-center rounded-full bg-primary px-1 text-caption leading-none font-bold text-primary-ink ring-2 ring-surface"
            >
              {badge > 9 ? '9+' : badge}
            </span>
          ) : null}
        </span>
        <span
          className={cn(
            'max-w-full truncate text-caption leading-4 transition-colors duration-150',
            active ? 'font-bold text-primary' : 'font-medium text-ink-2',
          )}
        >
          {item.label}
        </span>
      </span>
    </Link>
  );
}
