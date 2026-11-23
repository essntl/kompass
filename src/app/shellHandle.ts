import { useEffect } from 'react';
import { useMatches } from 'react-router';
import { create } from 'zustand';

/**
 * What a route can ask of the shell through its `handle`.
 *
 * `hideBottomNav`: a page with a back button and its own sticky primary action (the
 * listing detail page) hides the mobile bottom navigation, so the action bar can sit
 * where the nav was instead of floating above it with page text in between.
 */
export interface ShellHandle {
  hideBottomNav?: boolean;
}

function isShellHandle(handle: unknown): handle is ShellHandle {
  return typeof handle === 'object' && handle !== null;
}

/**
 * Temporary modes inside a page that bring their own bottom bar (selecting portfolio
 * entries) hide the nav the same way, like a native app's selection mode. A count, so
 * two of them never undo each other.
 */
const useModeStore = create<{ hiders: number }>(() => ({ hiders: 0 }));

/** Hides the mobile bottom navigation while `active` is true (a page mode with its own bar). */
export function useHideBottomNavWhile(active: boolean): void {
  useEffect(() => {
    if (!active) return undefined;
    useModeStore.setState((s) => ({ hiders: s.hiders + 1 }));
    return () => useModeStore.setState((s) => ({ hiders: s.hiders - 1 }));
  }, [active]);
}

/** True when a matching route, or a page mode, asks to hide the bottom nav. */
export function useHideBottomNav(): boolean {
  const matches = useMatches();
  const byMode = useModeStore((s) => s.hiders > 0);
  return byMode || matches.some((match) => isShellHandle(match.handle) && match.handle.hideBottomNav === true);
}
