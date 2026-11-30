import { FlaskConical } from 'lucide-react';
import type { ComponentPropsWithRef, ReactNode } from 'react';
import { cn } from '@/lib/cn';

export type BadgeTone = 'neutral' | 'primary' | 'accent' | 'danger' | 'success' | 'info';

/*
 * Identity v3 (§13 rule 5): status is text plus icon. Only warnings and urgency
 * (accent, danger) get a tinted background; neutral is a quiet hairline tag; primary,
 * success and info are coloured text with their icon and no fill.
 */
const TONES: Record<BadgeTone, string> = {
  neutral: 'border border-line px-1.5 text-ink-2',
  primary: 'text-primary-soft-ink',
  accent: 'bg-accent-soft px-1.5 text-accent-soft-ink',
  danger: 'bg-danger-soft px-1.5 text-danger-soft-ink',
  success: 'text-success-soft-ink',
  info: 'text-info-soft-ink',
};

export interface BadgeProps extends ComponentPropsWithRef<'span'> {
  tone?: BadgeTone;
  /** Small leading icon. Status badges should have one so colour is not the only signal. */
  icon?: ReactNode;
}

/** Small status label: "Frist om 3 dager", "Sendt", "Fravær". Not interactive. */
export function Badge({ tone = 'neutral', icon, className, children, ...rest }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex h-6 shrink-0 items-center gap-1 rounded-sm align-middle',
        'text-caption font-semibold whitespace-nowrap [&_svg]:size-3.5',
        TONES[tone],
        className,
      )}
      {...rest}
    >
      {icon ? (
        <span aria-hidden className="inline-flex shrink-0">
          {icon}
        </span>
      ) : null}
      {children}
    </span>
  );
}

export interface DemoBadgeProps {
  className?: string;
}

/** Shown next to an AI answer that came from the server's mock mode. */
export function DemoBadge({ className }: DemoBadgeProps) {
  return (
    <Badge
      tone="accent"
      icon={<FlaskConical />}
      title="Dette er et eksempelsvar. Appen kjører uten API-nøkkel."
      className={className}
    >
      Demomodus
    </Badge>
  );
}
