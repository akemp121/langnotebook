import type { SpeakingAdapters } from './speakingSession';
import { recordingBlob } from './speakingUpload';

async function post(path: string, audio: { uri: string }, fields: Record<string, string>) {
  const form = new FormData();
  form.append('audio', await recordingBlob(audio.uri), 'recording.wav');
  for (const [key, value] of Object.entries(fields)) form.append(key, value);
  let response: Response;
  try { response = await fetch(path, { method: 'POST', body: form, signal: AbortSignal.timeout(45000) }); }
  catch { throw new Error('Upload failed or timed out. Check connection to the app API server.'); }
  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    const code = payload?.error?.code;
    const safeCodes = ['service-unavailable', 'invalid-audio', 'invalid-reference', 'unsupported-locale', 'provider-failed', 'network-failed', 'timeout', 'invalid-response', 'rate-limited', 'no-assessment'];
    if (code === 'no-assessment') throw new Error('Azure could not produce an assessment. Try recording again; this is not a pronunciation result.');
    const diagnostic = process.env.NODE_ENV === 'development' && payload?.error?.diagnostic;
    const details = diagnostic ? ` Local Azure diagnostic: ${JSON.stringify(diagnostic)}` : '';
    throw new Error(`Speech request failed (${response.status}, ${safeCodes.includes(code) ? code : 'request-failed'}). Check server configuration or retry.${details}`);
  }
  return payload;
}
export function createSpeakingApi(language: 'es' | 'it'): SpeakingAdapters { return {
  async transcribe(audio) {
    const payload = await post('/api/transcribe', audio, { language });
    if (!payload || typeof payload.text !== 'string') throw new Error('Service returned an invalid transcript.');
    return { text: payload.text };
  },
  assess: request => post('/api/assess-pronunciation', request.audio, { referenceText: request.referenceText, locale: request.locale }),
}; }
export const speakingApi = createSpeakingApi('es');
