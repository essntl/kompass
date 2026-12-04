import React from 'react';
import { FeatureCopy, PrototypeScreenImage, type FeatureComponentProps } from './FeatureLayout';

export const ReiseFeatureText: React.FC<FeatureComponentProps> = ({ localT, durationSec }) => (
  <FeatureCopy
    localT={localT}
    durationSec={durationSec}
    connection={{ steps: ['Timeplan', 'Reise', 'Fravær'], activeIndex: 1 }}
    heading="Vet når du må dra"
    subtitle="Kobler timeplanen din med avganger fra Ruter i sanntid."
  />
);

export const ReiseFeatureScreen: React.FC<FeatureComponentProps> = () => (
  <PrototypeScreenImage src="screens/travel.png" alt="Kompass Reise" />
);
