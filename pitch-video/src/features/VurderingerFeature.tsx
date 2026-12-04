import React from 'react';
import { FeatureCopy, PrototypeScreenImage, type FeatureComponentProps } from './FeatureLayout';

export const VurderingerFeatureText: React.FC<FeatureComponentProps> = ({ localT, durationSec }) => (
  <FeatureCopy
    localT={localT}
    durationSec={durationSec}
    connection={{ steps: ['Fravær', 'Vurderinger'], activeIndex: 1 }}
    heading="Varsel før fraværet blir et problem"
    subtitle="Gult varsel ved 8 % og rødt ved 10 % – med dokumentasjon."
  />
);

export const VurderingerFeatureScreen: React.FC<FeatureComponentProps> = () => (
  <PrototypeScreenImage src="screens/assessments-absence.png" alt="Kompass Vurderinger Fravær" />
);
