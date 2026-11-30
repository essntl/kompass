import { ArrowLeft } from 'lucide-react';
import { useEffect, type ReactNode } from 'react';
import { useNavigate } from 'react-router';
import { cn } from '@/lib/cn';
import { IconButton } from './IconButton';

export interface PageHeaderProps {
  title: string;
  /**
   * A small line above the title, e.g. today's date ("Fredag 27. november"). Identity v3
   * puts the date above the greeting, like a timetable header (§13).
   */
  eyebrow?: ReactNode;
  /** One quiet line under the title, e.g. a count. */
  subtitle?: ReactNode;
  /**
   * Shows a back button. A path (`"/meldinger"`) always goes there;
   * `true` goes one step back in history.
   */
  back?: string | true;
  /** Buttons on the right, usually one `IconButton` or a small `Button`. */
  actions?: ReactNode;
  className?: string;
}

/** The page's `<h1>`, with optional date line above, back button and actions. */
export function PageHeader({ title, eyebrow, subtitle, back, actions, className }: PageHeaderProps) {
  const navigate = useNavigate();

  // The browser tab and the task switcher show which page this is.
  useEffect(() => {
    document.title = `${title} – Kompass`;
    return () => {
      document.title = 'Kompass';
    };
  }, [title]);

  function goBack() {
    if (typeof back === 'string') {
      navigate(back);
    } else if (window.history.state?.idx > 0) {
      navigate(-1);
    } else {
      // Opened directly on a detail page: there is no history to go back to.
      navigate('/');
    }
  }

  return (
    <header className={cn('flex min-h-11 items-start gap-2', className)}>
      {back ? (
        <IconButton
          label="Tilbake"
          icon={<ArrowLeft />}
          onClick={goBack}
          className="-ml-2.5 shrink-0"
        />
      ) : null}
      <div className={cn('min-w-0 flex-1', back ? 'py-1.5' : 'py-0.5')}>
        {/*
          Top-level pages get the full display size. Detail pages (with `back`) often have
          long titles – a listing, an assessment – so they step down to `title` on a phone.
          Long Norwegian compounds may hyphenate instead of overflowing (html lang="nb").
        */}
        {eyebrow ? (
          <p className="mb-0.5 text-small font-semibold text-ink-2 first-letter:uppercase">{eyebrow}</p>
        ) : null}
        <h1
          className={cn(
            'font-bold tracking-tight wrap-break-word hyphens-auto text-ink desktop:text-display',
            back ? 'text-title' : 'text-display',
          )}
        >
          {title}
        </h1>
        {subtitle ? <p className="mt-1 text-small text-ink-2">{subtitle}</p> : null}
      </div>
      {actions ? <div className="flex shrink-0 items-center gap-1">{actions}</div> : null}
    </header>
  );
}
