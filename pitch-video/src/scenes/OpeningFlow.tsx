import React from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { EVERYDAY_APPS, EverydayAppIcon, KompassMark } from '../components/AppIcons';
import { PhoneFrame } from '../components/PhoneFrame';
import { COLORS, EASE_IN_OUT, EASE_OUT, FONT_FAMILY } from '../styles/tokens';
import { progressBetween, TIMELINE } from '../timeline';

const CX = 960;
const CY = 540;

const lerp = (a: number, b: number, p: number) => a + (b - a) * p;

// Corner positions around the Scene 4 problem text (leaves a clean central band for text)
const CORNER_POSITIONS: ReadonlyArray<{ x: number; y: number }> = [
  { x: -640, y: -270 }, // Visma (top-left)
  { x: 640, y: -270 },  // Teams (top-right)
  { x: -640, y: 270 },  // Ruter (bottom-left)
  { x: 640, y: 270 },   // Browser (bottom-right)
];

// Initial 2x2 stacked cluster positions inside Phone #1 during Scene 2
const STACK_POSITIONS: ReadonlyArray<{ x: number; y: number }> = [
  { x: -66, y: -44 },
  { x: 66, y: -44 },
  { x: -66, y: 84 },
  { x: 66, y: 84 },
];

// Intermediate floating constellation during Scene 3 pull-back
const FLOAT_POSITIONS: ReadonlyArray<{ x: number; y: number }> = [
  { x: -240, y: -150 },
  { x: 240, y: -150 },
  { x: -240, y: 150 },
  { x: 240, y: 150 },
];

// Evenly spaced 90-degree quadrant angles for a perfectly balanced circular pinwheel whirl
const QUADRANT_ANGLES: readonly number[] = [
  (-3 * Math.PI) / 4, // Visma: top-left
  -Math.PI / 4,       // Teams: top-right
  (3 * Math.PI) / 4,  // Ruter: bottom-left
  Math.PI / 4,        // Browser: bottom-right
];

/** Exact position of icon `idx` during the Scene 5 spiral whirl (u in [0, 1]). */
function spiralPoint(idx: number, u: number): { x: number; y: number } {
  const corner = CORNER_POSITIONS[idx]!;
  const startAngle = Math.atan2(corner.y, corner.x);
  const circleBlend = EASE_IN_OUT(Math.min(1, u * 1.9));
  const baseAngle = lerp(startAngle, QUADRANT_ANGLES[idx]!, circleBlend);
  // Smoothly accelerate angular speed: zero velocity at u=0, rapid inward vortex at u=1
  const turns = 2.15;
  const angle = baseAngle + turns * Math.PI * 2 * Math.pow(u, 2.3);
  // Blend from wide ellipse into a clean circular spiral that shrinks to exact (0, 0)
  const shrink = Math.max(0, 1 - Math.pow(u, 1.65));
  const rx = lerp(Math.abs(corner.x), 410, circleBlend) * shrink;
  const ry = lerp(Math.abs(corner.y), 410, circleBlend) * shrink;
  return {
    x: CX + Math.cos(angle) * rx,
    y: CY + Math.sin(angle) * ry,
  };
}

/**
 * Continuous, seamless visual choreography for Scenes 1–6 (0:00–0:19.5):
 * - Scene 1 (0–3s): Dark morning room, flat-illustrated hand reaches for phone on bedside table
 * - Scene 2 (3–6s): Camera pushes in; 4 official app icons slide up & stack on phone screen
 * - Scene 3 (6–9s): Camera pulls back; phone leaves; 4 icons float on Kompass brand backdrop
 * - Scene 4 (9–13s): Norwegian problem text fades in one line at a time (max 2 lines)
 * - Scene 5 (13–17s): 4 icons whirl in an accelerating spiral and fuse into the Kompass icon
 * - Scene 6 (17–19.5s): Tap animation on Kompass icon -> morph into Phone #2 on the right
 */
