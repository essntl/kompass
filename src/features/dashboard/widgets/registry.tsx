import type { WidgetSize } from '@shared/types';
import {
  CalendarClock,
  CalendarDays,
  ClipboardCheck,
  Clock,
  GraduationCap,
  HardHat,
  Images,
  Link,
  ListChecks,
  Route,
  School,
  Star,
  UserX,
  type LucideIcon,
} from 'lucide-react';
import type { ComponentType, ReactNode } from 'react';
import { SavedStudiesWidget } from '@/features/studies/widgets/SavedStudiesWidget';
import { TravelWidget } from '@/features/travel/widgets/TravelWidget';
import { WIDGET_SIZE_RULES, type HomeWidgetId } from '@/stores/homeLayout';
import { cn } from '@/components/ui';
import { QuickLinks } from '../components/QuickLinks';
import { WIDGET_INFO, type WidgetInfo } from './catalog';
import { AbsenceWidget } from './AbsenceWidget';
import { AssessmentsWidget } from './AssessmentsWidget';
import { ExamsWidget } from './ExamsWidget';
import { GradesWidget } from './GradesWidget';
import { NextClassWidget } from './NextClassWidget';
import { PortfolioWidget } from './PortfolioWidget';
import { RemindersWidget } from './RemindersWidget';
import { SavedListingsWidget } from './SavedListingsWidget';
import { TodayWidget } from './TodayWidget';
import { WIDGET_PREVIEWS } from './previews';
import { YearPlanWidget } from './YearPlanWidget';

export interface WidgetDefinition extends WidgetInfo {
  icon: LucideIcon;
  sizes: readonly WidgetSize[];
  defaultSize: WidgetSize;
  Component: ComponentType<{ size: WidgetSize }>;
  Preview: () => ReactNode;
}

/**
 * Other features' widgets render their own frame. Wrapping them in a full-height cell
 * keeps rows even when they don't stretch themselves.
 */
function fill(Widget: ComponentType<{ size: WidgetSize }>): ComponentType<{ size: WidgetSize }> {
  function Filled({ size }: { size: WidgetSize }) {
    return (
      <div className={cn('h-full [&>*]:h-full')}>
        <Widget size={size} />
      </div>
    );
  }
  Filled.displayName = `Filled(${Widget.displayName ?? Widget.name})`;
  return Filled;
}

const QuickLinksWidget = () => <QuickLinks className="h-full" />;

const PARTS: Record<HomeWidgetId, { icon: LucideIcon; Component: ComponentType<{ size: WidgetSize }> }> = {
  'next-class': { icon: Clock, Component: NextClassWidget },
  travel: { icon: Route, Component: fill(TravelWidget) },
  today: { icon: CalendarDays, Component: TodayWidget },
  reminders: { icon: ListChecks, Component: RemindersWidget },
  assessments: { icon: ClipboardCheck, Component: AssessmentsWidget },
  grades: { icon: Star, Component: GradesWidget },
  absence: { icon: UserX, Component: AbsenceWidget },
  exams: { icon: GraduationCap, Component: ExamsWidget },
  'year-plan': { icon: CalendarClock, Component: YearPlanWidget },
  'saved-listings': { icon: HardHat, Component: SavedListingsWidget },
  'saved-studies': { icon: School, Component: fill(SavedStudiesWidget) },
  portfolio: { icon: Images, Component: PortfolioWidget },
  'quick-links': { icon: Link, Component: QuickLinksWidget },
};

/** id → everything the home page, edit mode and the add sheet need about a widget. */
export const WIDGETS: Record<HomeWidgetId, WidgetDefinition> = Object.fromEntries(
  (Object.keys(PARTS) as HomeWidgetId[]).map((id) => [
    id,
    {
      ...WIDGET_INFO[id],
      ...PARTS[id],
      sizes: WIDGET_SIZE_RULES[id].sizes,
      defaultSize: WIDGET_SIZE_RULES[id].defaultSize,
      Preview: WIDGET_PREVIEWS[id],
    },
  ]),
) as Record<HomeWidgetId, WidgetDefinition>;
