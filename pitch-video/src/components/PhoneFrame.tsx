import React from 'react';
import { COLORS, FONT_FAMILY } from '../styles/tokens';

export interface PhoneFrameProps {
  /** Outer width in pixels (height scales proportionally to 390:844 + bezel). */
  width?: number;
  /** Light status bar for Kompass screens, dark for Phone #1 home screen. */
  statusBarTone?: 'light' | 'dark';
  /** Screen background fill behind children. */
  screenBg?: string;
  /** Whether to show the top status bar & Dynamic Island pill. */
  showStatusBar?: boolean;
  children?: React.ReactNode;
}

/**
 * Clean, realistic modern smartphone frame tailored to Kompass's 390x844 mobile viewport.
 * Adds a crisp 42px top status bar strip above the real prototype viewport so app headers
 * are never obscured by the Dynamic Island.
 */
export const PhoneFrame: React.FC<PhoneFrameProps> = ({
  width = 414,
  statusBarTone = 'light',
  screenBg = COLORS.paperBg,
  showStatusBar = true,
  children,
}) => {
  const bezel = Math.round(width * 0.032);
  const innerW = width - bezel * 2;
  const statusH = showStatusBar ? Math.round(innerW * 0.105) : 0;
  // Real captured screens are 390x844 (aspect 2.1641); keep slightly taller when status bar is above.
  const screenH = Math.round(innerW * (844 / 390));
  const totalInnerH = screenH + statusH;
  const outerH = totalInnerH + bezel * 2;
  const outerRadius = Math.round(width * 0.135);
  const innerRadius = Math.max(18, outerRadius - bezel);

  const ink = statusBarTone === 'light' ? '#151817' : '#f6f6f4';
  const barBg = statusBarTone === 'light' ? COLORS.paperBg : 'transparent';

  return (
    <div
      style={{
        width,
        height: outerH,
        borderRadius: outerRadius,
        padding: bezel,
        position: 'relative',
        background: 'linear-gradient(145deg, #2d3533 0%, #171c1b 45%, #232a28 100%)',
        boxShadow:
          '0 42px 96px -18px rgba(0, 0, 0, 0.72), 0 12px 32px -8px rgba(0, 0, 0, 0.45), 0 0 0 1px rgba(255, 255, 255, 0.14) inset',
        boxSizing: 'border-box',
        fontFamily: FONT_FAMILY,
      }}
    >
      {/* Subtle side hardware buttons */}
      <div
        style={{
          position: 'absolute',
          left: -3,
          top: outerH * 0.22,
          width: 3,
          height: outerH * 0.065,
          borderRadius: '2px 0 0 2px',
          backgroundColor: '#313936',
        }}
      />
      <div
        style={{
          position: 'absolute',
          left: -3,
          top: outerH * 0.31,
          width: 3,
          height: outerH * 0.065,
          borderRadius: '2px 0 0 2px',
          backgroundColor: '#313936',
        }}
      />
      <div
        style={{
          position: 'absolute',
          right: -3,
          top: outerH * 0.26,
          width: 3,
          height: outerH * 0.095,
          borderRadius: '0 2px 2px 0',
          backgroundColor: '#313936',
        }}
      />

      {/* Inner glass display */}
      <div
        style={{
          width: innerW,
          height: totalInnerH,
          borderRadius: innerRadius,
          backgroundColor: screenBg,
          overflow: 'hidden',
          position: 'relative',
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        {showStatusBar ? (
          <div
            style={{
              height: statusH,
              width: '100%',
              backgroundColor: barBg,
              position: statusBarTone === 'dark' ? 'absolute' : 'relative',
              top: 0,
              left: 0,
              zIndex: 20,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: `0 ${Math.round(innerW * 0.07)}px`,
              boxSizing: 'border-box',
              flexShrink: 0,
            }}
          >
            <span
              style={{
                fontSize: Math.round(innerW * 0.038),
                fontWeight: 700,
                color: ink,
                fontVariantNumeric: 'tabular-nums',
                letterSpacing: '-0.02em',
              }}
            >
              07:32
            </span>

            {/* Dynamic Island */}
            <div
              style={{
                width: Math.round(innerW * 0.27),
                height: Math.round(statusH * 0.56),
                borderRadius: 999,
                backgroundColor: '#0a0c0b',
              }}
            />

            {/* Minimal signal + battery */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
              <svg width={16} height={11} viewBox="0 0 16 11" fill={ink}>
                <rect x="0" y="7" width="2.6" height="4" rx="0.8" />
                <rect x="4.2" y="5" width="2.6" height="6" rx="0.8" />
                <rect x="8.4" y="2.5" width="2.6" height="8.5" rx="0.8" />
                <rect x="12.6" y="0" width="2.6" height="11" rx="0.8" />
              </svg>
              <div
                style={{
                  width: 22,
                  height: 11,
                  borderRadius: 3,
                  border: `1.5px solid ${ink}`,
                  padding: 1.5,
                  display: 'flex',
                  alignItems: 'center',
                  boxSizing: 'border-box',
                }}
              >
                <div
                  style={{
                    width: '82%',
                    height: '100%',
                    borderRadius: 1,
                    backgroundColor: ink,
                  }}
                />
              </div>
            </div>
          </div>
        ) : null}

        {/* App viewport */}
        <div
          style={{
            position: 'relative',
            width: innerW,
            height: statusBarTone === 'dark' ? totalInnerH : screenH,
            flex: 1,
            overflow: 'hidden',
          }}
        >
          {children}
        </div>

        {/* Home indicator pill */}
        <div
          style={{
            position: 'absolute',
            bottom: 7,
            left: '50%',
            transform: 'translateX(-50%)',
            width: Math.round(innerW * 0.34),
            height: 4,
            borderRadius: 999,
            backgroundColor: statusBarTone === 'light' ? 'rgba(21, 24, 23, 0.22)' : 'rgba(255, 255, 255, 0.38)',
            zIndex: 30,
            pointerEvents: 'none',
          }}
        />
      </div>
    </div>
  );
};
