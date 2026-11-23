# Kompass – shared contracts

This is the single source of truth every workstream builds against. If something here
conflicts with your instinct, follow this file. If something here is impossible, stop and
report it instead of working around it.

Kompass is a prototype student app for Norwegian vocational students (yrkesfag, VG1–VG2).
It is a school project: it must run, look polished and demo well. No real auth, no real
school integrations.

## 1. Language rules

- **Everything the user can see is Norwegian Bokmål**: UI text, labels, mock data, AI answers,
  error messages, `aria-label`s, `alt` text, URL paths.
- **Everything else is English**: code, identifiers, comments, file names, test names.
- Tone of the Norwegian copy: plain and friendly, "du"-form, written for a 16-year-old.
  Short sentences. No exclamation marks in chrome, no emoji in UI text.
  Buttons are a verb (+ object): "Meld fravær", "Lagre", "Legg til oppføring".

## 2. Stack (already installed – do not change versions)

| Area | Choice |
|---|---|
| Build | Vite 8, TypeScript 7 (`strict`), React 19 |
| Routing | `react-router` 8 (data router, `createBrowserRouter`) |
| Styling | Tailwind CSS 4 via `@tailwindcss/vite`, tokens in `src/styles/tokens.css` |
| Motion | `motion` 14 (`import { motion, AnimatePresence } from 'motion/react'`) |
| State | `zustand` 5 + `persist` (localStorage); photos in IndexedDB via `idb-keyval` |
| Icons | `lucide-react` only |
| Dates | `date-fns` 4 with the `nb` locale |
| Primitives | `@radix-ui/react-dialog`, `-slider`, `-switch`, `vaul` (bottom sheets) |
| Server | Express 5 on port 8787, `@anthropic-ai/sdk` 1.x, `zod` 4, `dotenv` |
| ICS | `ical.js` 2 |
| Tests | Vitest 5 (`*.test.ts` next to the code) |

Several of these are newer majors than you may remember. **When an API does not behave as
you expect, read the types in `node_modules/<pkg>` instead of guessing.**

Commands: `npm run dev` (Vite on 5173 + API on 8787), `npm run typecheck`, `npm test`.
Path aliases: `@/…` → `src/…`, `@shared/…` → `shared/…`.

## 3. Folder structure and ownership

```
docs/contracts.md            orchestrator
shared/types.ts              orchestrator   domain types (client + server)
shared/api.ts                orchestrator   request/response types for every route
shared/infoSources.ts        A2             curated, verified source list (client + server)
server/                      A2             Express app, Anthropic proxy, Entur proxy
  index.ts
  routes/                    one file per route group (ai.ts, entur.ts, health.ts)
  prompts/                   every prompt lives here, one file per feature
  mock/                      mock-mode answers used when the API key is missing
  lib/
public/                      A1 (manifest, icons), A3 (public/seed/**)
src/
  main.tsx                   A1
  app/                       A1   router, AppShell, navigation, theme, "Mer" page
  styles/tokens.css          orchestrator   design tokens
  styles/global.css          A1   base styles (imports tokens.css)
  components/ui/             A1   the component library (see §5)
  lib/
    cn.ts, motion.ts         A1
    api.ts, sse.ts           A2   typed client for every backend route
    date.ts, id.ts,
    photos.ts, timetable.ts  A3
  stores/
    settings.ts              orchestrator
    timetable.ts, messages.ts, portfolio.ts,
    apprenticeships.ts, actions.ts, reset.ts   A3
  data/seed/                 A3   (places.ts by orchestrator)
  features/
    dashboard/               D
    timetable/               B
    travel/                  C    (useDailyPlan.ts signature is fixed, see §7)
    settings/                C
    messages/                E
    info/                    F
    portfolio/               G1
    apprenticeships/         G2
```

**Ownership is strict.** Only edit files in the folders you own. If you need a change in
someone else's file, do not make it: describe it in your final report and the orchestrator
will apply it. The only exception is listed in your brief.

