/** A lesson-supplied set of review principles; at least one criterion is required. */
export type NonEmptyReadonlyArray<T> = readonly [T, ...T[]];

/**
 * The evaluator configuration supports target matching for known items and
 * principle-based coaching for open responses without an exact expected text.
 */
export type SpeechPracticePrompt =
  | {
      readonly kind: 'fixed-target';
      readonly target: string;
      readonly languageTag: string;
      readonly coachingCriteria: NonEmptyReadonlyArray<string>;
    }
  | {
      readonly kind: 'open-response';
      readonly prompt: string;
      readonly languageTag: string;
      readonly coachingCriteria: NonEmptyReadonlyArray<string>;
    };

/** Recognition is about the transcript, not the quality or correctness of speech. */
export type FixedTargetRecognition =
  | { readonly status: 'recognized'; readonly transcript: string }
  | { readonly status: 'mismatched'; readonly transcript: string }
  | { readonly status: 'uncertain'; readonly transcript?: string };

/** Open responses have no single target against which to classify a mismatch. */
export type OpenResponseRecognition =
  | { readonly status: 'transcribed'; readonly transcript: string }
  | { readonly status: 'uncertain'; readonly transcript?: string };

/**
 * Qualitative audio-grounded coaching only. No score or phoneme diagnosis is
 * represented. A possible variety is optional and must be tentative and based
 * on sufficient speech; it must not be inferred from one isolated word.
 */
export type PronunciationFeedback =
  | {
      readonly status: 'available';
      readonly suggestions: NonEmptyReadonlyArray<string>;
      readonly possibleVariety?: string;
    }
  | { readonly status: 'uncertain'; readonly message: string };

export type SpeechPracticeErrorCode =
  | 'permission-denied'
  | 'recording-failed'
  | 'upload-failed'
  | 'network-failed'
  | 'service-unavailable'
  | 'timeout'
  | 'invalid-response';

/**
 * Adapter output keeps recognition (A) distinct from audio review (B).
 * A target mismatch is not a pronunciation judgment. Operational failures are
 * separate from uncertain speech and must never count as learner errors.
 */
export type SpeechPracticeReviewResult =
  | {
      readonly status: 'reviewed';
      readonly promptKind: 'fixed-target';
      readonly recognition: FixedTargetRecognition;
      readonly pronunciationFeedback: PronunciationFeedback;
    }
  | {
      readonly status: 'reviewed';
      readonly promptKind: 'open-response';
      readonly recognition: OpenResponseRecognition;
      readonly pronunciationFeedback: PronunciationFeedback;
    }
  | {
      readonly status: 'operational-error';
      readonly code: SpeechPracticeErrorCode;
      readonly retryable: boolean;
    };

/**
 * A learner-edited transcript check is explicitly text-only and cannot alter
 * or upgrade the recognition or pronunciation review of the original audio.
 */
export type EditedTranscriptCheck = {
  readonly source: 'edited-text';
  readonly status: 'matches-target' | 'differs-from-target';
  readonly transcript: string;
  readonly target: string;
};
