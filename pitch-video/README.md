# Kompass Pitch Video (Remotion)

Looping 16:9 (`1920×1080`) background animation built with Remotion for the Kompass pitch.

## Structure

- `src/timeline.ts` — Master 60-second loop timeline (seconds-based, works at 30 fps and 60 fps).
- `src/styles/tokens.ts` — Kompass brand colours, Figtree typography, and unified easing curves (`--ease-in-out`, `--ease-out`).
- `src/components/Background.tsx` — Calm animated Kompass emerald backdrop that fades seamlessly into `#090d0c` at the loop point.
- `src/components/AppIcons.tsx` — Official app icons (Min InSchool / Visma, Microsoft Teams, Ruter, Chrome) and the Kompass vector mark.
- `src/components/PhoneFrame.tsx` — Mobile hardware frame tailored to Kompass's `390×844` viewport.
- `src/scenes/OpeningFlow.tsx` — Continuous Scenes 1–6 (wake-up, phone in focus, camera pull-away, problem text, whirl & merge, tap & transition).
- `src/scenes/Scene7Showcase.tsx` — Scene 7 feature showcase stage hosting 5 separate feature components:
  - `src/features/TimeplanFeature.tsx`
  - `src/features/ReiseFeature.tsx`
  - `src/features/FravaerFeature.tsx`
  - `src/features/VurderingerFeature.tsx`
  - `src/features/PortefoljeFeature.tsx`
- `src/scenes/Scene8Outro.tsx` — Scene 8 (logo & slogan hold) and Scene 9 (seamless dark loop back).
- `scripts/capture-screens.mjs` — Captures real 3× retina screenshots from the running Kompass prototype.
- `scripts/generate-sfx.py` — Generates subtle procedural merge and tap audio cues (`public/audio/`).

## Commands

```bash
# Preview interactively in Remotion Studio
npm run studio

# Re-capture real screenshots from the Kompass app (requires app running on localhost:5173)
npm run capture

# Render 1920x1080 @ 30 fps MP4
npm run render

# Render 1920x1080 @ 60 fps MP4
npm run render:60
```
