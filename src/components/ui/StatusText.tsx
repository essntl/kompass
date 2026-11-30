import {
  CircleCheck,
  CircleExclamationPoint,
  Clock,
  Info,
  TriangleExclamationPoint,
} from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

export type StatusTone = 'neutral' | 'primary' | 'success' | 'warning' | 'danger' | 'info';

const TONES: Record<StatusTone, { text: string; icon: ReactNode }> = {
  neutral: { text: 'text-ink-2', icon: <Clock /> },
  primary: { text: 'text-primary-soft-ink', icon: <Clock /> },
  success: { text: 'text-success-soft-ink', icon: <CircleCheck /> },
  warning: { text: 'text-accent-soft-ink', icon: <TriangleExclamationPoint /> },
  danger: { text: 'text-danger-soft-ink', icon: <CircleExclamationPoint /> },
  info: { text: 'text-info-soft-ink', icon: <Info /> },
};

export interface StatusTextProps {
  tone?: StatusTone;
  /** Overrides the tone's default icon. Pass `null` for no icon. */
  icon?: ReactNode;
  /** Puts the text on a tinted block. Only for warnings and urgency (§13 rule 5). */
  emphasis?: boolean;
  className?: string;
  children: ReactNode;
}

/**
 * Status as text plus icon (identity v3): "Sendt", "Frist om 3 dager", "Forsinket 4 min".
 * Never colour alone. With `emphasis`, warnings get a soft tinted block.
 */
export function StatusText({ tone = 'neutral', icon, emphasis, className, children }: StatusTextProps) {
  const style = TONES[tone];
  const glyph = icon === undefined ? style.icon : icon;
  return (
    <p
      className={cn(
        'flex items-start gap-1.5 text-small font-medium',
        style.text,
        emphasis &&
          cn(
            'rounded-md p-3',
            tone === 'warning' && 'bg-accent-soft',
            tone === 'danger' && 'bg-danger-soft',
            tone === 'info' && 'bg-info-soft',
            tone === 'success' && 'bg-success-soft',
            (tone === 'neutral' || tone === 'primary') && 'bg-surface-2',
          ),
        className,
      )}
    >
      {glyph ? (
        <span aria-hidden className="mt-0.5 inline-flex shrink-0 [&_svg]:size-4">
          {glyph}
        </span>
      ) : null}
      <span className="min-w-0">{children}</span>
    </p>
  );
}