Each feature folder contains `routes.tsx` (see §6), its pages, `components/`, and any
feature-local hooks, logic and tests.

## 4. Design system

Direction: **"Kurs"** – see §12 for the identity (fresh emerald and sun yellow, the compass
motif, soft borderless cards, an icon for every subject). Colour is spent on *content*
(subjects, transport modes, status), not on chrome. It should feel like a well-made native
app, not a web template. The tokens, hard rules and motion rules below still apply.

Tokens live in `src/styles/tokens.css`. Read that file. Summary:

- **Colour utilities** (work in light and dark automatically): `bg-bg` (page), `bg-surface`
  (cards), `bg-surface-2` (sunken/inputs), `text-ink` / `text-ink-2` (secondary) /
  `text-ink-3` (tertiary, still AA on `bg`), `border-line`, `border-line-strong`,
  `bg-primary text-primary-ink`, `bg-primary-soft text-primary-soft-ink`,
  `bg-accent text-accent-ink`, `bg-accent-soft text-accent-soft-ink`,
  and `danger` / `success` / `info` in the same `-soft` / `-soft-ink` pattern.
- **Subjects**: 8 categorical colours, `subj-1…8` with `-soft` and `-ink` variants
  (`bg-subj-3-soft text-subj-3-ink`, `bg-subj-3` for bars and dots). Tailwind cannot see
  dynamically built class names, so always go through `subjectColor(n)` from
  `@/components/ui` which returns static class names.
- **Calendar kinds**: classes use their subject colour; `absence` uses `danger`, `custom` uses
  `info`, `deadline` uses `accent` (CSS vars `--event-*`).
- **Transport modes**: `mode-foot|bus|tram|metro|rail|water|coach|bicycle|other`
  via `modeColor(mode)` from the travel feature.
- **Type**: `font-display` (Bricolage Grotesque – page titles, big numbers, the clock time on
  hero cards) and `font-sans` (Figtree – everything else). One scale:
  `text-caption` 12 · `text-small` 14 · `text-body` 16 · `text-heading` 19 · `text-title` 24 ·
  `text-display` 32 · `text-hero` 44. Times and numbers use `tabular-nums`.
- **Radius**: `rounded-sm` 8 (chips, inputs) · `rounded-md` 12 (buttons) · `rounded-lg` 16
  (cards) · `rounded-xl` 24 (sheets, hero cards) · `rounded-full`.
- **Spacing**: Tailwind's 4px scale. Page gutter 16px on mobile, 24–32px on desktop.
  Cards have 16px padding (20px for hero cards). Vertical rhythm between sections: 24px.
- **Elevation**: cards are `bg-surface border border-line` with no shadow. `shadow-2` only for
  things that float (sheets, popovers, the mobile nav), `shadow-3` for dialogs.
- **Motion tokens**: `--dur-fast` 120ms, `--dur-base` 200ms, `--dur-slow` 320ms,
  `ease-out` = `cubic-bezier(0.23, 1, 0.32, 1)`. JS presets in `@/lib/motion`.

Hard rules:

1. No raw hex colours, no arbitrary font sizes or radii in components – tokens only.
2. No violet or purple. No gradients as decoration. No glassmorphism.
3. Light and dark must both look intentional. Never hard-code `text-white` on a token
   background; use the matching `*-ink` token.
4. Minimum touch target 44×44px. Visible `:focus-visible` ring on everything focusable
   (global style provides it; do not remove outlines).
5. Text contrast AA. Never use colour as the only signal (add an icon or label).
6. Every icon-only button has an `aria-label`. Every input has a visible label.

### Motion rules

- Page transitions and the reduced-motion policy are handled by the shell
  (`<MotionConfig reducedMotion="user">` plus a CSS fallback). Pages wrap their content in
  `<Page>` and get the transition for free.
- Lists enter staggered via `<Stagger>` / `<StaggerItem>` (30–50ms apart, 8px rise, fade).
- Press feedback on every tappable element: `active:scale-[0.97]` within 100–160ms (built into
  `Button`, `IconButton`, `Card interactive`, `Chip`).
