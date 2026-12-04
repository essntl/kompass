import '@fontsource-variable/figtree';
import React from 'react';
import { AbsoluteFill, Audio, Sequence, staticFile, useVideoConfig } from 'remotion';
import { Background } from './components/Background';
import { OpeningFlow } from './scenes/OpeningFlow';
import { Scene7Showcase } from './scenes/Scene7Showcase';
import { Scene8Outro } from './scenes/Scene8Outro';
import { COLORS, FONT_FAMILY } from './styles/tokens';
import { secToFrame, TIMELINE } from './timeline';

/**
 * Kompass Pitch Video — 60-second looping background animation (1920x1080).
 * Works cleanly with or without audio; includes subtle SFX cues on merge and tap.
 */
export const KompassPitch: React.FC = () => {
  const { fps } = useVideoConfig();

  return (
    <AbsoluteFill
      style={{
        backgroundColor: COLORS.darkLoop,
        fontFamily: FONT_FAMILY,
        WebkitFontSmoothing: 'antialiased',
        MozOsxFontSmoothing: 'grayscale',
      }}
    >
      <Background />
      <OpeningFlow />
      <Scene7Showcase />
      <Scene8Outro />

      {/* Optional subtle sound effects on merge and tap (video works 100% muted too) */}
      <Sequence from={secToFrame(TIMELINE.mergeImpact - 0.04, fps)} durationInFrames={secToFrame(1.8, fps)}>
        <Audio src={staticFile('audio/merge.wav')} volume={0.65} />
      </Sequence>
      <Sequence from={secToFrame(TIMELINE.tapMoment - 0.02, fps)} durationInFrames={secToFrame(0.3, fps)}>
        <Audio src={staticFile('audio/tap.wav')} volume={0.55} />
      </Sequence>
    </AbsoluteFill>
  );
};
