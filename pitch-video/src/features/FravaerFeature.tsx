import React from 'react';
import { FeatureCopy, PrototypeScreenImage, type FeatureComponentProps } from './FeatureLayout';

export const FravaerFeatureText: React.FC<FeatureComponentProps> = ({ localT, durationSec }) => (
  <FeatureCopy
    localT={localT}
    durationSec={durationSec}
    connection={{ steps: ['Timeplan', 'Reise', 'Fravær'], activeIndex: 2 }}
    heading="Meld fravær til lærerne"
    subtitle="Velg timene og reisen som grunn – rett til riktig lærer."
  />
);

export const FravaerFeatureScreen: React.FC<FeatureComponentProps> = () => (
  <PrototypeScreenImage src="screens/absence-report.png" alt="Kompass Meld fravær" />
);
