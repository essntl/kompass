import React from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { KompassMark } from '../components/AppIcons';
import { PhoneFrame } from '../components/PhoneFrame';
import {
  PrototypeScreenImage,
  type FeatureComponentProps,
} from '../features/FeatureLayout';
import { FravaerFeatureScreen, FravaerFeatureText } from '../features/FravaerFeature';
import { PortefoljeFeatureScreen, PortefoljeFeatureText } from '../features/PortefoljeFeature';
import { ReiseFeatureScreen, ReiseFeatureText } from '../features/ReiseFeature';
import { TimeplanFeatureScreen, TimeplanFeatureText } from '../features/TimeplanFeature';
import { VurderingerFeatureScreen, VurderingerFeatureText } from '../features/VurderingerFeature';
import { COLORS, EASE_IN_OUT, EASE_OUT, FONT_FAMILY, STD_TRANSITION_SEC } from '../styles/tokens';
import { progressBetween, TIMELINE } from '../timeline';

const lerp = (a: number, b: number, p: number) => a + (b - a) * p;

interface FeatureEntry {
  id: string;
  label: string;
  Text: React.FC<FeatureComponentProps>;
  Screen: React.FC<FeatureComponentProps>;
}

/**
 * Each feature is a separate component with its own text and real prototype screen,
 * so any single feature can be edited without touching the others.
 */
const FEATURES: readonly FeatureEntry[] = [
  { id: 'timeplan', label: 'Timeplan', Text: TimeplanFeatureText, Screen: TimeplanFeatureScreen },
  { id: 'reise', label: 'Reise', Text: ReiseFeatureText, Screen: ReiseFeatureScreen },
  { id: 'fravaer', label: 'Fravær', Text: FravaerFeatureText, Screen: FravaerFeatureScreen },
  { id: 'vurderinger', label: 'Vurderinger', Text: VurderingerFeatureText, Screen: VurderingerFeatureScreen },
  { id: 'portefolje', label: 'Portefølje', Text: PortefoljeFeatureText, Screen: PortefoljeFeatureScreen },
] as const;

/**
 * Phone #2 showcase stage (enters cleanly at the end of Scene 6 at 18.0s with the Home screen,
 * steps through all 5 features from 19.5s to 50.0s, then glides out cleanly at 50.0–51.0s).
 */
