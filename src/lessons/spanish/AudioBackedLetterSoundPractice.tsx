import { useAudioPlayer } from 'expo-audio';

import { pronunciationAudio } from '@/audio/pronunciationCatalog';
import { hasReadyPronunciationAudio, pronunciationPlatformVerification } from '@/audio/audioReadiness';
import { LetterSoundPractice } from './LetterSoundPractice';

const requiredModels = [
  'es-ch01-hola-isolated-v1',
  'es-ch01-casa-isolated-v1',
  'es-ch01-nino-isolated-v1',
  'es-ch01-esta-isolated-v1',
] as const;

export function AudioBackedLetterSoundPractice() {
  // The project owner waived iOS/Android verification as a release requirement;
  // web playback is verified and is the required platform for this release.
  if (!hasReadyPronunciationAudio(requiredModels, pronunciationAudio, pronunciationPlatformVerification, ['web'])) {
    return <LetterSoundPractice />;
  }
  return <EnabledLetterSoundPractice />;
}

function EnabledLetterSoundPractice() {
  const hola = useAudioPlayer(pronunciationAudio['es-ch01-hola-isolated-v1'].source);
  const casa = useAudioPlayer(pronunciationAudio['es-ch01-casa-isolated-v1'].source);
  const nino = useAudioPlayer(pronunciationAudio['es-ch01-nino-isolated-v1'].source);

  function replay(player: typeof hola) {
    return new Promise<void>((resolve, reject) => {
      let subscription: { remove: () => void } | undefined;
      const finish = (error?: Error) => {
        clearTimeout(timer);
        subscription?.remove();
        if (error) reject(error);
        else resolve();
      };
      const timer = setTimeout(() => finish(new Error('Audio playback timed out.')), 15000);
      subscription = player.addListener('playbackStatusUpdate', (status) => {
        if (status.error) finish(new Error(status.error));
        else if (status.didJustFinish) finish();
      });
      try {
        // Invoke play inside the learner's press gesture (important for web).
        const seek = player.seekTo(0);
        player.play();
        void seek.catch(() => finish(new Error('Audio could not be played.')));
      } catch {
        finish(new Error('Audio could not be played.'));
      }
    });
  }

  return <LetterSoundPractice models={{
    reviewedAndPresented: true,
    play: (word) => word === 'hola' ? replay(hola) : word === 'casa' ? replay(casa) : replay(nino),
  }} />;
}
