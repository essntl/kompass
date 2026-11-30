import type { RouteObject } from 'react-router';

/*
 * One route for both paths: the thread id is an optional segment, so on desktop the list
 * pane stays mounted (scroll position, focus) while the right pane switches conversations.
 * (Child routes without an element made React Router warn on every visit.)
 */
export const routes: RouteObject[] = [
  {
    path: 'meldinger/:threadId?',
    lazy: async () => ({
      Component: (await import('./MessagesPage')).MessagesPage,
    }),
  },
];
