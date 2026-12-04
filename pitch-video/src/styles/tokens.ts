import { Easing } from 'remotion';

/**
 * Single source of truth for Kompass pitch video colours, typography and motion.
 * Derived directly from Kompass `src/styles/tokens.css` ("Rutetavle" identity v3).
 */
export const COLORS = {
  // Stage / backdrop (Kompass dark ground + deep emerald tones)
  darkLoop: '#090d0c',
  bgDeep: '#0b1412',
  bgMid: '#0e221e',
  bgLightTint: '#112e28',

  // Brand (from src/styles/tokens.css)
  primary: '#087a65',
  primaryLight: '#4cc0a8',
  primarySoft: '#e3f1ec',
  accent: '#f5b31d',
  accentBright: '#f7c04a',
  danger: '#b5382a',
  dangerBright: '#ef7b6b',

  // Surfaces & typography on dark stage
  inkOnDark: '#f6f6f4',
  inkMutedOnDark: '#c2d1cc',
  inkSubtleOnDark: '#8aa39b',
  lineOnDark: 'rgba(246, 246, 244, 0.14)',
  surfaceGlass: 'rgba(20, 38, 34, 0.72)',

  // Light app surface reference
  paperBg: '#f6f6f4',
  surfaceLight: '#ffffff',
  inkDark: '#151817',

  // Scene 1 warm morning light
  morningGlow: '#f5c76b',
  morningRoomBg: '#101615',
  bedsideWood: '#232b28',
  bedsideWoodTop: '#2e3834',
  handSkin: '#d9a482',
  handShadow: '#b98261',
  sleeve: '#1b3d35',
} as const;

export const FONT_FAMILY = "'Figtree Variable', 'Figtree', system-ui, -apple-system, 'Segoe UI', sans-serif";

/**
 * One unified motion system across the entire video (matching src/styles/tokens.css).
 * --ease-in-out: cubic-bezier(0.65, 0, 0.35, 1)
 * --ease-out:    cubic-bezier(0.23, 1, 0.32, 1)
 */
export const EASE_IN_OUT = Easing.bezier(0.65, 0, 0.35, 1);
export const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1);
export const EASE_IN = Easing.bezier(0.55, 0, 1, 0.45);

/** Standard transition duration (seconds) shared across scene & feature swaps. */
export const STD_TRANSITION_SEC = 0.6;