export const Scene7Showcase: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;

  if (t < 17.95 || t > 51.1) return null;

  // Phone #2 entrance (Scene 6 handoff: 18.05s–19.25s) & exit (Scene 8 start: 50.0s–50.95s)
  const phoneIn = EASE_OUT(progressBetween(t, 18.05, 19.25));
  const phoneOut = EASE_IN_OUT(progressBetween(t, TIMELINE.scene8Start, TIMELINE.scene8Start + 0.95));

  const phoneX = 1385 + lerp(90, 0, phoneIn) + lerp(0, 220, phoneOut);
  const floatBreath = Math.sin((t - 19.0) * 1.15) * 6 * phoneIn * (1 - phoneOut);
  const phoneY = 540 + lerp(40, 0, phoneIn) + floatBreath;
  const phoneScale = lerp(0.84, 1.0, phoneIn) * lerp(1.0, 0.92, phoneOut);
  const phoneOpacity = Math.min(1, progressBetween(t, 18.05, 18.65)) * (1 - phoneOut);

  // Subtle Kompass corner brand header & 5-step progress rail on the left
  const chromeIn = EASE_OUT(progressBetween(t, 18.7, 19.45));
  const chromeOut = EASE_IN_OUT(progressBetween(t, TIMELINE.scene8Start - 0.1, TIMELINE.scene8Start + 0.65));
  const chromeOpacity = chromeIn * (1 - chromeOut);

  // Determine active screen index: -1 = Home screen (Scene 6), 0..4 = the 5 features (Scene 7)
  const showcaseElapsed = t - TIMELINE.scene7Start;
  const activeFeatureIndex =
    showcaseElapsed < 0
      ? -1
      : Math.min(FEATURES.length - 1, Math.floor(showcaseElapsed / TIMELINE.featureDuration));

  // Transition progress for the active screen swap (consistent 0.6s ease-in-out)
  const localFeatureT =
    activeFeatureIndex < 0
      ? t - 18.05
      : showcaseElapsed - activeFeatureIndex * TIMELINE.featureDuration;

  const swapP =
    activeFeatureIndex < 0
      ? 1
      : EASE_IN_OUT(progressBetween(localFeatureT, 0, STD_TRANSITION_SEC));

  const renderScreenByIndex = (idx: number, localT: number) => {
    if (idx < 0) {
      return <PrototypeScreenImage src="screens/home.png" alt="Kompass Hjem" />;
    }
    const feature = FEATURES[idx]!;
    const ScreenComp = feature.Screen;
    return <ScreenComp localT={localT} durationSec={TIMELINE.featureDuration} />;
  };

  // During the brief home-screen moment (18.2s–19.4s), show a clean welcome anchor on the left
  const homeIntroIn = EASE_OUT(progressBetween(t, 18.3, 18.85));
  const homeIntroOut = EASE_IN_OUT(progressBetween(t, 19.15, 19.55));
  const homeIntroOpacity = t < 19.6 ? homeIntroIn * (1 - homeIntroOut) : 0;

  return (
    <AbsoluteFill style={{ fontFamily: FONT_FAMILY, overflow: 'hidden' }}>
      {/* Soft ambient emerald halo behind Phone #2 */}
      <div
        style={{
          position: 'absolute',
          left: phoneX,
          top: phoneY,
          width: 760,
          height: 980,
          transform: 'translate(-50%, -50%)',
          background:
            'radial-gradient(ellipse at center, rgba(8, 122, 101, 0.34) 0%, rgba(8, 122, 101, 0.08) 48%, rgba(8, 122, 101, 0) 72%)',
          opacity: phoneOpacity,
          pointerEvents: 'none',
        }}
      />

      {/* ================================================================= */}
      {/* LEFT STAGE: Brand anchor, active feature copy, 5-step progress    */}
      {/* ================================================================= */}
      <div
        style={{
          position: 'absolute',
          left: 136,
          top: 96,
          bottom: 96,
          width: 850,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
        }}
      >
        {/* Top subtle Kompass brand anchor so mid-loop viewers always know the app name */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 14,
            opacity: chromeOpacity,
            transform: `translateY(${lerp(-10, 0, chromeIn)}px)`,
          }}
        >
          <KompassMark size={40} shadow={false} />
          <span
            style={{
              fontSize: 28,
              fontWeight: 700,
              letterSpacing: '-0.025em',
              color: COLORS.inkOnDark,
            }}
          >
            Kompass
          </span>
        </div>

        {/* Center copy stage */}
        <div style={{ position: 'relative', minHeight: 320, display: 'flex', alignItems: 'center' }}>
          {/* Brief Scene 6 home screen label right before Feature 1 arrives */}
          {homeIntroOpacity > 0.002 ? (
            <div
              style={{
                position: 'absolute',
                left: 0,
                right: 0,
                opacity: homeIntroOpacity,
                transform: `translateY(${lerp(18, 0, homeIntroIn) - lerp(0, 12, homeIntroOut)}px)`,
              }}
            >
              <div
                style={{
                  fontSize: 22,
                  fontWeight: 600,
                  color: COLORS.primaryLight,
                  marginBottom: 14,
                  letterSpacing: '0.02em',
                }}
              >
                Én app for hele skolehverdagen
              </div>
              <div
                style={{
                  fontSize: 64,
                  fontWeight: 700,
                  lineHeight: 1.08,
                  letterSpacing: '-0.032em',
                  color: COLORS.inkOnDark,
                }}
              >
                Alt starter her.
              </div>
            </div>
          ) : null}

          {/* Active Scene 7 Feature text component */}
          {activeFeatureIndex >= 0 ? (
            <div style={{ width: '100%' }}>
              {(() => {
                const ActiveText = FEATURES[activeFeatureIndex]!.Text;
                return (
                  <ActiveText
                    localT={localFeatureT}
                    durationSec={TIMELINE.featureDuration}
                  />
                );
              })()}
            </div>
          ) : null}
        </div>

        {/* Bottom 5-step progress rail */}
        <div
          style={{
            display: 'flex',
            alignItems: 'flex-end',
            gap: 18,
            opacity: chromeOpacity * EASE_OUT(progressBetween(t, TIMELINE.scene7Start, TIMELINE.scene7Start + 0.45)),
          }}
        >
          {FEATURES.map((feature, index) => {
            const isPast = index < activeFeatureIndex;
            const isActive = index === activeFeatureIndex;
            const fill = isPast
              ? 1
              : isActive
                ? Math.min(1, Math.max(0, localFeatureT / TIMELINE.featureDuration))
                : 0;

            return (
              <div
                key={feature.id}
                style={{
                  flex: 1,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 10,
                }}
              >
                <span
                  style={{
                    fontSize: 17,
                    fontWeight: isActive ? 700 : 500,
                    color: isActive
                      ? COLORS.inkOnDark
                      : isPast
                        ? COLORS.primaryLight
                        : COLORS.inkSubtleOnDark,
                    letterSpacing: '-0.01em',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {feature.label}
                </span>
                <div
                  style={{
                    height: 4,
                    borderRadius: 999,
                    backgroundColor: 'rgba(246, 246, 244, 0.14)',
                    overflow: 'hidden',
                  }}
                >
                  <div
                    style={{
                      width: `${fill * 100}%`,
                      height: '100%',
                      borderRadius: 999,
                      backgroundColor: isActive ? COLORS.accent : COLORS.primaryLight,
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* ================================================================= */}
      {/* RIGHT STAGE: Phone #2 with consistent smooth screen transitions   */}
      {/* ================================================================= */}
      <div
        style={{
          position: 'absolute',
          left: phoneX,
          top: phoneY,
          transform: `translate(-50%, -50%) scale(${phoneScale})`,
          opacity: phoneOpacity,
          transformOrigin: 'center center',
        }}
      >
        <PhoneFrame width={416} statusBarTone="light" screenBg={COLORS.paperBg} showStatusBar>
          <div style={{ position: 'relative', width: '100%', height: '100%', overflow: 'hidden' }}>
            {/* Previous screen gliding subtly out during the 0.6s transition */}
            {activeFeatureIndex >= 0 && swapP < 1 ? (
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  transform: `translateX(${-swapP * 22}%) scale(${lerp(1, 0.96, swapP)})`,
                  opacity: 1 - swapP * 0.55,
                }}
              >
                {renderScreenByIndex(activeFeatureIndex - 1, TIMELINE.featureDuration)}
              </div>
            ) : null}

            {/* Current screen gliding smoothly in */}
            <div
              style={{
                position: 'absolute',
                inset: 0,
                transform:
                  activeFeatureIndex >= 0 && swapP < 1
                    ? `translateX(${(1 - swapP) * 100}%)`
                    : 'translateX(0%)',
                boxShadow:
                  activeFeatureIndex >= 0 && swapP < 1
                    ? '-14px 0 36px rgba(0, 0, 0, 0.18)'
                    : undefined,
              }}
            >
              {renderScreenByIndex(activeFeatureIndex, localFeatureT)}
            </div>
          </div>
        </PhoneFrame>
      </div>
    </AbsoluteFill>
  );
};