export const OpeningFlow: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;

  // After 19.6s this whole layer is finished; unmount cleanly.
  if (t > 19.6) return null;

  // =========================================================================
  // SCENE 1 (0.0–3.0s): Wake-up dark room + morning light + reaching hand
  // =========================================================================
  const morningFadeIn = EASE_IN_OUT(progressBetween(t, 0.05, 0.95));
  const roomExit = EASE_IN_OUT(progressBetween(t, 3.0, 4.1));
  const roomOpacity = morningFadeIn * (1 - roomExit);
  const roomScale = lerp(1, 1.32, roomExit);
  const roomShiftX = lerp(0, 120, roomExit);
  const roomShiftY = lerp(0, -90, roomExit);

  // Hand slides smoothly in from the right edge toward the phone on the bedside table
  const handReach = EASE_OUT(progressBetween(t, 0.55, 2.45));
  const handX = lerp(520, 0, handReach);
  const handY = lerp(70, 0, handReach);
  const handRot = lerp(6, -1.5, handReach);

  // Bedside phone wakes gently with morning glow
  const phoneWakeGlow = EASE_OUT(progressBetween(t, 0.85, 1.6));

  // =========================================================================
  // SCENE 2 & 3 (3.0–9.0s): Phone #1 pushes to focus, then pulls away
  // =========================================================================
  const pushIn = EASE_IN_OUT(progressBetween(t, 3.0, 4.15));
  const pullOut = EASE_IN_OUT(progressBetween(t, 6.0, 7.8));

  const phone1Opacity =
    t < 3.0
      ? 0
      : t < 6.0
        ? Math.min(1, progressBetween(t, 3.0, 3.38))
        : 1 - pullOut;

  const phone1X = lerp(740, CX, pushIn);
  const phone1Y = t < 6.0 ? lerp(672, CY, pushIn) : lerp(CY, 1220, pullOut);
  const phone1Scale = t < 6.0 ? lerp(0.28, 0.96, pushIn) : lerp(0.96, 0.64, pullOut);
  const phone1Rot = t < 6.0 ? lerp(-16, 0, pushIn) : lerp(0, -4, pullOut);

  // =========================================================================
  // FOUR OFFICIAL APP ICONS (3.7s – 15.4s): Stack -> Float -> Frame Text -> Whirl
  // =========================================================================
  const spreadToFloat = EASE_IN_OUT(progressBetween(t, 6.15, 8.5));
  const spreadToCorners = EASE_IN_OUT(progressBetween(t, 8.75, 9.75));
  const whirlU = progressBetween(t, TIMELINE.scene5Start, TIMELINE.mergeImpact);

  const showFourIcons = t >= 3.65 && t <= TIMELINE.mergeImpact + 0.05;

  // =========================================================================
  // SCENE 4 (9.0–13.0s): Problem text (Norwegian, max 2 lines)
  // =========================================================================
  const line1In = EASE_OUT(progressBetween(t, 9.1, 9.75));
  const line2In = EASE_OUT(progressBetween(t, 10.5, 11.15));
  const textOut = EASE_IN_OUT(progressBetween(t, 12.45, 13.05));
  const line1Opacity = line1In * (1 - textOut);
  const line2Opacity = line2In * (1 - textOut);

  // =========================================================================
  // SCENE 5 & 6 (15.4–19.5s): Merge bloom (<= 0.3s), Kompass icon, tap & handoff
  // =========================================================================
  // Merge flash/glow strictly within 15.40s – 15.68s (0.28s <= 0.30s)
  const flashIn = progressBetween(t, TIMELINE.mergeImpact, TIMELINE.mergeImpact + 0.08);
  const flashOut = progressBetween(t, TIMELINE.mergeImpact + 0.08, TIMELINE.mergeFlashEnd);
  const flashIntensity = t >= TIMELINE.mergeImpact && t <= TIMELINE.mergeFlashEnd ? flashIn * (1 - flashOut) : 0;

  const ringProgress = EASE_OUT(progressBetween(t, TIMELINE.mergeImpact, TIMELINE.mergeImpact + 0.45));
  const ringOpacity = t >= TIMELINE.mergeImpact && t <= TIMELINE.mergeImpact + 0.48 ? (1 - ringProgress) * 0.72 : 0;

  // Kompass icon emergence + needle magnetic settle
  const kompassReveal = EASE_OUT(progressBetween(t, TIMELINE.mergeImpact + 0.02, TIMELINE.mergeImpact + 0.52));
  const needleSettle = EASE_OUT(progressBetween(t, TIMELINE.mergeImpact + 0.05, TIMELINE.mergeImpact + 0.95));
  const needleAngleOffset = lerp(62, 0, needleSettle) + Math.sin(needleSettle * Math.PI * 2) * (1 - needleSettle) * 6;

  // Scene 6 tap animation (17.22s–17.82s): crisp press down then release
  const tapDown = EASE_IN_OUT(progressBetween(t, 17.22, TIMELINE.tapMoment));
  const tapUp = EASE_OUT(progressBetween(t, TIMELINE.tapMoment, 17.82));
  const tapScale =
    t < 17.22
      ? 1
      : t < TIMELINE.tapMoment
        ? lerp(1, 0.86, tapDown)
        : t < 17.82
          ? lerp(0.86, 1.0, tapUp)
          : 1;

  const tapRippleP = EASE_OUT(progressBetween(t, TIMELINE.tapMoment - 0.04, 18.0));
  const tapRippleOpacity =
    t >= TIMELINE.tapMoment - 0.04 && t <= 18.0 ? (1 - tapRippleP) * 0.65 : 0;

  // Transition into Phone #2 (17.85s–19.05s)
  const handoffP = EASE_IN_OUT(progressBetween(t, 17.85, 19.05));
  const kompassX = lerp(CX, 1365, handoffP);
  const kompassY = CY;
  const kompassScale =
    (t < TIMELINE.mergeImpact + 0.52 ? lerp(0.35, 1.0, kompassReveal) : 1) *
    tapScale *
    lerp(1.0, 1.55, handoffP);
  const kompassOpacity =
    t < TIMELINE.mergeImpact
      ? 0
      : Math.min(1, progressBetween(t, TIMELINE.mergeImpact, TIMELINE.mergeImpact + 0.14)) *
        (1 - EASE_IN_OUT(progressBetween(t, 18.05, 18.85)));

  return (
    <AbsoluteFill style={{ fontFamily: FONT_FAMILY, overflow: 'hidden' }}>
      {/* =============================================================== */}
      {/* SCENE 1: Dark room, soft morning light, bedside table & hand     */}
      {/* =============================================================== */}
      {roomOpacity > 0.002 ? (
        <AbsoluteFill
          style={{
            opacity: roomOpacity,
            transform: `translate(${roomShiftX}px, ${roomShiftY}px) scale(${roomScale})`,
            transformOrigin: '42% 62%',
          }}
        >
          <svg viewBox="0 0 1920 1080" width={1920} height={1080} style={{ display: 'block' }}>
            <defs>
              <linearGradient id="morningBeam" x1="0%" y1="0%" x2="85%" y2="90%">
                <stop offset="0%" stopColor={COLORS.morningGlow} stopOpacity="0.22" />
                <stop offset="48%" stopColor={COLORS.primary} stopOpacity="0.10" />
                <stop offset="100%" stopColor={COLORS.darkLoop} stopOpacity="0" />
              </linearGradient>
              <radialGradient id="phoneGlow" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#8fe0cf" stopOpacity={0.38 * phoneWakeGlow} />
                <stop offset="60%" stopColor={COLORS.primary} stopOpacity={0.14 * phoneWakeGlow} />
                <stop offset="100%" stopColor={COLORS.primary} stopOpacity="0" />
              </radialGradient>
              <linearGradient id="wallGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#0c1211" />
                <stop offset="100%" stopColor="#141d1b" />
              </linearGradient>
            </defs>

            {/* Dark quiet bedroom wall */}
            <rect width="1920" height="1080" fill="url(#wallGrad)" />

            {/* Soft morning window light shaft from upper-left */}
            <polygon points="0,0 780,0 1320,1080 180,1080" fill="url(#morningBeam)" />
            {/* Subtle window blind light bands */}
            <polygon points="0,85 520,0 620,0 0,175" fill={COLORS.morningGlow} opacity="0.06" />
            <polygon points="0,240 710,0 780,0 0,320" fill={COLORS.morningGlow} opacity="0.045" />

            {/* Subtle baseboard line */}
            <rect x="0" y="750" width="1920" height="330" fill="#0d1312" />
            <line x1="0" y1="750" x2="1920" y2="750" stroke="rgba(246,246,244,0.06)" strokeWidth="2" />

            {/* Minimalist bedside table (flat illustration style) */}
            <rect x="260" y="695" width="760" height="34" rx="10" fill={COLORS.bedsideWoodTop} />
            <rect x="288" y="729" width="704" height="230" rx="8" fill={COLORS.bedsideWood} />
            {/* Drawer seams + clean minimalist handles */}
            <rect x="320" y="756" width="640" height="82" rx="6" fill="#1d2422" />
            <rect x="596" y="791" width="88" height="10" rx="5" fill="#3a4742" />
            <rect x="320" y="856" width="640" height="82" rx="6" fill="#1d2422" />
            <rect x="596" y="891" width="88" height="10" rx="5" fill="#3a4742" />
            {/* Table legs */}
            <rect x="314" y="959" width="26" height="121" fill="#19201e" />
            <rect x="940" y="959" width="26" height="121" fill="#19201e" />

            {/* Minimalist bedside lamp silhouette on left of table */}
            <rect x="394" y="675" width="94" height="20" rx="10" fill="#2e3b37" />
            <rect x="434" y="555" width="14" height="122" rx="7" fill="#3a4944" />
            <path d="M370 562 L404 452 L478 452 L512 562 Z" fill="#283531" />
            <ellipse cx="441" cy="562" rx="66" ry="10" fill={COLORS.morningGlow} opacity="0.22" />

            {/* Ambient wake glow around phone on bedside table */}
            <ellipse cx="755" cy="672" rx="220" ry="110" fill="url(#phoneGlow)" />

            {/* Flat-illustrated phone resting on bedside table */}
            <g transform="translate(650 644)">
              {/* Soft contact shadow */}
              <ellipse cx="105" cy="52" rx="118" ry="14" fill="rgba(0,0,0,0.45)" />
              {/* Phone body resting at a slight perspective tilt */}
              <path
                d="M16 32 L176 4 C190 2 204 10 208 22 L214 38 C217 47 210 54 198 54 L22 54 C10 54 6 35 16 32 Z"
                fill="#1b2220"
                stroke="#394441"
                strokeWidth="2.5"
              />
              {/* Glowing phone screen strip */}
              <path
                d="M28 33 L172 10 L196 36 L34 45 Z"
                fill={phoneWakeGlow > 0.05 ? '#1b473e' : '#111615'}
                opacity={0.4 + 0.6 * phoneWakeGlow}
              />
              {/* Tiny morning clock hint on the waking screen */}
              <text
                x="108"
                y="34"
                fill="#e3f1ec"
                fontSize="16"
                fontWeight="700"
                textAnchor="middle"
                opacity={phoneWakeGlow * 0.9}
                transform="rotate(-7 108 34)"
              >
                07:32
              </text>
            </g>

            {/* Flat-illustrated arm & hand reaching smoothly from right to pick up the phone */}
            <g transform={`translate(${handX} ${handY}) rotate(${handRot} 1450 610)`}>
              {/* Subtle shadow cast directly onto the tabletop right beside the phone */}
              <ellipse cx="942" cy="692" rx="76" ry="10" fill="rgba(0,0,0,0.34)" opacity={handReach * 0.75} />
              {/* Pyjama / morning sweatshirt sleeve */}
              <path
                d="M1960 515 L1255 568 C1225 570 1218 656 1252 664 L1960 725 Z"
                fill={COLORS.sleeve}
              />
              {/* Subtle cuff highlight */}
              <path
                d="M1268 567 L1300 565 L1296 667 L1264 665 Z"
                fill="#244f45"
              />
              {/* Wrist & back of hand */}
              <path
                d="M1262 578 L1065 574 C1022 574 990 594 984 622 C978 650 1005 668 1046 668 L1258 656 Z"
                fill={COLORS.handSkin}
              />
              {/* Lower palm shading */}
              <path
                d="M1010 648 C1032 662 1068 666 1110 664 L1258 656 L1260 636 L1045 642 Z"
                fill={COLORS.handShadow}
                opacity="0.42"
              />
              {/* Thumb reaching gently beneath */}
              <path
                d="M1070 640 L976 664 C956 669 946 656 954 641 C960 628 976 622 1004 616 L1070 606 Z"
                fill={COLORS.handShadow}
              />
              {/* Reaching index + middle fingers gracefully curved toward phone */}
              <path
                d="M1042 577 L906 588 C884 590 878 608 892 618 C901 624 918 623 940 621 L1045 612 Z"
                fill={COLORS.handSkin}
              />
              <path
                d="M1038 602 L894 618 C876 620 872 636 886 644 C896 650 914 648 938 645 L1042 634 Z"
                fill={COLORS.handSkin}
              />
              <path
                d="M1042 626 L928 642 C912 645 910 658 924 664 C934 668 952 666 974 662 L1052 650 Z"
                fill={COLORS.handShadow}
                opacity="0.88"
              />
            </g>
          </svg>
        </AbsoluteFill>
      ) : null}

      {/* =============================================================== */}
      {/* SCENE 2 & 3: Phone #1 pushes into focus, then pulls back & exits */}
      {/* =============================================================== */}
      {phone1Opacity > 0.002 ? (
        <div
          style={{
            position: 'absolute',
            left: phone1X,
            top: phone1Y,
            transform: `translate(-50%, -50%) scale(${phone1Scale}) rotate(${phone1Rot}deg)`,
            opacity: phone1Opacity,
            transformOrigin: 'center center',
          }}
        >
          <PhoneFrame
            width={410}
            statusBarTone="dark"
            screenBg="#101816"
            showStatusBar
          >
            {/* Calm dark home-screen wallpaper */}
            <div
              style={{
                width: '100%',
                height: '100%',
                background:
                  'radial-gradient(120% 90% at 50% 18%, #1d3530 0%, #101917 58%, #0a100f 100%)',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                paddingTop: 72,
                boxSizing: 'border-box',
              }}
            >
              <div
                style={{
                  fontSize: 64,
                  fontWeight: 700,
                  color: '#f6f6f4',
                  letterSpacing: '-0.04em',
                  lineHeight: 1,
                  fontVariantNumeric: 'tabular-nums',
                }}
              >
                07:32
              </div>
              <div
                style={{
                  marginTop: 8,
                  fontSize: 16,
                  fontWeight: 500,
                  color: 'rgba(246, 246, 244, 0.72)',
                }}
              >
                Mandag 7. desember
              </div>

              {/* Subtle frosted dock at bottom of home screen */}
              <div
                style={{
                  position: 'absolute',
                  bottom: 26,
                  left: 20,
                  right: 20,
                  height: 76,
                  borderRadius: 24,
                  backgroundColor: 'rgba(255, 255, 255, 0.08)',
                  border: '1px solid rgba(255, 255, 255, 0.08)',
                }}
              />
            </div>
          </PhoneFrame>
        </div>
      ) : null}

      {/* =============================================================== */}
      {/* SCENE 5: Luminous spiral motion trails behind the 4 icons        */}
      {/* =============================================================== */}
      {whirlU > 0.01 && whirlU < 1.0 ? (
        <svg
          viewBox="0 0 1920 1080"
          width={1920}
          height={1080}
          style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
        >
          {EVERYDAY_APPS.map((app, idx) => {
            const steps = 16;
            const trailLen = lerp(0.04, 0.17, Math.min(1, whirlU * 1.4));
            const uStart = Math.max(0, whirlU - trailLen);
            const pts: string[] = [];
            for (let s = 0; s <= steps; s += 1) {
              const uSample = lerp(uStart, whirlU, s / steps);
              const p = spiralPoint(idx, uSample);
              pts.push(`${s === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`);
            }
            const trailFade =
              Math.min(1, whirlU * 4) * (1 - progressBetween(whirlU, 0.9, 1.0));
            return (
              <path
                key={app.id}
                d={pts.join(' ')}
                fill="none"
                stroke={app.trailColor}
                strokeWidth={lerp(10, 4, whirlU)}
                strokeLinecap="round"
                opacity={trailFade * 0.45}
              />
            );
          })}
        </svg>
      ) : null}

      {/* =============================================================== */}
      {/* FOUR OFFICIAL APP ICONS (Visma, Teams, Ruter, Browser)           */}
      {/* =============================================================== */}
      {showFourIcons
        ? EVERYDAY_APPS.map((app, idx) => {
            // Staggered slide-up entry inside Phone #1 during Scene 2
            const entryStart = 3.72 + idx * 0.28;
            const entryP = EASE_OUT(progressBetween(t, entryStart, entryStart + 0.52));
            if (entryP <= 0.001) return null;

            const stack = STACK_POSITIONS[idx]!;
            const floatPos = FLOAT_POSITIONS[idx]!;
            const corner = CORNER_POSITIONS[idx]!;

            let x = CX + stack.x;
            let y = CY + stack.y + lerp(260, 0, entryP);
            let iconSize = 86;
            let scale = lerp(0.84, 1, entryP);
            let opacity = Math.min(1, entryP * 1.4);
            let showLabel = true;

            if (t >= 6.0 && t < TIMELINE.scene5Start) {
              // Scene 3: smoothly float out from phone stack -> balanced floating constellation
              const floatX = lerp(stack.x, floatPos.x, spreadToFloat);
              const floatY = lerp(stack.y, floatPos.y, spreadToFloat);
              // Scene 4: spread outward into corners framing the problem copy
              const cornerX = lerp(floatX, corner.x, spreadToCorners);
              const cornerY = lerp(floatY, corner.y, spreadToCorners);

              // Subtle harmonic breath while floating
              const breathAmp = spreadToFloat * (1 - progressBetween(t, 12.6, 13.0));
              const bobY = Math.sin((t - 6.0) * 1.65 + idx * 1.55) * 10 * breathAmp;
              const bobX = Math.cos((t - 6.0) * 1.2 + idx * 1.3) * 6 * breathAmp;

              x = CX + cornerX + bobX;
              y = CY + cornerY + bobY;
              iconSize = lerp(86, 132, spreadToFloat);
              showLabel = spreadToFloat < 0.35;
            } else if (t >= TIMELINE.scene5Start) {
              // Scene 5: circular accelerating spiral whirl into exact center
              const pt = spiralPoint(idx, whirlU);
              x = pt.x;
              y = pt.y;
              iconSize = 132;
              showLabel = false;
              const convergeShrink = EASE_IN_OUT(progressBetween(whirlU, 0.72, 1.0));
              scale = lerp(1.0, 0.36, convergeShrink);
              opacity = 1 - progressBetween(whirlU, 0.88, 1.0);
            }

            return (
              <div
                key={app.id}
                style={{
                  position: 'absolute',
                  left: x,
                  top: y,
                  transform: `translate(-50%, -50%) scale(${scale})`,
                  opacity,
                }}
              >
                <EverydayAppIcon
                  app={app}
                  size={Math.round(iconSize)}
                  showLabel={showLabel}
                />
              </div>
            );
          })
        : null}

      {/* =============================================================== */}
      {/* SCENE 4: Problem text (Norwegian, max 2 lines, Kompass font)     */}
      {/* =============================================================== */}
      {line1Opacity > 0.002 || line2Opacity > 0.002 ? (
        <AbsoluteFill
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 24,
            padding: '0 220px',
            textAlign: 'center',
            pointerEvents: 'none',
          }}
        >
          <div
            style={{
              fontSize: 70,
              fontWeight: 700,
              lineHeight: 1.12,
              letterSpacing: '-0.03em',
              color: COLORS.inkOnDark,
              opacity: line1Opacity,
              transform: `translateY(${lerp(24, 0, line1In) - lerp(0, 14, textOut)}px)`,
            }}
          >
            Lei av å hoppe mellom apper?
          </div>

          <div
            style={{
              fontSize: 70,
              fontWeight: 700,
              lineHeight: 1.12,
              letterSpacing: '-0.03em',
              color: COLORS.inkOnDark,
              opacity: line2Opacity,
              transform: `translateY(${lerp(24, 0, line2In) - lerp(0, 14, textOut)}px)`,
            }}
          >
            <span style={{ color: COLORS.primaryLight }}>Kompass</span> samler det i{' '}
            <span style={{ color: COLORS.accent }}>én app.</span>
          </div>
        </AbsoluteFill>
      ) : null}

      {/* =============================================================== */}
      {/* SCENE 5: Short merge glow (<= 0.3s) + clean expanding ring       */}
      {/* =============================================================== */}
      {flashIntensity > 0.002 ? (
        <div
          style={{
            position: 'absolute',
            left: CX,
            top: CY,
            width: 720,
            height: 720,
            transform: `translate(-50%, -50%) scale(${lerp(0.6, 1.35, 1 - flashIntensity * 0.3)})`,
            borderRadius: '50%',
            background:
              'radial-gradient(circle, rgba(255,255,255,0.85) 0%, rgba(245,179,29,0.48) 22%, rgba(8,122,101,0.28) 44%, rgba(8,122,101,0) 68%)',
            opacity: flashIntensity * 0.92,
            pointerEvents: 'none',
          }}
        />
      ) : null}

      {ringOpacity > 0.002 ? (
        <div
          style={{
            position: 'absolute',
            left: CX,
            top: CY,
            width: lerp(140, 440, ringProgress),
            height: lerp(140, 440, ringProgress),
            transform: 'translate(-50%, -50%)',
            borderRadius: '50%',
            border: `2.5px solid ${COLORS.primaryLight}`,
            opacity: ringOpacity,
            pointerEvents: 'none',
          }}
        />
      ) : null}

      {/* =============================================================== */}
      {/* SCENE 5 & 6: Merged Kompass icon + tap ripple + handoff          */}
      {/* =============================================================== */}
      {kompassOpacity > 0.002 ? (
        <>
          <div
            style={{
              position: 'absolute',
              left: kompassX,
              top: kompassY,
              transform: `translate(-50%, -50%) scale(${kompassScale})`,
              opacity: kompassOpacity,
            }}
          >
            <KompassMark size={208} needleAngleOffset={needleAngleOffset} />
          </div>

          {tapRippleOpacity > 0.002 ? (
            <div
              style={{
                position: 'absolute',
                left: CX,
                top: CY,
                width: lerp(68, 220, tapRippleP),
                height: lerp(68, 220, tapRippleP),
                transform: 'translate(-50%, -50%)',
                borderRadius: '50%',
                border: '3px solid rgba(246, 246, 244, 0.72)',
                backgroundColor: `rgba(246, 246, 244, ${(1 - tapRippleP) * 0.16})`,
                opacity: tapRippleOpacity,
                pointerEvents: 'none',
              }}
            />
          ) : null}
        </>
      ) : null}
    </AbsoluteFill>
  );
};
