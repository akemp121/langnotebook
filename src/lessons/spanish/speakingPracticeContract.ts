/** Lesson configuration supports fixed targets and open prompts without a reference sentence. */
export type SpeechPracticePrompt =
  | {
      readonly kind: 'fixed-target';
      readonly target: string;
      /** BCP-47 locale configured for assessment (for example, es-ES). */
      readonly locale: string;
    }
  | OpenResponsePrompt;

/** Open prompts intentionally have no target/reference sentence requirement. */
export type OpenResponsePrompt = {
  readonly kind: 'open-response';
  readonly prompt: string;
  readonly locale: string;
};

/** One canonical recording retained locally for both provider requests. */
export type CachedPcmWav = {
  readonly uri: string;
  readonly mimeType: 'audio/wav';
  readonly sampleRateHz: 16_000;
  readonly channels: 1;
  readonly bitsPerSample: 16;
};

/** OpenAI transcription request uses the ISO-639-1 language hint, not Azure locale. */
export type TranscriptionRequest = {
  readonly audio: CachedPcmWav;
  readonly language: 'es' | 'it';
};

/** Provider result is kept immutable and separate from the editable reference. */
export type TranscriptionResult = {
  readonly text: string;
};

declare const confirmedReferenceText: unique symbol;
/** Non-empty reference that passed client/server validation before assessment. */
export type ConfirmedReferenceText = string & { readonly [confirmedReferenceText]: true };

export type ConfirmedTranscript = {
  readonly transcription: TranscriptionResult;
  /** Learner-confirmed, validated text used only as Azure ReferenceText. */
  readonly referenceText: ConfirmedReferenceText;
};

export type AssessmentRequest = {
  readonly audio: CachedPcmWav;
  readonly referenceText: ConfirmedReferenceText;
  /** BCP-47 locale supported by the configured Azure Speech resource. */
  readonly locale: string;
};

export type AzureErrorType = 'None' | 'Omission' | 'Insertion' | 'Mispronunciation';

/** Azure score values are estimates on its HundredMark scale (0–100). */
export type HundredMarkScore = number;

export type AzurePhonemeAssessment = {
  /** Some locales (including Spanish) provide scores without phoneme names. */
  readonly phoneme?: string;
  readonly accuracyScore?: HundredMarkScore;
  readonly errorType?: AzureErrorType;
};

export type AzureWordAssessment = {
  readonly word: string;
  readonly accuracyScore?: HundredMarkScore;
  readonly errorType?: AzureErrorType;
  readonly phonemes?: readonly AzurePhonemeAssessment[];
};

/** Strictly parsed, safe subset of Azure detailed Pronunciation Assessment output. */
export type AzurePronunciationAssessment = {
  readonly provider: 'azure-speech';
  readonly locale: string;
  readonly referenceText: string;
  readonly scores: {
    readonly pronunciation?: HundredMarkScore;
    readonly accuracy?: HundredMarkScore;
    readonly fluency?: HundredMarkScore;
    readonly completeness?: HundredMarkScore;
  };
  readonly words: readonly AzureWordAssessment[];
};

export type SpeechPracticeStage = 'capture' | 'validation' | 'transcription' | 'assessment';
export type SpeechPracticeErrorCode =
  | 'permission-denied'
  | 'recording-failed'
  | 'cancelled'
  | 'invalid-audio'
  | 'invalid-reference'
  | 'unsupported-locale'
  | 'network-failed'
  | 'provider-failed'
  | 'timeout'
  | 'invalid-response'
  | 'no-assessment';

/** Safe operational failure; provider payloads/credentials are never client data. */
export type SpeechPracticeError = {
  readonly stage: SpeechPracticeStage;
  readonly code: SpeechPracticeErrorCode;
  readonly retryable: boolean;
};

/**
 * Local attempt lifecycle. The cached file survives both requests and text edits;
 * retry, cancel, finish, or unmount transitions to `ready` and releases it.
 */
export type SpeechAttemptState =
  | { readonly stage: 'ready' }
  | { readonly stage: 'recording' }
  | { readonly stage: 'transcribing'; readonly audio: CachedPcmWav }
  | {
      readonly stage: 'confirming-reference';
      readonly audio: CachedPcmWav;
      readonly transcription: TranscriptionResult;
      readonly referenceText: string;
    }
  | {
      readonly stage: 'assessing';
      readonly audio: CachedPcmWav;
      readonly transcription: TranscriptionResult;
      readonly referenceText: ConfirmedReferenceText;
    }
  | {
      readonly stage: 'assessment-ready';
      readonly transcription: TranscriptionResult;
      readonly referenceText: ConfirmedReferenceText;
      readonly assessment: AzurePronunciationAssessment;
    }
  | { readonly stage: 'failed'; readonly error: SpeechPracticeError };
