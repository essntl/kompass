import { useEffect, useRef, type CSSProperties } from 'react';
import { Outlet, ScrollRestoration, useLocation, type GetScrollRestorationKeyFunction } from 'react-router';
import { useIsDesktop } from '@/components/ui';
import { buttonClasses } from '@/components/ui/buttonStyles';
import { cn } from '@/lib/cn';
import { BottomNav } from './BottomNav';
import { useHideBottomNav } from './shellHandle';
import { Sidebar } from './Sidebar';

/**
 * A history entry the router did not create (a fresh load from the address bar, a link
 * from outside) has the key "default" on every page load, so positions saved under it
 * leak from one load into the next. Such an entry gets a key of its own for this page
 * load: a fresh load starts at the top, while back/forward inside the app (router keys)
 * still restores. Module-level so the function is stable across renders.
 */
const LOAD_ID = Math.random().toString(36).slice(2, 10);
const scrollKey: GetScrollRestorationKeyFunction = (location) =>
  location.key === 'default' ? `default:${LOAD_ID}:${location.pathname}${location.search}` : location.key;

/**
 * The frame around every page: sidebar on desktop, bottom navigation on mobile.
 *
 * The document itself scrolls (not an inner container), so the browser's own
 * scroll physics, scroll restoration and find-in-page all work. Pages render
 * through `<Page>`, which handles gutters, safe areas and the enter transition;
 * there is deliberately no exit animation, so switching tabs is instant.
 */
export function AppShell() {
  const isDesktop = useIsDesktop();
  const { pathname } = useLocation();
  const mainRef = useRef<HTMLElement>(null);
  const firstRender = useRef(true);

  // After a navigation, start keyboard and screen-reader users at the new page –
  // unless the page already put focus somewhere itself (an autofocused field).
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    const active = document.activeElement;
    const focusIsStale =
      !active || active === document.body || !mainRef.current?.contains(active);
    if (focusIsStale) mainRef.current?.focus({ preventScroll: true });
  }, [pathname]);

  // A route can hide the bottom nav (see `ShellHandle`); the nav's space then goes back
  // to the page, so `--shell-bottom` (page padding, sticky bars) drops to zero.
  const hideBottomNav = useHideBottomNav();
  const showBottomNav = !isDesktop && !hideBottomNav;

  return (
    <div
      className="min-h-dvh bg-bg text-ink"
      style={hideBottomNav ? ({ '--shell-bottom': '0px' } as CSSProperties) : undefined}
    >
      <a href="#innhold" className={cn('skip-link', buttonClasses({ variant: 'primary' }))}>
        Hopp til innholdet
      </a>

      {isDesktop ? <Sidebar /> : null}

      <main
        id="innhold"
        ref={mainRef}
        tabIndex={-1}
        className="min-h-dvh pr-(--safe-right) pl-[calc(var(--shell-left)+var(--safe-left))] outline-none"
      >
        <Outlet />
      </main>

      {showBottomNav ? <BottomNav /> : null}

      <ScrollRestoration getKey={scrollKey} />
    </div>
  );
}
