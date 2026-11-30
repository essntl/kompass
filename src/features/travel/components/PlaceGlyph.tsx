import type { PlaceIcon } from '@shared/types';
import { Briefcase, BedDouble, Dumbbell, House, MapPin, Users, type LucideIcon } from 'lucide-react';

const ICONS: Record<PlaceIcon, LucideIcon> = {
  home: House,
  family: Users,
  dorm: BedDouble,
  work: Briefcase,
  sport: Dumbbell,
  pin: MapPin,
};

export const PLACE_ICONS: PlaceIcon[] = ['home', 'family', 'dorm', 'work', 'sport', 'pin'];

export function placeIconComponent(icon: PlaceIcon): LucideIcon {
  return ICONS[icon] ?? MapPin;
}

/** The line icon of a saved place. Decorative: the place name is always next to it. */
export function PlaceGlyph({ icon, className }: { icon: PlaceIcon; className?: string }) {
  const Icon = placeIconComponent(icon);
  return <Icon aria-hidden className={className} />;
}
