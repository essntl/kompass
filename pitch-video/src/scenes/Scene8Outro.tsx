import React from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { KompassMark } from '../components/AppIcons';
import { COLORS, EASE_IN_OUT, EASE_OUT, FONT_FAMILY } from '../styles/tokens';
import { progressBetween, TIMELINE } from '../timeline';

const lerp = (a: number, b: number, p: number) => a + (b - a) * p;

/**
 * Scene 8 (0:50–0:58): Kompass logo & Norwegian slogan centered cleanly with a long, calm hold.
 * Scene 9 (0:58–1:00): Smooth fade to dark stillness (`#090d0c`) for a seamless loop into Scene 1.
 */
export const Scene8Outro: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;

  if (t < TIMELINE.scene8Start + 0.5) return null;

  // Scene 8 entrance (50.7s–52.7s)
  const logoIn = EASE_OUT(progressBetween(t, 50.75, 51.85));
  const sloganIn = EASE_OUT(progressBetween(t, 51.65, 52.65));
  const needleSettle = EASE_OUT(progressBetween(t, 50.85, 52.35));
  const needleOffset = lerp(42, 0, needleSettle);

  // Scene 9 loop-back fade to pure dark (`#090d0c`) between 58.0s and 59.15s,
  // holding dark from 59.15s to 60.0s so frame 1799 -> frame 0 is completely seamless.
  const fadeOut = EASE_IN_OUT(progressBetween(t, TIMELINE.scene9Start, TIMELINE.darkHoldStart));
  const masterOpacity = 1 - fadeOut;

  if (masterOpacity <= 0.001) return null;

  return (
    <AbsoluteFill
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        fontFamily: FONT_FAMILY,
        opacity: masterOpacity,
        pointerEvents: 'none',
      }}
    >
      {/* Subtle calm emerald radial glow behind the centered logo */}
      <div
        style={{
          position: 'absolute',
          width: 820,
          height: 520,
          borderRadius: '50%',
          background:
            'radial-gradient(ellipse at center, rgba(8, 122, 101, 0.34) 0%, rgba(8, 122, 101, 0) 70%)',
          opacity: logoIn,
        }}
      />

      {/* Kompass mark + bold wordmark */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 32,
          opacity: logoIn,
          transform: `translateY(${lerp(28, 0, logoIn)}px) scale(${lerp(0.92, 1, logoIn)})`,
        }}
      >
        <KompassMark size={164} needleAngleOffset={needleOffset} />

        <div
          style={{
            fontSize: 94,
            fontWeight: 700,
            letterSpacing: '-0.036em',
            lineHeight: 1,
            color: COLORS.inkOnDark,
          }}
        >
          Kompass
        </div>
      </div>

      {/* Slogan — holds rock-steady for > 5 seconds before Scene 9 fade */}
      <div
        style={{
          marginTop: 28,
          fontSize: 42,
          fontWeight: 500,
          letterSpacing: '-0.015em',
          lineHeight: 1.3,
          color: COLORS.inkMutedOnDark,
          textAlign: 'center',
          opacity: sloganIn,
          transform: `translateY(${lerp(20, 0, sloganIn)}px)`,
        }}
      >
        Hele skolehverdagen, samlet i{' '}
        <span style={{ color: COLORS.accent, fontWeight: 700 }}>én app.</span>
      </div>
    </AbsoluteFill>
  );
};