- Expand/collapse animates height with `motion` layout or `AnimatePresence`, 200–320ms,
  `ease-out`. Shared-element transitions use `layoutId`.
- Only animate `transform` and `opacity` (and layout via `motion`). Nothing loops forever
  except skeleton shimmer and loading spinners.
- Loading states are skeletons shaped like the content, not spinners, for anything that
  takes over ~300ms.
- Hover styles only where a real pointer exists (Tailwind 4's `hover:` already gates on
  `@media (hover: hover)`).

### Mobile baseline (already in global.css – do not fight it)

`100dvh` app shell, safe-area insets on the header and bottom nav, 16px inputs, no tap
highlight, `overscroll-behavior` contained on scroll areas, `touch-action: manipulation` on
controls, `user-select: none` on controls only.

## 5. Component library – `@/components/ui`

A1 builds these; everyone else imports them from the barrel `@/components/ui` and does not
re-implement them. The exact props are in the source; this is the guaranteed surface.

| Component | Purpose |
|---|---|
| `Page` | Page wrapper: max width, gutters, bottom padding for the nav, enter transition. Props: `width?: 'narrow' \| 'wide' \| 'full'`. |
| `PageHeader` | `title`, `subtitle?`, `back?: string \| true`, `actions?`. Display font. |
| `Section` | Titled block: `title`, `action?`, children. |
| `Card` | `interactive?`, `as?`, `padding?: 'none' \| 'md' \| 'lg'`, `tone?: 'default' \| 'sunken' \| 'primary' \| 'accent'`. |
| `Button` | `variant: 'primary' \| 'secondary' \| 'soft' \| 'ghost' \| 'danger'`, `size: 'sm' \| 'md' \| 'lg'`, `icon?`, `iconRight?`, `loading?`, `fullWidth?`. Also `ButtonLink` (router link with the same look). |
| `IconButton` | Icon-only, requires `label` (becomes `aria-label`). |
| `Chip`, `ChipGroup` | Filter/suggestion chips with `selected`. |
| `Badge` | `tone: 'neutral' \| 'primary' \| 'accent' \| 'danger' \| 'success' \| 'info'`. |
| `Field`, `Input`, `Textarea`, `Select` | Form controls with `label`, `hint?`, `error?`. |
| `Switch`, `Slider`, `SegmentedControl` | Toggles; `SegmentedControl` has an animated thumb. |
| `Sheet` | Bottom sheet on mobile, centred dialog on desktop. `open`, `onOpenChange`, `title`, `description?`, `footer?`. Focus trap, Esc, drag to dismiss. |
| `ConfirmDialog` | Destructive confirmation. |
| `Skeleton`, `Spinner` | Loading. `Skeleton` takes `className` for shape. |
| `EmptyState`, `ErrorState` | `icon`, `title`, `description?`, `action?`; `ErrorState` has `onRetry?`. |
| `Stagger`, `StaggerItem` | Staggered list entrance. |
| `Collapse` | Animated height expand/collapse: `open`. |
| `Avatar` | Initials avatar: `name`, `color: SubjectColor`, `size?`. |
| `Tabs` | Underlined tabs with animated indicator. |
| `Toaster`, `toast()` | Lightweight toasts: `toast.success(msg)`, `toast.error(msg)`, `toast(msg)`. |
| `DemoBadge` | Small "Demomodus" pill shown where an answer came from mock mode. |
| `subjectColor(n)` | `{ solid, soft, ink, border, softHover }` static class names for a `SubjectColor`. |
| `cn(...)` | `clsx` wrapper from `@/lib/cn`. |

Hooks from A1: `useMediaQuery(query)`, `useIsDesktop()` (≥1024px), `useAiStatus()`
(`'live' | 'mock' | 'unknown'`, from `/api/health`).

## 6. Routing and navigation

