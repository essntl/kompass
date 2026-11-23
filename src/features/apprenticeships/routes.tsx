import type { RouteObject } from 'react-router';
import type { ShellHandle } from '@/app/shellHandle';

export const routes: RouteObject[] = [
  {
    path: 'laerlingplass',
    lazy: async () => ({ Component: (await import('./ListingsPage')).ListingsPage }),
  },
  {
    path: 'laerlingplass/:listingId',
    // Has a back button and its own sticky "Søk på plassen" bar, which takes the nav's place.
    handle: { hideBottomNav: true } satisfies ShellHandle,
    lazy: async () => ({ Component: (await import('./ListingDetailPage')).ListingDetailPage }),
  },
];
