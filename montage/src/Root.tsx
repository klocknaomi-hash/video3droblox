import React from 'react';
import { Composition } from 'remotion';
import { Episode } from './Episode';
import words from './words_test.json';
import hab from './habillage_test.json';
import words01 from '../../episodes/01-les-compliments/audio/words.json';
import hab01 from './habillage_ep01.json';
import words02 from '../../episodes/02-la-telecommande/audio/words.json';
import hab02 from './habillage_ep02.json';
import words03 from '../../episodes/03-les-parents-a-lessai/audio/words.json';
import hab03 from './habillage_ep03.json';
import words04 from '../../episodes/04-leleve-en-trop/audio/words.json';
import hab04 from './habillage_ep04.json';

export const Root: React.FC = () => (<>
  <Composition id="Ep01" component={Episode} durationInFrames={3030} fps={30} width={1080} height={1920}
    defaultProps={{ words: words01, stickers: hab01.stickers, sfx: hab01.sfx, ambiance: hab01.ambiance, voice: 'voix_finale.wav', frames: 'frames01' }} />
  <Composition id="Test15" component={Episode} durationInFrames={450} fps={30} width={1080} height={1920}
    defaultProps={{ words, stickers: hab.stickers, sfx: hab.sfx, ambiance: hab.ambiance, voice: 'voix_test.wav', frames: 'frames' }} />
  <Composition id="Ep02Test" component={Episode} durationInFrames={642} fps={30} width={1080} height={1920}
    defaultProps={{ words: words02, stickers: hab02.stickers, sfx: hab02.sfx, ambiance: hab02.ambiance, accel: hab02.accel, voice: 'voix_ep02test.wav', frames: 'frames02' }} />
  <Composition id="Ep02" component={Episode} durationInFrames={4155} fps={30} width={1080} height={1920}
    defaultProps={{ words: words02, stickers: hab02.stickers, sfx: hab02.sfx, ambiance: hab02.ambiance, accel: hab02.accel, musique: hab02.musique, noir: hab02.noir, voice: 'voix_ep02.wav', frames: 'frames02' }} />
  <Composition id="Ep03" component={Episode} durationInFrames={3990} fps={30} width={1080} height={1920}
    defaultProps={{ words: words03, stickers: hab03.stickers, sfx: hab03.sfx, ambiance: hab03.ambiance, musique: hab03.musique, noir: hab03.noir, voice: 'voix_ep03.wav', frames: 'frames03' }} />
  <Composition id="Ep03Test" component={Episode} durationInFrames={675} fps={30} width={1080} height={1920}
    defaultProps={{ words: words03, stickers: hab03.stickers, sfx: hab03.sfx, ambiance: hab03.ambiance, musique: hab03.musique, voice: 'voix_ep03.wav', frames: 'frames03' }} />
  <Composition id="Ep04Test" component={Episode} durationInFrames={567} fps={30} width={1080} height={1920}
    defaultProps={{ words: words04.slice(0, 60), stickers: hab04.stickers, sfx: hab04.sfx, ambiance: hab04.ambiance, musique: hab04.musique, voice: 'voix_ep04.wav', frames: 'frames04' }} />
</>);
