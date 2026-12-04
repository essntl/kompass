/**
 * Seconds-based master timeline for the 60-second looping Kompass pitch animation.
 * Using seconds ensures identical choreography at both 30 fps and 60 fps.
 */
export const VIDEO_WIDTH = 1920;
export const VIDEO_HEIGHT = 1080;
export const VIDEO_DURATION_SEC = 60;

export const TIMELINE = {
  // Scene 1: Wake-up (0:00–0:03)
  scene1Start: 0.0,
  scene1End: 3.0,

  // Scene 2: Phone in focus + 4 icons slide up into stack (0:03–0:06)
  scene2Start: 3.0,
  scene2End: 6.0,

  // Scene 3: Camera pulls away, phone exits, 4 icons float (0:06–0:09)
  scene3Start: 6.0,
  scene3End: 9.0,

  // Scene 4: Problem text in Norwegian, max 2 lines (0:09–0:13)
  scene4Start: 9.0,
  scene4End: 13.0,

  // Scene 5: Whirl and merge into Kompass icon (0:13–0:17)
  scene5Start: 13.0,
  mergeImpact: 15.4,
  mergeFlashEnd: 15.68, // <= 0.30s glow/flash per spec
  scene5End: 17.0,

  // Scene 6: Tap Kompass icon -> transition into second phone on the right (0:17–0:19.5)
  scene6Start: 17.0,
  tapMoment: 17.45,
  scene6End: 19.5,

  // Scene 7: Feature showcase — 5 features x 6.1s = 30.5s (0:19.5–0:50.0)
  scene7Start: 19.5,
  featureDuration: 6.1,
  scene7End: 50.0,

  // Scene 8: Slogan and logo (0:50.0–0:58.0)
  scene8Start: 50.0,
  scene8End: 58.0,

  // Scene 9: Loop back to dark stillness (0:58.0–1:00.0)
  scene9Start: 58.0,
  darkHoldStart: 59.15,
  scene9End: 60.0,
} as const;

export const secToFrame = (sec: number, fps: number) => Math.round(sec * fps);

/** Normalized 0..1 progress between startSec and endSec, clamped. */
export const progressBetween = (t: number, startSec: number, endSec: number): number => {
  if (t <= startSec) return 0;
  if (t >= endSec) return 1;
  return (t - startSec) / (endSec - startSec);
};
