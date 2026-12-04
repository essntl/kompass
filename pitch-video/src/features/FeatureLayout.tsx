import React from 'react';
import { Img, staticFile } from 'remotion';
import { COLORS, EASE_IN_OUT, EASE_OUT, FONT_FAMILY } from '../styles/tokens';
import { progressBetween } from '../timeline';

const lerp = (a: number, b: number, p: number) => a + (b - a) * p;

export interface ConnectionTrail {
  steps: readonly string[];
  activeIndex: number;
}

export interface FeatureCopyProps {
  /** Local time in seconds since this feature started (0 .. durationSec). */
  localT: number;
  durationSec: number;
  /** Connection flow breadcrumb showing how Kompass connects features together. */
  connection: ConnectionTrail;
  /** Feature headline (Norwegian) — enters first. */
  heading: string;
  /** One short supporting line (Norwegian) — enters second, after the heading. */
  subtitle: string;
}

/**
 * Shared left-side editorial text block for Scene 7 feature components.
 * Text appears one line at a time, high-contrast and readable from the back of a pitch room.
 */
export const FeatureCopy: React.FC<FeatureCopyProps> = ({
  localT,
  durationSec,
  connection,
  heading,
  subtitle,
}) => {
  const pillIn = EASE_OUT(progressBetween(localT, 0.05, 0.48));
  const headingIn = EASE_OUT(progressBetween(localT, 0.14, 0.68));
  const subIn = EASE_OUT(progressBetween(localT, 0.56, 1.08));
  const out = EASE_IN_OUT(progressBetween(localT, durationSec - 0.55, durationSec - 0.05));

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 28,
        maxWidth: 830,
        fontFamily: FONT_FAMILY,
      }}
    >
      {/* Connection breadcrumb pill: highlights one of the 3 core Kompass connections */}
      <div
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 12,
          alignSelf: 'flex-start',
          padding: '10px 20px',
          borderRadius: 999,
          backgroundColor: 'rgba(8, 122, 101, 0.22)',
          border: '1px solid rgba(76, 192, 168, 0.34)',
          opacity: pillIn * (1 - out),
          transform: `translateY(${lerp(14, 0, pillIn) - lerp(0, 10, out)}px)`,
        }}
      >
        {connection.steps.map((step, index) => {
          const active = index === connection.activeIndex;
          return (
            <React.Fragment key={step}>
              {index > 0 ? (
                <span style={{ color: 'rgba(194, 209, 204, 0.45)', fontSize: 18, fontWeight: 600 }}>
                  →
                </span>
              ) : null}
              <span
                style={{
                  fontSize: 20,
                  fontWeight: active ? 700 : 500,
                  color: active ? COLORS.accent : 'rgba(246, 246, 244, 0.68)',
                  letterSpacing: '0.01em',
                }}
              >
                {step}
              </span>
            </React.Fragment>
          );
        })}
      </div>

      {/* Heading (Line 1) */}
      <h2
        style={{
          margin: 0,
          fontSize: 66,
          fontWeight: 700,
          lineHeight: 1.08,
          letterSpacing: '-0.032em',
          color: COLORS.inkOnDark,
          opacity: headingIn * (1 - out),
          transform: `translateY(${lerp(24, 0, headingIn) - lerp(0, 16, out)}px)`,
        }}
      >
        {heading}
      </h2>

      {/* Short line (Line 2) — enters slightly after the heading */}
      <p
        style={{
          margin: 0,
          fontSize: 34,
          fontWeight: 500,
          lineHeight: 1.38,
          letterSpacing: '-0.012em',
          color: COLORS.inkMutedOnDark,
          maxWidth: 740,
          opacity: subIn * (1 - out),
          transform: `translateY(${lerp(20, 0, subIn) - lerp(0, 12, out)}px)`,
        }}
      >
        {subtitle}
      </p>
    </div>
  );
};

/** Renders a real captured prototype screenshot cleanly filling the mobile viewport. */
export const PrototypeScreenImage: React.FC<{
  src: string;
  alt: string;
}> = ({ src, alt }) => (
  <Img
    src={staticFile(src)}
    alt={alt}
    style={{
      width: '100%',
      height: '100%',
      objectFit: 'cover',
      objectPosition: 'top center',
      display: 'block',
    }}
  />
);

export interface FeatureComponentProps {
  localT: number;
  durationSec: number;
}
