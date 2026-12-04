import type { AssessmentRequest, AzurePronunciationAssessment, CachedPcmWav, ConfirmedReferenceText, TranscriptionResult } from './speakingPracticeContract';

export const speakingWords = ['hola', 'casa', 'niño', 'está'] as const;
export type SpeakingWord = typeof speakingWords[number];
export type SpeakingAdapters = {
  transcribe(audio: CachedPcmWav): Promise<TranscriptionResult>;
  assess(request: AssessmentRequest): Promise<AzurePronunciationAssessment>;
};

/** Local attempt state. Generations discard responses after reset, replacement or unmount. */
export class SpeakingSession {
  audio?: CachedPcmWav;
  transcription?: TranscriptionResult;
  reference = '';
  result?: AzurePronunciationAssessment;
  error?: string;
  busy = false;
  index = 0;
  complete = false;
  word: SpeakingWord = 'hola';
  private generation = 0;
  constructor(private adapters: SpeakingAdapters, readonly locale: string) {}
  reset() {
    this.generation++; this.audio = undefined; this.transcription = undefined;
    this.reference = ''; this.result = undefined; this.error = undefined; this.busy = false;
  }
  edit(text: string) { this.reference = text; this.result = undefined; this.error = undefined; }
  async transcribe(audio: CachedPcmWav) {
    this.reset(); this.audio = audio;
    await this.run(async () => {
      const text = await this.adapters.transcribe(audio);
      return () => { this.transcription = Object.freeze({ text: text.text }); this.reference = text.text; };
    });
  }
  async check() {
    if (!this.audio || !this.reference.trim() || this.reference.length > 1000 || !this.locale) {
      this.error = 'Confirm non-empty text (up to 1,000 characters) and a configured locale.'; return;
    }
    const request = { audio: this.audio, referenceText: this.reference.trim() as ConfirmedReferenceText, locale: this.locale };
    this.result = undefined;
    await this.run(async () => { const result = await this.adapters.assess(request); return () => { this.result = result; }; });
  }
  private async run(work: () => Promise<() => void>) {
    const generation = ++this.generation; this.busy = true; this.error = undefined;
    try { const commit = await work(); if (generation === this.generation) commit(); }
    catch { if (generation === this.generation) this.error = 'The service could not finish. This is not a pronunciation result. Try again.'; }
    finally { if (generation === this.generation) this.busy = false; }
  }
  next() { this.reset(); if (this.index < 3) this.word = speakingWords[++this.index]; else this.complete = true; }
  repeat(word: SpeakingWord) { this.reset(); this.word = word; }
}
