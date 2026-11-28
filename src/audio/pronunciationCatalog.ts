import type { AudioSource } from 'expo-audio';

export const pronunciationAudio = {
  'es-ch01-hola-isolated-v1': {
    text: 'hola',
    locale: 'es',
    source: require('../../assets/audio/es/es-ch01-hola-isolated-v1.wav'),
  },
  'es-ch01-casa-isolated-v1': {
    text: 'casa',
    locale: 'es',
    source: require('../../assets/audio/es/es-ch01-casa-isolated-v1.wav'),
  },
  'es-ch01-nino-isolated-v1': {
    text: 'niño',
    locale: 'es',
    source: require('../../assets/audio/es/es-ch01-nino-isolated-v1.wav'),
  },
  'es-ch01-esta-isolated-v1': {
    text: 'está',
    locale: 'es',
    source: require('../../assets/audio/es/es-ch01-esta-isolated-v1.wav'),
  },
} as const satisfies Record<string, { text: string; locale: string; source: AudioSource }>;

export type PronunciationClipId = keyof typeof pronunciationAudio;
