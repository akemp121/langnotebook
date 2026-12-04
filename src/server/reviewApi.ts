import type { ReviewerInput } from '../speaking/combinedFeedback';

/** Reject unknown fields (especially audio) rather than forwarding arbitrary client data. */
export function reviewInput(value: unknown): ReviewerInput {
  const object = (v: unknown, keys: string[]): Record<string, unknown> => {
    if (!v || typeof v !== 'object' || Array.isArray(v) || Object.keys(v).some(k => !keys.includes(k))) throw Error();
    return v as Record<string, unknown>;
  };
  const text = (v: unknown, max = 4000): string => {
    if (typeof v !== 'string' || !v.trim() || v.length > max) throw Error();
    return v;
  };
  const root = object(value, ['nativeLanguage','context','transcription','confirmedReference','azure']);
  if (root.nativeLanguage !== 'English') throw Error();
  const context = object(root.context, ['targetLanguage','translation']);
  if (!['Spanish','Italian'].includes(context.targetLanguage as string)) throw Error();
  if (context.translation !== undefined) {
    const t = object(context.translation, ['english','pair']); text(t.english);
    if (t.pair !== undefined) {
      const p = object(t.pair, ['target','sourceUrl','targetUrl','attribution']);
      for (const key of ['target','sourceUrl','targetUrl','attribution']) text(p[key]);
    }
  }
  text(root.transcription); text(root.confirmedReference);
  const a = object(root.azure, ['provider','locale','referenceText','scores','words']);
  const locale = context.targetLanguage === 'Spanish' ? 'es-MX' : 'it-IT';
  if (a.provider !== 'azure-speech' || a.locale !== locale || a.referenceText !== root.confirmedReference) throw Error();
  const scores = (v: unknown, keys: string[]) => {
    const s = object(v, keys);
    for (const n of Object.values(s)) if (typeof n !== 'number' || !Number.isFinite(n) || n < 0 || n > 100) throw Error();
  };
  scores(a.scores, ['pronunciation','accuracy','fluency','completeness']);
  if (!Array.isArray(a.words) || a.words.length > 500) throw Error();
  const entry = (v: unknown, phoneme: boolean) => {
    const e = object(v, phoneme ? ['phoneme','accuracyScore','errorType'] : ['word','accuracyScore','errorType','phonemes']);
    if (!phoneme) text(e.word, 200);
    if (e.phoneme !== undefined) text(e.phoneme, 200);
    if (e.accuracyScore !== undefined) scores({score:e.accuracyScore}, ['score']);
    if (e.errorType !== undefined && !['None','Omission','Insertion','Mispronunciation'].includes(e.errorType as string)) throw Error();
    if (e.phonemes !== undefined) {
      if (!Array.isArray(e.phonemes) || e.phonemes.length > 100) throw Error();
      e.phonemes.forEach(p => entry(p, true));
    }
  };
  a.words.forEach(w => entry(w, false));
  return value as ReviewerInput;
}
