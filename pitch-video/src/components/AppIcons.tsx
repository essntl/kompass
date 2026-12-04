import React from 'react';
import { Img, staticFile } from 'remotion';
import { COLORS } from '../styles/tokens';

export type EverydayAppId = 'visma' | 'teams' | 'ruter' | 'browser';

export interface EverydayAppMeta {
  id: EverydayAppId;
  label: string;
  src: string;
  tileBg: string;
  /** Inner icon scale relative to the tile so all 4 icons feel optically balanced. */
  innerScale: number;
  /** Glow colour used for subtle spiral motion trails in Scene 5. */
  trailColor: string;
}

export const EVERYDAY_APPS: readonly EverydayAppMeta[] = [
  {
    id: 'visma',
    label: 'InSchool',
    src: 'icons/visma.png',
    tileBg: '#ffffff',
    innerScale: 0.84,
    trailColor: '#0072c6',
  },
  {
    id: 'teams',
    label: 'Teams',
    src: 'icons/teams.svg',
    tileBg: '#ffffff',
    innerScale: 0.72,
    trailColor: '#6264a7',
  },
  {
    id: 'ruter',
    label: 'Ruter',
    src: 'icons/ruter.svg',
    tileBg: '#e60000',
    innerScale: 1.0,
    trailColor: '#e60000',
  },
  {
    id: 'browser',
    label: 'Nettleser',
    src: 'icons/browser.svg',
    tileBg: '#ffffff',
    innerScale: 0.76,
    trailColor: '#fbbc05',
  },
] as const;

export const EverydayAppIcon: React.FC<{
  app: EverydayAppMeta;
  size: number;
  showLabel?: boolean;
  labelColor?: string;
  shadow?: boolean;
}> = ({ app, size, showLabel = false, labelColor = '#f6f6f4', shadow = true }) => {
  const radius = Math.round(size * 0.23);

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: Math.max(6, Math.round(size * 0.1)),
      }}
    >
      <div
        style={{
          width: size,
          height: size,
          borderRadius: radius,
          backgroundColor: app.tileBg,
          overflow: 'hidden',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          position: 'relative',
          boxShadow: shadow
            ? '0 18px 42px -10px rgba(0, 0, 0, 0.55), 0 2px 6px rgba(0, 0, 0, 0.35), inset 0 1px 0 rgba(255, 255, 255, 0.28)'
            : '0 6px 16px rgba(0, 0, 0, 0.32)',
        }}
      >
        <Img
          src={staticFile(app.src)}
          style={{
            width: `${app.innerScale * 100}%`,
            height: `${app.innerScale * 100}%`,
            objectFit: 'contain',
          }}
        />
      </div>
      {showLabel ? (
        <span
          style={{
            fontSize: Math.max(13, Math.round(size * 0.17)),
            fontWeight: 600,
            color: labelColor,
            letterSpacing: '-0.01em',
            textShadow: '0 1px 6px rgba(0, 0, 0, 0.5)',
            whiteSpace: 'nowrap',
          }}
        >
          {app.label}
        </span>
      ) : null}
    </div>
  );
};

/**
 * Official Kompass mark from `public/icon.svg` and `src/components/ui/BrandMark.tsx`:
 * emerald rounded tile (`#087a65`), amber north tip (`#f5b31d`), white south tip,
 * rotated 38 deg — with optional `needleAngleOffset` for smooth magnetic settle.
 */
export const KompassMark: React.FC<{
  size: number;
  needleAngleOffset?: number;
  shadow?: boolean;
}> = ({ size, needleAngleOffset = 0, shadow = true }) => {
  const radius = Math.round(size * 0.22);
  return (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: radius,
        boxShadow: shadow
          ? '0 26px 64px -12px rgba(8, 122, 101, 0.55), 0 12px 28px -8px rgba(0, 0, 0, 0.55)'
          : undefined,
      }}
    >
      <svg viewBox="0 0 512 512" width={size} height={size} style={{ display: 'block' }}>
        <rect width="512" height="512" rx="112" fill={COLORS.primary} />
        <g transform={`rotate(${38 + needleAngleOffset} 256 256)`}>
          <path d="M256 76 326 256H186Z" fill={COLORS.accent} />
          <path d="M256 436 186 256h140Z" fill="#ffffff" />
        </g>
        <circle cx="256" cy="256" r="22" fill={COLORS.primary} />
      </svg>
    </div>
  );
};