`src/app/router.tsx` builds the router from each feature's `routes.tsx`, which exports
`export const routes: RouteObject[]` (use `lazy` for pages). Feature agents own their
`routes.tsx` and may add sub-routes under their own base path.

| Path | Feature | Nav label |
|---|---|---|
| `/` | dashboard | Hjem |
| `/timeplan` | timetable | Timeplan |
| `/reise` | travel | Reise |
| `/meldinger`, `/meldinger/:threadId` | messages | Meldinger |
| `/info`, `/info/...` | info | Info-hjørnet |
| `/portefolje`, `/portefolje/:entryId` | portfolio | Portefølje |
| `/laerlingplass`, `/laerlingplass/:listingId` | apprenticeships | Lærlingplass |
| `/innstillinger` | settings | Innstillinger |
| `/mer` | app shell | Mer |

- **Mobile (<1024px):** fixed bottom navigation with five items – Hjem, Timeplan, Reise,
  Meldinger, Mer. "Mer" lists Info-hjørnet, Portefølje, Lærlingplass and Innstillinger.
  Detail pages (thread, entry, listing) show a back button in `PageHeader`.
- **Desktop (≥1024px):** left sidebar (264px) with all eight destinations and the student's
  name; content is centred with a max width.
- Unread-message badge on the Meldinger item (`src/app/useNavBadges.ts`).

## 7. State

All stores are zustand + `persist`, storage keys `kompass:<name>`. Types in `shared/types.ts`.

**`useSettingsStore`** (`@/stores/settings`) – exists, read the file. Profile, school and home
`Place`, walking speed (`WALK_PRESETS`, m/s), theme, quick links, `ARRIVAL_WINDOW`.

**`useTimetableStore`** (`@/stores/timetable`)
```ts
subjects: Subject[];
events: CalendarEvent[];           // classes, absences and custom events
addEvent(e: Omit<CalendarEvent, 'id'>): CalendarEvent;
updateEvent(id: string, patch: Partial<CalendarEvent>): void;
removeEvent(id: string): void;
/** ICS import. Replaces earlier events with source 'ics' when `replace` is true. Returns count. */
importEvents(events: Array<Omit<CalendarEvent, 'id'>>, opts?: { replace?: boolean }): number;
/** "Last inn eksempeltimeplan": (re)creates the seed classes around the current week. */
loadSampleTimetable(): void;
clearClasses(): void;
/** Finds a subject by name (case-insensitive) or creates one with the next free colour. */
ensureSubject(name: string): Subject;
```

**`useMessagesStore`** (`@/stores/messages`)
```ts
teachers: Teacher[];
threads: Thread[];
messages: Message[];
absences: AbsenceRecord[];
sendMessage(threadId: string, text: string): Message;       // from the student
receiveMessage(threadId: string, text: string): Message;    // from the teacher, unread
markThreadRead(threadId: string): void;
```

**`usePortfolioStore`** (`@/stores/portfolio`)
```ts
entries: PortfolioEntry[];
addEntry(e: Omit<PortfolioEntry, 'id' | 'createdAt'>): PortfolioEntry;
updateEntry(id: string, patch: Partial<PortfolioEntry>): void;
removeEntry(id: string): void;     // also deletes an idb photo
```

**`useApprenticeshipStore`** (`@/stores/apprenticeships`)
```ts
listings: Listing[];
savedIds: string[];
applications: Application[];
toggleSaved(id: string): void;
submitApplication(a: Omit<Application, 'id' | 'submittedAt'>): Application;
```

**Cross-store actions** (`@/stores/actions`)
```ts
/** Creates the AbsenceRecord, the calendar events (kind 'absence') and an absence-notice
 *  message in the thread of every affected teacher. Whole day → all teachers with a class
 *  that day plus the contact teacher. */
reportAbsence(input: {
  dates: ISODate[]; wholeDay: boolean; classEventIds: string[];
  reason: AbsenceReason; text?: string; source: 'form' | 'ai';
}): AbsenceRecord;
removeAbsence(id: string): void;
```
`@/stores/reset`: `resetDemoData()` restores every store to the seed.

