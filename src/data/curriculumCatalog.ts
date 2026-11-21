import { syntheticToneRegistration } from '../fixtures/toneCurriculum';
import { alphabetPreviewLesson } from '../lessons/alphabet';
import { grammarPreviewLesson } from '../lessons/grammar';
import { spanishSoundsAndSpellingLesson } from '../lessons/spanish/01-spanish-sounds-and-spelling';
import type { Curriculum } from '../types/curriculum';
import { createCurriculumCatalog } from './createCurriculumCatalog';

/** UI-shell examples, not a completed or sourced Spanish curriculum. */
export const previewCurriculum: Curriculum = {
  id: 'notebook-preview',
  title: 'Notebook previews',
  instructionLanguage: { tag: 'en', script: 'Latn' },
  targetLanguage: { tag: 'es', script: 'Latn' },
  lessonIds: ['alphabet', 'grammar'],
};

const previewRegistration = {
  curriculum: previewCurriculum,
  lessons: [alphabetPreviewLesson, grammarPreviewLesson],
};

/** Spanish curriculum metadata; lessons will be registered as they are implemented. */
export const spanishCurriculum: Curriculum = {
  id: 'spanish',
  title: 'Spanish',
  instructionLanguage: { tag: 'en', script: 'Latn' },
  targetLanguage: { tag: 'es', script: 'Latn' },
  lessonIds: ['spanish-sounds-and-spelling'],
};

const spanishRegistration = {
  curriculum: spanishCurriculum,
  lessons: [spanishSoundsAndSpellingLesson],
};

/** Learner-facing curricula; empty curricula do not add lesson cards. */
export const lessonListCatalog = createCurriculumCatalog([
  previewRegistration,
  spanishRegistration,
]);

/** Direct routes also resolve the explicitly labeled, route-only development fixture. */
export const curriculumCatalog = createCurriculumCatalog([
  previewRegistration,
  syntheticToneRegistration,
  spanishRegistration,
]);
