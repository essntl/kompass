import { useCallback, useState } from 'react';

/**
 * A polite live region for edit mode: "Fravær er flyttet til plass 2 av 5." Repeating
 * the same sentence still gets read, because a no-break space toggles at the end.
 */
export function useAnnouncer() {
  const [state, setState] = useState({ text: '', flip: false });
  const announce = useCallback((text: string) => {
    setState((prev) => ({ text, flip: !prev.flip }));
  }, []);
  const region = (
    <p role="status" aria-live="polite" className="sr-only">
      {state.text ? `${state.text}${state.flip ? ' ' : ''}` : ''}
    </p>
  );
  return { announce, region };
}
