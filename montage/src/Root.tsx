import React from 'react';
import { Composition } from 'remotion';
import { Episode } from './Episode';
import words from './words_test.json';
import hab from './habillage_test.json';

export const Root: React.FC = () => (
  <Composition id="Test15" component={Episode} durationInFrames={450} fps={30} width={1080} height={1920}
    defaultProps={{ words, stickers: hab.stickers, sfx: hab.sfx, ambiance: hab.ambiance, voice: 'voix_test.wav', frames: 'frames' }} />
);