**Derived helpers** (`@/lib/timetable`) – pure functions plus thin hooks:
`eventsOn(events, date)`, `classesOn(events, date)`, `firstClassOn`, `lastClassOn`,
`nextClass(events, now)`, `useCalendarEvents()` (timetable events **plus** saved listing
deadlines as `kind: 'deadline'`, all-day), `useNow(intervalMs)`.

**Dates** (`@/lib/date`): calendar events use `LocalDateTime` strings (`YYYY-MM-DDTHH:mm`,
Oslo wall time, parsed as local time). Entur uses ISO instants. Helpers: `toISODate`,
`toLocalDateTime`, `parseLocal`, `localToInstant`, `formatTime` ("08:15"), `formatDayLong`
("mandag 16. november"), `formatDayShort`, `relativeDay` ("i dag", "i morgen", "på fredag"),
`weekDays(date)`, `isoWeek`. Always format with the `nb` locale through these helpers.

**Photos** (`@/lib/photos`): `savePhoto(blob): Promise<string>` returns an `idb:<key>` ref,
`usePhotoUrl(ref)` resolves `asset:` and `idb:` refs to a URL, `deletePhoto(ref)`,
`fileToDownscaledJpeg(file, maxPx)` and `photoToBase64(ref)` for sending to the AI.

**Travel** (`@/features/travel/useDailyPlan`): the dashboard uses
`useDailyPlan(date): DailyPlan`. The signature in that file is fixed.

### Seed data

On first launch the app looks lived-in: demo student Sara Nilsen (VG1 Teknologi- og
industrifag, Kuben videregående skole), a realistic timetable around the *current* week
(so the dashboard always has a next class), 5 teachers with message history and one unread
message, 5 portfolio entries with images and competence descriptions, 20 fictional
apprenticeship listings with deadlines relative to today (2 already saved).
One class per week (YFF, Thursday) is at the work placement address instead of the school.

## 8. Backend API

Base path `/api` (Vite proxies to `http://localhost:8787`). Types in `shared/api.ts`.
Errors: non-2xx with `{ error: { code, message } }`, `message` in Norwegian.

| Route | Body → Response |
|---|---|
| `GET /api/health` | → `HealthResponse` |
| `POST /api/ai/absence-detect` | `AbsenceDetectRequest` → `AbsenceDetectResponse` |
| `POST /api/ai/info` | `InfoAskRequest` → SSE `StreamEvent`s (`delta`…, `sources`, `done`) |
| `POST /api/ai/portfolio/describe` | `PortfolioDescribeRequest` → `PortfolioDescribeResponse` |
| `POST /api/ai/application-text` | `ApplicationTextRequest` → SSE `StreamEvent`s (`delta`…, `done`) |
| `POST /api/ai/timetable/pdf` | `TimetablePdfRequest` → `TimetablePdfResponse`; a PDF that is not a timetable is 422 `BAD_REQUEST` |
| `GET /api/entur/geocode?q=&lat=&lon=` | → `GeocodeResponse` |
| `POST /api/entur/trips` | `TripsRequest` → `TripsResponse` |

- Model: `claude-haiku-5-5` for every AI route. All prompts in `server/prompts/`.
- **Mock mode:** when `ANTHROPIC_API_KEY` is missing the AI routes still answer, with
  plausible canned/heuristic results and `mock: true`. The UI shows `DemoBadge`. The app must
  never crash or show a raw error because the key is missing.
- Entur goes through the backend only (`ET-Client-Name` header, short in-memory cache).

Client (`@/lib/api`): one typed function per route – `getHealth`, `detectAbsence`,
`streamInfoAnswer`, `describePortfolioEntry`, `streamApplicationText`, `importTimetablePdf`,
`geocode`, `planTrips`.
They throw `ApiError` (`code`, `message` in Norwegian; `code: 'NETWORK'` when offline).
Streaming functions take `{ onDelta, onSources?, signal }` and resolve with `{ mock }`.

