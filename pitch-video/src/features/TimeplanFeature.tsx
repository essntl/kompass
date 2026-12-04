import React from 'react';
import { FeatureCopy, PrototypeScreenImage, type FeatureComponentProps } from './FeatureLayout';

export const TimeplanFeatureText: React.FC<FeatureComponentProps> = ({ localT, durationSec }) => (
  <FeatureCopy
    localT={localT}
    durationSec={durationSec}
    connection={{ steps: ['Timeplan', 'Reise', 'Fravær'], activeIndex: 0 }}
    heading="Timeplanen din, samlet"
    subtitle="Alle fag, rom og endringer på ett sted."
  />
);

export const TimeplanFeatureScreen: React.FC<FeatureComponentProps> = () => (
  <PrototypeScreenImage src="screens/timetable.png" alt="Kompass Timeplan" />
);
