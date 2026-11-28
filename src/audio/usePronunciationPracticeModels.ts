import { useAudioPlayer } from 'expo-audio';

import { pronunciationAudio } from './pronunciationCatalog';

/** Audio-backed model callbacks for the existing fail-closed practice API. */
export function usePronunciationPracticeModels() {
  const hola = useAudioPlayer(pronunciationAudio['es-ch01-hola-isolated-v1'].source);
  const casa = useAudioPlayer(pronunciationAudio['es-ch01-casa-isolated-v1'].source);
  const nino = useAudioPlayer(pronunciationAudio['es-ch01-nino-isolated-v1'].source);

  async function replay(player: typeof hola) {
    await player.seekTo(0);
    player.play();
  }

  return {
    // Keep locked until task 6 verifies playback on supported platforms.
    reviewedAndPresented: false,
    play: async (word: 'hola' | 'casa' | 'niño') => {
      if (word === 'hola') return replay(hola);
      if (word === 'casa') return replay(casa);
      return replay(nino);
    },
  } as const;
}
