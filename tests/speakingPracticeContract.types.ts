import type {
  AssessmentRequest,
  AzurePronunciationAssessment,
  ConfirmedReferenceText,
  ConfirmedTranscript,
  CachedPcmWav,
  OpenResponsePrompt,
  SpeechPracticeError,
  SpeechPracticePrompt,
  TranscriptionRequest,
  TranscriptionResult,
} from '../src/lessons/spanish/speakingPracticeContract';

type Assert<T extends true> = T;
type IsAssignable<From, To> = [From] extends [To] ? true : false;
type IsNotAssignable<From, To> = IsAssignable<From, To> extends false ? true : false;
type HasKey<T, K extends PropertyKey> = K extends keyof T ? true : false;

const audio: CachedPcmWav = {
  uri: 'file:///cache/attempt.wav',
  mimeType: 'audio/wav',
  sampleRateHz: 16_000,
  channels: 1,
  bitsPerSample: 16,
};

const fixedPrompt = {
  kind: 'fixed-target',
  target: 'está',
  locale: 'es-ES',
} satisfies SpeechPracticePrompt;

const openPrompt: OpenResponsePrompt = {
  kind: 'open-response',
  prompt: 'Describe what you see.',
  locale: 'es-MX',
};

const transcription: TranscriptionResult = { text: 'Está.' };
const transcriptionRequest: TranscriptionRequest = { audio, language: 'es' };
const referenceText = 'está' as ConfirmedReferenceText;
const assessmentRequest: AssessmentRequest = {
  audio,
  referenceText,
  locale: 'es-ES',
};

const assessment: AzurePronunciationAssessment = {
  provider: 'azure-speech',
  locale: 'es-ES',
  referenceText: 'está',
  scores: {
    pronunciation: 82,
    accuracy: 85,
    fluency: 78,
    completeness: 90,
  },
  words: [{
    word: 'está',
    accuracyScore: 85,
    errorType: 'None',
    phonemes: [{ phoneme: 'a', accuracyScore: 88 }],
  }],
};

const partialAssessment: AzurePronunciationAssessment = {
  provider: 'azure-speech',
  locale: 'es-ES',
  referenceText: 'está',
  scores: {},
  words: [{ word: 'está', phonemes: [] }],
};

const errors: SpeechPracticeError[] = [
  { stage: 'capture', code: 'permission-denied', retryable: true },
  { stage: 'validation', code: 'invalid-audio', retryable: false },
  { stage: 'validation', code: 'invalid-reference', retryable: false },
  { stage: 'transcription', code: 'network-failed', retryable: true },
  { stage: 'assessment', code: 'provider-failed', retryable: true },
  { stage: 'assessment', code: 'unsupported-locale', retryable: false },
];

export type FixedPromptHasTarget = Assert<HasKey<typeof fixedPrompt, 'target'>>;
export type OpenPromptDoesNotRequireTarget = Assert<HasKey<OpenResponsePrompt, 'target'> extends false ? true : false>;
export type AssessmentUsesConfirmedReferenceNotTranscript = Assert<
  HasKey<AssessmentRequest, 'referenceText'> extends true
    ? HasKey<AssessmentRequest, 'transcript'> extends false ? true : false
    : false
>;
export type EmptyOrUnvalidatedTextCannotBeAssessed = Assert<IsNotAssignable<string, ConfirmedReferenceText>>;
export type TranscriptAndReferenceStaySeparate = Assert<
  HasKey<ConfirmedTranscript, 'transcription'> extends true
    ? HasKey<ConfirmedTranscript, 'referenceText'> extends true
      ? HasKey<ConfirmedTranscript, 'editedText'> extends false ? true : false
      : false
    : false
>;
export type TranscriptionIsNotAssessment = Assert<IsNotAssignable<TranscriptionResult, AzurePronunciationAssessment>>;
export type MissingAzureScoresAreRepresentable = Assert<IsAssignable<
  { readonly provider: 'azure-speech'; readonly locale: string; readonly referenceText: string; readonly scores: {}; readonly words: [] },
  AzurePronunciationAssessment
>>;
export type PhonemeDataIsRepresentable = Assert<HasKey<NonNullable<AzurePronunciationAssessment['words'][number]['phonemes']>[number], 'accuracyScore'>>;
export type AssessmentDoesNotClaimCorrectness = Assert<
  HasKey<AzurePronunciationAssessment, 'status'> extends false
    ? HasKey<AzurePronunciationAssessment, 'score'> extends false ? true : false
    : false
>;

// Both requests carry the same retained WAV object; text edits are separately
// passed as the assessment reference and never overwrite the ASR result.
void [audio, fixedPrompt, openPrompt, transcription, transcriptionRequest, referenceText, assessmentRequest, assessment, partialAssessment, errors];
