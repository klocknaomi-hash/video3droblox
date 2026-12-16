import React from 'react';
import { Composition } from 'remotion';
import { Episode } from './Episode';
import words from './words_test.json';
import hab from './habillage_test.json';
import words01 from '../../episodes/01-les-compliments/audio/words.json';
import hab01 from './habillage_ep01.json';

export const Root: React.FC = () => (<>
  <Composition id="Ep01" component={Episode} durationInFrames={3030} fps={30} width={1080} height={1920}
    defaultProps={{ words: words01, stickers: hab01.stickers, sfx: hab01.sfx, ambiance: hab01.ambiance, voice: 'voix_finale.wav', frames: 'frames01' }} />
  <Composition id="Test15" component={Episode} durationInFrames={450} fps={30} width={1080} height={1920}
    defaultProps={{ words, stickers: hab.stickers, sfx: hab.sfx, ambiance: hab.ambiance, voice: 'voix_test.wav', frames: 'frames' }} />
</>);
