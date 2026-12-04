/** Public surface of the travel feature for other features (dashboard, timetable). */
export { useDailyPlan, type DailyPlan, type DailyPlanStatus } from './useDailyPlan';
export { modeColor, modeIcon, modeLabel, modeTitle, lineBadgeColors, type ModeColorClasses } from './lib/modes';
export { LineBadge, type LineBadgeProps } from './components/LineBadge';
export { WalkSpeedControl, formatWalkSpeed } from './components/WalkSpeedControl';
export { ArrivalMarginControl, describeArrivalWindow } from './components/ArrivalMarginControl';
