import type {
  EditedTranscriptCheck,
  FixedTargetRecognition,
  OpenResponseRecognition,
  PronunciationFeedback,
  SpeechPracticePrompt,
  SpeechPracticeReviewResult,
} from '../src/lessons/spanish/speakingPracticeContract';

type Assert<T extends true> = T;
type IsAssignable<From, To> = [From] extends [To] ? true : false;
type IsNotAssignable<From, To> = IsAssignable<From, To> extends false ? true : false;

const fixedPrompt = {
  kind: 'fixed-target',
  target: 'está',
  languageTag: 'es',
  coachingCriteria: ['whole-word intelligibility', 'syllable stress'],
} satisfies SpeechPracticePrompt;

const openPrompt = {
  kind: 'open-response',
  prompt: 'Describe what you see.',
  languageTag: 'es',
  coachingCriteria: ['intelligibility', 'use of lesson vocabulary'],
} satisfies SpeechPracticePrompt;

const recognized: SpeechPracticeReviewResult = {
  status: 'reviewed',
  promptKind: 'fixed-target',
  recognition: { status: 'recognized', transcript: 'está' },
  pronunciationFeedback: { status: 'available', suggestions: ['Make the final syllable clear.'] },
};

const mismatched: SpeechPracticeReviewResult = {
  status: 'reviewed',
  promptKind: 'fixed-target',
  recognition: { status: 'mismatched', transcript: 'esta' },
  pronunciationFeedback: { status: 'uncertain', message: 'I could not offer a specific pronunciation suggestion.' },
};

const uncertain: SpeechPracticeReviewResult = {
  status: 'reviewed',
  promptKind: 'fixed-target',
  recognition: { status: 'uncertain' },
  pronunciationFeedback: { status: 'uncertain', message: 'The audio was not clear enough to review.' },
};

const openResponse: SpeechPracticeReviewResult = {
  status: 'reviewed',
  promptKind: 'open-response',
  recognition: { status: 'transcribed', transcript: 'Veo una casa.' },
  pronunciationFeedback: { status: 'available', suggestions: ['The sentence was understandable.'] },
};

const failed: SpeechPracticeReviewResult = {
  status: 'operational-error',
  code: 'service-unavailable',
  retryable: true,
};

const editedTextCheck: EditedTranscriptCheck = {
  source: 'edited-text',
  status: 'differs-from-target',
  transcript: 'esta',
  target: 'está',
};

export type OpenResponseCannotMismatch = Assert<IsNotAssignable<
  { readonly status: 'mismatched'; readonly transcript: string },
  OpenResponseRecognition
>>;
export type AvailableFeedbackRequiresSuggestion = Assert<IsNotAssignable<
  { readonly status: 'available'; readonly suggestions: [] },
  PronunciationFeedback
>>;
export type NumericScoreIsNotExposed = Assert<'score' extends keyof PronunciationFeedback ? false : true>;
export type RecognitionTranscriptIsRequired = Assert<IsNotAssignable<
  { readonly status: 'recognized' },
  FixedTargetRecognition
>>;

void [fixedPrompt, openPrompt, recognized, mismatched, uncertain, openResponse, failed, editedTextCheck];
