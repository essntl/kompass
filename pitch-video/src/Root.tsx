import React from 'react';
import { Composition } from 'remotion';
import { KompassPitch } from './KompassPitch';
import { VIDEO_DURATION_SEC, VIDEO_HEIGHT, VIDEO_WIDTH } from './timeline';

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="KompassPitch"
        component={KompassPitch}
        durationInFrames={VIDEO_DURATION_SEC * 30}
        fps={30}
        width={VIDEO_WIDTH}
        height={VIDEO_HEIGHT}
      />
      <Composition
        id="KompassPitch60"
        component={KompassPitch}
        durationInFrames={VIDEO_DURATION_SEC * 60}
        fps={60}
        width={VIDEO_WIDTH}
        height={VIDEO_HEIGHT}
      />
    </>
  );
};
