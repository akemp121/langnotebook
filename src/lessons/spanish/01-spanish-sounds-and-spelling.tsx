import type { Lesson } from '@/types/curriculum';

import { AudioBackedLetterSoundPractice } from './AudioBackedLetterSoundPractice';
import { InitialPronunciationExamples, StressPronunciationExamples } from './PronunciationExamples';

export const spanishSoundsAndSpellingLesson: Lesson = {
  id: 'spanish-sounds-and-spelling',
  title: 'Spanish sounds and spelling',
  listDisplay: {
    title: 'Spanish sounds and spelling',
    eyebrow: 'Spanish · Chapter 1',
    summary: 'Learn core Spanish letter–sound patterns, clear vowels, word stress, and written accent cues. Letter and sound practice is available; word stress and speaking practice are coming later.',
    layoutNote: 'Letters and vowels → word stress → written accents → letter/sound practice → stress and speaking practice',
    estimatedLength: 'About 15 minutes',
  },
  sections: [
    {
      id: 'spanish-letter-clues',
      title: 'Spanish letters give you helpful clues',
      blocks: [
        {
          id: 'familiar-letters-and-sounds',
          kind: 'text',
          paragraphs: [
            'Many Spanish letters look like English letters, but don’t assume they always sound the same. Listening to a clear Spanish example helps. In hola, the h is silent. In casa, c has a k-like sound. Ñ is its own letter and sound, as in niño.',
          ],
        },
        {
          id: 'pronunciation-example-controls',
          kind: 'activity',
          withCard: false,
          children: <InitialPronunciationExamples />,
        },
        {
          id: 'five-clear-vowels',
          kind: 'text',
          paragraphs: [
            'Spanish has five vowel letters: a, e, i, o, u. Try to keep each vowel clear throughout the word, even when it is not the strongest part.',
          ],
        },
      ],
    },
    {
      id: 'word-stress',
      title: 'Listen for the strongest part of a word',
      blocks: [
        {
          id: 'basic-stress-patterns',
          kind: 'text',
          paragraphs: [
            'One part of a word often stands out a little more. In casa, say CA-sa; in niño, say NI-ño. As a first guide, words ending in a vowel, n, or s usually emphasize the part before the last one. Words ending in another consonant usually emphasize the last part.',
          ],
        },
      ],
    },
    {
      id: 'written-accent-marks',
      title: 'A small mark can show where the stronger part goes',
      blocks: [
        {
          id: 'accent-mark-stress-cue',
          kind: 'text',
          paragraphs: [
            'In está, the last part is strongest: es-TÁ. The small mark over á helps show that. This is a useful first guide; Spanish has other spelling patterns that we can learn later.',
          ],
        },
        {
          id: 'stress-pronunciation-example-controls',
          kind: 'activity',
          withCard: false,
          children: <StressPronunciationExamples />,
        },
        // The owner-approved clips are bundled and web playback was verified.
        // Native playback verification was waived for this release; the audio
        // readiness gate records that policy in AUDIO_PLAN.md. Stress and
        // speaking practice remain unimplemented below.
        {
          id: 'letter-sound-practice',
          kind: 'activity',
          children: <AudioBackedLetterSoundPractice />,
        },
        {
          id: 'stress-practice-placeholder',
          kind: 'text',
          paragraphs: [
            'Word stress practice — not available yet.',
            'Practice is not available yet. Reviewed pronunciation models are needed first.',
          ],
        },
        {
          id: 'speaking-practice-placeholder',
          kind: 'text',
          paragraphs: [
            'Speaking practice — not available yet.',
            'Practice is not available yet. Reviewed pronunciation models are needed first.',
          ],
        },
      ],
    },
  ],
};
