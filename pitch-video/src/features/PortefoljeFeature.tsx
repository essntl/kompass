import React from 'react';
import { EASE_IN_OUT, EASE_OUT } from '../styles/tokens';
import { progressBetween } from '../timeline';
import { FeatureCopy, PrototypeScreenImage, type FeatureComponentProps } from './FeatureLayout';

export const PortefoljeFeatureText: React.FC<FeatureComponentProps> = ({ localT, durationSec }) => (
  <FeatureCopy
    localT={localT}
    durationSec={durationSec}
    connection={{ steps: ['Arbeid', 'Portefølje', 'Kompetansemål'], activeIndex: 2 }}
    heading="Arbeid blir til dokumentasjon"
    subtitle="Fra bilde i verkstedet til ferdigheter og kompetansemål."
  />
);

/**
 * Transitions smoothly inside the phone from the Portfolio photo grid (`Buttsveis med MAG`)
 * into its competence goals view (`Dette viser du` + `Kompetansemål det kan passe til`),
 * visually proving the Work -> portfolio -> competence goals connection.
 */
export const PortefoljeFeatureScreen: React.FC<FeatureComponentProps> = ({ localT }) => {
  // Subtle tap indicator on "Buttsveis med MAG" card at 1.95s, then slide to competence goals at 2.35s
  const tapP = EASE_OUT(progressBetween(localT, 1.85, 2.35));
  const tapOpacity = localT >= 1.85 && localT <= 2.4 ? (1 - tapP) * 0.75 : 0;
  const slideP = EASE_IN_OUT(progressBetween(localT, 2.25, 2.85));

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%', overflow: 'hidden' }}>
      {/* Screen A: Portfolio grid */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          transform: `translateX(${-slideP * 24}%) scale(${1 - slideP * 0.04})`,
          opacity: 1 - slideP * 0.4,
        }}
      >
        <PrototypeScreenImage src="screens/portfolio-grid.png" alt="Kompass Portefølje" />
        {/* Subtle touch pulse over the "Buttsveis med MAG" card */}
        {tapOpacity > 0.01 ? (
          <div
            style={{
              position: 'absolute',
              left: '26%',
              top: '55%',
              width: 44 + tapP * 54,
              height: 44 + tapP * 54,
              transform: 'translate(-50%, -50%)',
              borderRadius: '50%',
              border: '3px solid rgba(8, 122, 101, 0.85)',
              backgroundColor: 'rgba(8, 122, 101, 0.16)',
              opacity: tapOpacity,
            }}
          />
        ) : null}
      </div>

      {/* Screen B: Competence goals & skills inside that entry */}
      {slideP > 0.001 ? (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            transform: `translateX(${(1 - slideP) * 100}%)`,
            boxShadow: '-12px 0 32px rgba(0, 0, 0, 0.16)',
          }}
        >
          <PrototypeScreenImage
            src="screens/portfolio-competence.png"
            alt="Kompass Kompetansemål i portefølje"
          />
        </div>
      ) : null}
    </div>
  );
};