## 9. Working rules for agents

- Do not run `git commit`, `git add`, or anything that changes git state. The orchestrator commits.
- Do not add or upgrade npm packages unless your brief says you may. If you need one, say so
  in your final report.
- Do not start servers on ports 5173 or 8787 unless your brief says you may (other agents
  work in the same folder). Verify with `npx tsc --noEmit` and `npx vitest run <your paths>`.
  Type errors in files you do not own are not yours to fix – list them in your report.
- Do not create extra docs, READMEs or planning files.
- Keep files focused: one component per file, feature logic in pure functions that can be tested.
- End with a short report: what you built, files touched, anything unfinished or uncertain,
  and any change you need in a file you do not own.

## 10. As-built notes (phase 1) – read before writing a feature

The foundation is in place. **Read the source before using something**; the dev gallery
`src/app/dev/UiGallery.tsx` (route `/dev/ui`) shows every UI component with realistic usage.

### UI library (`@/components/ui`)
Exports: `Page`, `PageHeader`, `Section`, `Card`, `Button`, `ButtonLink`, `IconButton`, `Chip`,
`ChipGroup`, `Badge`, `DemoBadge`, `Avatar`, `initialsOf`, `Skeleton`, `SkeletonText`,
`Spinner`, `EmptyState`, `ErrorState`, `Field`, `Input`, `Textarea`, `Select`, `Switch`,
`Slider`, `SegmentedControl`, `ThemeSwitcher`, `Sheet`, `ConfirmDialog`, `Toaster`, `toast`,
`Stagger`, `StaggerItem`, `Collapse`, `Tabs`, `TabPanel`, `BrandMark`, `subjectColor`,
`useMediaQuery`, `useIsDesktop`, `useAiStatus`, `cn`.

- `Page`: `width`, plus `fill` for full-height layouts such as chat. Children are spaced 24px
  apart. The page-enter transition lives in `Page` (enter only). **The document scrolls**,
  not an inner container.
- `PageHeader` also sets `document.title`.
- `Card`: tones `default | sunken | primary | primary-soft | accent` (accent is soft amber).
  `padding="lg"` also uses the 24px radius.
- `ButtonLink`: `to`; `https://`, `mailto:` and `tel:` values render an external link.
- `IconButton`: `icon` prop (not children) and `label`.
- `Chip`: boolean `selected` makes it a toggle; undefined gives a suggestion chip.
  `ChipGroup`: `label`, `layout: 'wrap' | 'scroll'`.
- `Input` / `Textarea` / `Select` wrap themselves in a `Field` when `label` is passed
  (`Input` has `leading`/`trailing`, `Textarea` has `autoGrow`, `Select` has `options`).
- `Switch` with `label` renders a full tappable row. `Slider` is single-value:
  `value`, `onValueChange`, `onValueCommit`, `formatValue`, `marks`.
- `SegmentedControl`: `options: { value, label, icon? }[]`, `value`, `onChange`.
- `Sheet`: also `size`, `dismissible`, `flush`. `ConfirmDialog`: `confirmLabel`, `tone`, `onConfirm`.
- `Tabs`: `tabs: { value, label, count? }[]`, `value`, `onChange`, `aria-label`.
- `toast(msg, { description, duration, action })`, `toast.success`, `toast.error`.
- `Avatar`: sizes `sm | md | lg | xl`, `shape`, `initials` (use for company logos too).
- `subjectColor(n)` → `{ solid, soft, ink, border, softHover, text }`.
- `cn` is plain `clsx` – a `className` cannot override a utility the component already sets.
- `global.css` utilities: `hit-44`, `scroll-area`, `no-scrollbar`; variables `--shell-bottom`,
  `--shell-left`, `--gutter`, `--safe-*`. Extra colour utilities derived there:
  `surface-hover`, `raised`, `track`, `placeholder`, `danger-ink`.
- A single-column grid needs an explicit `grid-cols-1`, or a truncating child can push the
  page wider than the viewport.
