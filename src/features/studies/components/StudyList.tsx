import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useRef } from 'react';
import { spring, staggerDelay, tween } from '@/lib/motion';
import type { StudyResult } from '../logic/list';
import { StudyCard } from './StudyCard';

/**
 * The cards. They enter with a short stagger on first render; after that a filter or
 * "Hva om?" change is one motion: leaving cards fade out (popLayout), the rest slide.
 */
export function StudyList({ results, label }: { results: StudyResult[]; label: string }) {
  const mounted = useRef(false);
  useEffect(() => {
    mounted.current = true;
  }, []);

  return (
    <ul className="relative grid grid-cols-1 gap-3" aria-label={label}>
      <AnimatePresence mode="popLayout" initial>
        {results.map((result, index) => (
          <motion.li
            key={result.study.id}
            layout="position"
            initial={{ opacity: 0, y: mounted.current ? 0 : 8 }}
            animate={{
              opacity: 1,
              y: 0,
              transition: { ...tween.slow, delay: mounted.current ? 0 : staggerDelay(index) },
            }}
            exit={{ opacity: 0, transition: tween.fast }}
            transition={{ layout: spring.layout }}
          >
            <StudyCard result={result} />
          </motion.li>
        ))}
      </AnimatePresence>
    </ul>
  );
}
