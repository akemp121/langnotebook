import type { AudioSource } from 'expo-audio';

export const pronunciationAudio = {
  'es-ch01-hola-isolated-v1': {
    text: 'hola',
    locale: 'es',
    approved: true,
    source: require('../../assets/audio/es/es-ch01-hola-isolated-v1.wav'),
  },
  'es-ch01-casa-isolated-v1': {
    text: 'casa',
    locale: 'es',
    approved: true,
    source: require('../../assets/audio/es/es-ch01-casa-isolated-v1.wav'),
  },
  'es-ch01-nino-isolated-v1': {
    text: 'niño',
    locale: 'es',
    approved: true,
    source: require('../../assets/audio/es/es-ch01-nino-isolated-v1.wav'),
  },
  'es-ch01-esta-isolated-v1': {
    text: 'está',
    locale: 'es',
    approved: true,
    source: require('../../assets/audio/es/es-ch01-esta-isolated-v1.wav'),
  },
} as const satisfies Record<string, { text: string; locale: string; approved: boolean; source: AudioSource }>;

export type PronunciationClipId = keyof typeof pronunciationAudio;