- Contrast: on `bg-surface-2` and `bg-primary-soft` use `text-ink-2`, not `text-ink-3`.
  Never use `text-accent` for text; use `text-accent-soft-ink`.
- Motion presets and variants: `@/lib/motion`.

### Data layer
- `@/lib/date`: `parseLocal`, `toDate`, `toISODate`, `todayISO`, `toLocalDateTime`, `atTime`,
  `localToInstant`, `minutesBetween`, `daysUntil`, `addDaysISO`, `startOfWeekISO`,
  `weekDays(input, count)` (ISO strings, Monday first), `isoWeek`, `isSameDay`, `isWeekend`,
  `formatTime`, `formatTimeRange`, `formatDayLong`, `formatDayShort`, `formatWeekday`,
  `formatDate`, `formatMonthYear`, `relativeDay`, `formatDaysUntil`, `formatCountdown(ms)`,
  `formatDuration(minutes)`, `formatTimestamp`.
- `@/lib/timetable`: `compareEvents`, `eventsOn`, `classesOn`, `firstClassOn`, `lastClassOn`,
  `nextClass`, `currentClass`, `classesBetween`, `eventPlace(event, school)`,
  `isAbsentFrom(classEvent, events)`, `withoutAbsentClasses(events)`, `minutesOfDay`,
  hooks `useCalendarEvents()` and `useNow(intervalMs)`.
  **Classes are not hidden by absences** – use `withoutAbsentClasses` / `isAbsentFrom` when you
  mean "classes I actually attend".
- `@/lib/absence`: `ABSENCE_REASONS`, `ABSENCE_REASON_LABELS`, `planAbsence`,
  `absenceNoticeText`, `describeAbsence`, `teacherForEvent`, `isContactTeacher`.
- `@/lib/photos`: `savePhoto`, `usePhotoUrl(ref)` (null while loading), `deletePhoto`,
  `fileToDownscaledJpeg`, `photoToBase64(ref)`.
- Stores – extras beyond §7: timetable `useSubject(id)`, `useSubjectMap()`; messages
  `ensureThread(teacherId)`, `useUnreadCount()`, `useThreadUnreadCount`, `useThreadMessages`,
  `useThreadSummaries()`, `useThread`, `useTeacher`, `useAbsence`; portfolio
  `useSortedEntries()`, `usePortfolioEntry(id)`; apprenticeships `useSavedListings()`,
  `useListing(id)`, `useIsSaved(id)`, `useApplicationFor(listingId)`.
- Absence events: whole day = one all-day event per date; per class = one event per class at
  the class time titled "Fravær: <fag>". Deadline events have id `deadline-<listingId>`.
- `resetDemoData()` resets the five core stores, removes other `kompass:*` localStorage keys
  and clears photos. A feature with its own persisted store should reload after reset.
- Seed ids: subjects `subj-pt|kst|yff|norsk|engelsk|matematikk|naturfag|kroppsoving`;
  teachers `t-hilde` (kontaktlærer) `|morten|ingrid|amir|kristian`; threads `th-<name>`;
  entries `pe-weld|circuit|lathe|box|vice`; listings `l-<company>`.
- Seed week: Mon 08:15, Tue 09:55, Wed 08:15, Thu 08:15 at school then YFF 10:30–15:00 at the
  work placement (`location` set), Fri 08:15.

## 11. Phase 3 additions

Two workstreams run in parallel in the same folder. The rules in §9 still apply.

### H – Vurderinger (assessment overview)

An overview of the student's assessments: what is coming up, and what has been assessed
with grade and feedback. Demo data only; nothing comes from a real school system.

- Route `/vurderinger`, detail `/vurderinger/:assessmentId`. Nav label "Vurderinger".
  Desktop sidebar: after Meldinger. Mobile: first item on the "Mer" page.
- Types `Assessment`, `AssessmentResult`, `AssessmentKind`, `Grade` in `shared/types.ts`.
- Store `useAssessmentStore` (`@/stores/assessments`, key `kompass:assessments`):
  `assessments: Assessment[]`, `setSubmitted(id, submitted)`, `reset()`. Part of
  `resetDemoData()`.
