import React from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { COLORS, EASE_IN_OUT } from '../styles/tokens';
import { progressBetween, TIMELINE } from '../timeline';

/**
 * Calm, continuous Kompass brand gradient backdrop with slow, subtle ambient motion.
 * Seamlessly darkens to `#090d0c` during Scene 1's opening and Scene 9's loop point
 * so Frame N -> Frame 0 loops without any visible jump.
 */
export const Background: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;

  // Fade the brand emerald gradient in smoothly after Scene 2 starts pushing in,
  // and back out to pure dark loop ground in Scene 9.
  const fadeIn = EASE_IN_OUT(progressBetween(t, 5.4, 7.2));
  const fadeOut = 1 - EASE_IN_OUT(progressBetween(t, TIMELINE.scene9Start, TIMELINE.darkHoldStart));
  const brandOpacity = fadeIn * fadeOut;

  // Slow sinusoidal drift for ambient emerald/amber pools (never competing with foreground)
  const phase = (t / TIMELINE.scene9End) * Math.PI * 2;
  const orb1X = 28 + Math.sin(phase) * 8;
  const orb1Y = 30 + Math.cos(phase * 1.0) * 6;
  const orb2X = 76 + Math.cos(phase) * 7;
  const orb2Y = 72 + Math.sin(phase * 1.0) * 6;

  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.darkLoop, overflow: 'hidden' }}>
      {/* Base deep Kompass emerald-charcoal wash */}
      <AbsoluteFill
        style={{
          opacity: brandOpacity,
          background: `radial-gradient(110% 100% at 50% 45%, ${COLORS.bgMid} 0%, ${COLORS.bgDeep} 62%, ${COLORS.darkLoop} 100%)`,
        }}
      />

      {/* Primary emerald ambient light pool */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          opacity: brandOpacity * 0.55,
          background: `radial-gradient(62% 62% at ${orb1X}% ${orb1Y}%, rgba(8, 122, 101, 0.42) 0%, rgba(8, 122, 101, 0) 70%)`,
        }}
      />

      {/* Subtle warm amber counterbalance glow (matching Kompass needle accent) */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          opacity: brandOpacity * 0.24,
          background: `radial-gradient(50% 50% at ${orb2X}% ${orb2Y}%, rgba(245, 179, 29, 0.22) 0%, rgba(245, 179, 29, 0) 72%)`,
        }}
      />

      {/* Ultra-subtle fine architectural grid (echoes Kompass "Rutetavle" timetable motif) */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          opacity: brandOpacity * 0.045,
          backgroundImage:
            'linear-gradient(to right, rgba(246, 246, 244, 0.45) 1px, transparent 1px), linear-gradient(to bottom, rgba(246, 246, 244, 0.45) 1px, transparent 1px)',
          backgroundSize: '96px 96px',
          maskImage: 'radial-gradient(80% 75% at 50% 50%, black 25%, transparent 100%)',
          WebkitMaskImage: 'radial-gradient(80% 75% at 50% 50%, black 25%, transparent 100%)',
        }}
      />
    </AbsoluteFill>
  );
};
