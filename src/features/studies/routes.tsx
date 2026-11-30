import type { RouteObject } from 'react-router';

/*
 * Videre utdanning:
 *   /videre-utdanning             average, "Hva om?", the offers (?vis=lagret|veier)
 *   /videre-utdanning/:studyId    one school or study
 */
export const routes: RouteObject[] = [
  {
    path: 'videre-utdanning',
    lazy: async () => ({ Component: (await import('./StudiesPage')).StudiesPage }),
  },
  {
    path: 'videre-utdanning/:studyId',
    lazy: async () => ({ Component: (await import('./StudyDetailPage')).StudyDetailPage }),
  },
];