- Seed `src/data/seed/assessments.ts`, dated relative to today like the other seeds.
- A subject average is a plain mean of the graded assessments and is always labelled as
  unofficial ("ikke en offisiell karakter").
- Dashboard reminders include assessments in the next 7 days (`ReminderKind 'assessment'`,
  link `/vurderinger/<id>`).
- Owns: `src/features/assessments/**`, `src/stores/assessments.ts`, `src/stores/reset.ts`,
  `src/data/seed/assessments.ts` (+ export in `seed/index.ts`), `src/app/navigation.ts`,
  `src/app/router.tsx`, `src/app/Sidebar.tsx`, `src/app/MorePage.tsx`, and the reminder
  files in `src/features/dashboard/`.

### I – AI-powered PDF timetable import

Visma InSchool cannot export `.ics`, only PDF. The import sheet therefore accepts a PDF, the
backend lets Claude read it and answers with an iCalendar document, and that document goes
through the existing `.ics` import (same parser, same preview, same confirm step).

- `POST /api/ai/timetable/pdf`: `TimetablePdfRequest` → `TimetablePdfResponse` (`shared/api.ts`).
  Client function `importTimetablePdf` in `@/lib/api`.
- The model returns structured lessons; **the server builds the `.ics`** in a pure, tested
  function. Lessons repeat weekly from `weekStart` until the end of the school year.
- Prompt in `server/prompts/timetable.ts`. Mock mode answers with the sample timetable and
  `mock: true`.
- A PDF that is not a timetable gives a Norwegian error, never an empty import.
- Owns: `server/**`, `shared/api.ts`, `src/lib/api.ts` (+ test), `src/features/timetable/**`,
  `public/sample/**`.

## 12. Identity v2 – "Kurs" (replaces the direction in §4; the hard rules in §4 still apply)

Kompass is for 16–18-year-olds at school. It should feel like *their* app: friendly, bright
and easy to read at a glance, never childish and never like a municipal form. The identity
is built from a few things used consistently, not from decoration.

References (Mobbin): Saturn Calendar (a student timetable with personality and one icon per
class), Amie (soft pastel event blocks with coloured text, a week strip of dates), Todoist and
Fixtured (floating pill bottom navigation), Transit (one big number for "when do I leave"),
Mindvalley (calm stat tiles), Speak (soft white cards on a tinted ground).

1. **Two colours of the compass needle.** Fresh emerald (`primary`) and sun yellow
   (`accent`). Emerald carries actions and the one hero card per screen; yellow is the
   signal ("now", "soon", the needle tip). Everything else is neutral, plus subject colours.
2. **The compass motif.** `CompassRose` from `@/components/ui`: large and faint behind
   hero content, at most once per screen. `BrandMark` is visible on mobile too (Hjem header).
3. **Every subject has a face.** `SubjectIcon` (`name`, `color`, `size`, `variant`)
   shows the subject's glyph on a tile in its colour. Use it wherever a subject is listed
   (today's classes, timetable list, assessments, next class). Always with the name in text.
4. **Soft, round, borderless.** Cards are white on the tinted ground with `shadow-1` and no
   border; radii are 10 / 14 / 20 / 28. Primary buttons and chips are pills. Hairlines only
   divide rows inside a card.
5. **Floating navigation on mobile.** A rounded bar that floats above the content with
   `shadow-2`; the active item is a filled pill.
6. **One thing first.** Each screen opens with the single most useful answer in large display
   type ("Gå hjemmefra kl. 07:41", "om 6 dager", "1 t 41 min igjen"), then supporting
   detail. If a screen shows more than three kinds of card above the fold, simplify.
7. **Calm.** No gradients, no glass, no violet, no decorative illustration beyond the compass.
   Colour means something every time it appears. Motion stays as in §4.

Dark theme keeps the same identity: emerald and yellow lighten, grounds stay deep green-black.
