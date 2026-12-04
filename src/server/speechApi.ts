import type {
  AzurePhonemeAssessment,
  AzurePronunciationAssessment,
  AzureWordAssessment,
} from '../lessons/spanish/speakingPracticeContract';

const MAX_AUDIO_BYTES = 1_930_000;
const MAX_AUDIO_SECONDS = 60;
const RATE_WINDOW_MS = 60_000;
const DEFAULT_MAX_REQUESTS_PER_MINUTE = 30;

let rateWindowStartedAt = Date.now();
let requestsInWindow = 0;

type MultipartFile = {
  readonly arrayBuffer: () => Promise<ArrayBuffer>;
  readonly size: number;
  readonly type: string;
  readonly name?: string;
};
type MultipartForm = { get(name: string): unknown };

export type AudioUpload = {
  readonly bytes: Uint8Array;
  readonly filename: string;
};

export function apiError(
  status: number,
  code: string,
  message: string,
  retryable = false,
): Response {
  return Response.json({ error: { code, message, retryable } }, { status, headers: { 'Cache-Control': 'no-store' } });
}

export function rateLimitResponse(): Response | undefined {
  const configured = Number.parseInt(process.env.SPEECH_API_MAX_REQUESTS_PER_MINUTE ?? '', 10);
  const limit = Number.isFinite(configured) && configured > 0
    ? Math.min(configured, 120)
    : DEFAULT_MAX_REQUESTS_PER_MINUTE;
  const now = Date.now();
  if (now - rateWindowStartedAt >= RATE_WINDOW_MS) {
    rateWindowStartedAt = now;
    requestsInWindow = 0;
  }
  if (requestsInWindow >= limit) {
    return apiError(429, 'rate-limited', 'Speech service is busy. Try again shortly.', true);
  }
  requestsInWindow += 1;
  return undefined;
}

export function resetRateLimitForTests(): void {
  rateWindowStartedAt = Date.now();
  requestsInWindow = 0;
}

function isFileLike(value: unknown): value is MultipartFile {
  return typeof value === 'object' && value !== null
    && 'arrayBuffer' in value && typeof value.arrayBuffer === 'function'
    && 'size' in value && typeof value.size === 'number'
    && 'type' in value && typeof value.type === 'string';
}

export async function parseMultipartAudio(request: Request): Promise<
  | { readonly ok: true; readonly audio: AudioUpload; readonly form: MultipartForm }
  | { readonly ok: false; readonly response: Response }
> {
  const contentLength = Number(request.headers.get('content-length'));
  if (Number.isFinite(contentLength) && contentLength > MAX_AUDIO_BYTES + 32_000) {
    return { ok: false, response: apiError(413, 'audio-too-large', 'Recording is too large.') };
  }
  if (!request.headers.get('content-type')?.toLowerCase().startsWith('multipart/form-data;')) {
    return { ok: false, response: apiError(400, 'invalid-request', 'Send a multipart WAV recording.') };
  }

  let form: MultipartForm;
  try {
    const reader = request.body?.getReader();
    if (!reader) throw new Error('Missing body');
    const chunks: Uint8Array<ArrayBuffer>[] = [];
    let size = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > MAX_AUDIO_BYTES + 32_000) {
        await reader.cancel();
        return { ok: false, response: apiError(413, 'audio-too-large', 'Recording is too large.') };
      }
      chunks.push(value.slice());
    }
    form = await new Response(new Blob(chunks), { headers: { 'Content-Type': request.headers.get('content-type')! } }).formData() as unknown as MultipartForm;
  } catch {
    return { ok: false, response: apiError(400, 'invalid-request', 'Recording request could not be read.') };
  }

  const entry = form.get('audio');
  if (!isFileLike(entry)) {
    return { ok: false, response: apiError(400, 'invalid-audio', 'A WAV recording is required.') };
  }
  if (entry.size > MAX_AUDIO_BYTES) {
    return { ok: false, response: apiError(413, 'audio-too-large', 'Recording is too large.') };
  }
  const mimeType = entry.type.toLowerCase();
  if (mimeType && !['audio/wav', 'audio/x-wav', 'application/octet-stream'].includes(mimeType)) {
    return { ok: false, response: apiError(415, 'invalid-audio', 'Recording must be a PCM WAV file.') };
  }

  let bytes: Uint8Array;
  try {
    bytes = new Uint8Array(await entry.arrayBuffer());
  } catch {
    return { ok: false, response: apiError(400, 'invalid-audio', 'WAV recording could not be read.') };
  }
  const wavError = validatePcmWav(bytes);
  if (wavError) return { ok: false, response: apiError(400, 'invalid-audio', wavError) };

  return { ok: true, form, audio: { bytes, filename: entry.name || 'recording.wav' } };
}

export function validatePcmWav(bytes: Uint8Array): string | undefined {
  if (bytes.byteLength < 44 || bytes.byteLength > MAX_AUDIO_BYTES) return 'WAV recording has an invalid size.';
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const readFourCC = (offset: number) => String.fromCharCode(
    bytes[offset], bytes[offset + 1], bytes[offset + 2], bytes[offset + 3],
  );
  if (readFourCC(0) !== 'RIFF' || readFourCC(8) !== 'WAVE' || view.getUint32(4, true) + 8 !== bytes.byteLength) {
    return 'Recording is not a valid RIFF/WAVE file.';
  }

  let format: { code: number; channels: number; sampleRate: number; byteRate: number; blockAlign: number; bits: number } | undefined;
  let dataLength = 0;
  let offset = 12;
  while (offset + 8 <= bytes.byteLength) {
    const chunkId = readFourCC(offset);
    const chunkLength = view.getUint32(offset + 4, true);
    const contentOffset = offset + 8;
    const contentEnd = contentOffset + chunkLength;
    if (contentEnd > bytes.byteLength) return 'WAV recording contains a truncated chunk.';
    if (chunkId === 'fmt ') {
      if (chunkLength < 16) return 'WAV format header is incomplete.';
      format = {
        code: view.getUint16(contentOffset, true),
        channels: view.getUint16(contentOffset + 2, true),
        sampleRate: view.getUint32(contentOffset + 4, true),
        byteRate: view.getUint32(contentOffset + 8, true),
        blockAlign: view.getUint16(contentOffset + 12, true),
        bits: view.getUint16(contentOffset + 14, true),
      };
    } else if (chunkId === 'data') {
      dataLength += chunkLength;
    }
    offset = contentEnd + (chunkLength & 1);
  }
  if (offset !== bytes.byteLength || !format || dataLength < 1) return 'WAV recording is missing format or audio data.';
  if (format.code !== 1 || format.channels !== 1 || format.sampleRate !== 16_000
    || format.bits !== 16 || format.blockAlign !== 2 || format.byteRate !== 32_000 || dataLength % 2 !== 0) {
    return 'Recording must be mono, 16 kHz, 16-bit PCM WAV.';
  }
  if (dataLength / format.byteRate > MAX_AUDIO_SECONDS) {
    return 'Recording must be 60 seconds or shorter.';
  }
  return undefined;
}

export function requiredFormText(form: MultipartForm, name: string): string | undefined {
  const value = form.get(name);
  return typeof value === 'string' ? value : undefined;
}

export function encodeBase64Utf8(value: string): string {
  const bytes = new TextEncoder().encode(value);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) binary += String.fromCharCode(bytes[i]);
  return btoa(binary);
}

type JsonRecord = Record<string, unknown>;

function isRecord(value: unknown): value is JsonRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function optionalScore(value: unknown, field: string): number | undefined {
  if (value === undefined) return undefined;
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0 || value > 100) {
    throw new Error(`Invalid ${field}`);
  }
  return value;
}

function errorType(value: unknown): 'None' | 'Omission' | 'Insertion' | 'Mispronunciation' | undefined {
  if (value === undefined) return undefined;
  if (value === 'None' || value === 'Omission' || value === 'Insertion' || value === 'Mispronunciation') return value;
  throw new Error('Invalid Azure error type');
}

function parsePhonemes(value: unknown): readonly AzurePhonemeAssessment[] | undefined {
  if (value === undefined) return undefined;
  if (!Array.isArray(value)) throw new Error('Invalid Azure phonemes');
  return value.map((item) => {
    if (!isRecord(item) || (item.Phoneme !== undefined && typeof item.Phoneme !== 'string')) throw new Error('Invalid Azure phoneme');
    // Spanish locales can return phoneme scores without named phoneme labels.
    const phoneme = typeof item.Phoneme === 'string' ? item.Phoneme.trim() : '';
    const accuracyScore = optionalScore(item.AccuracyScore, 'phoneme accuracy score');
    const parsedErrorType = errorType(item.ErrorType);
    return {
      ...(phoneme ? { phoneme } : {}),
      ...(accuracyScore === undefined ? {} : { accuracyScore }),
      ...(parsedErrorType === undefined ? {} : { errorType: parsedErrorType }),
    };
  });
}

export class AzureNoAssessmentError extends Error {
  constructor() { super('Azure returned no assessment'); }
}

export function parseAzureAssessment(
  value: unknown,
  locale: string,
  referenceText: string,
): AzurePronunciationAssessment {
  if (isRecord(value) && ['NoMatch', 'InitialSilenceTimeout', 'BabbleTimeout', 'Error', 'EndOfDictation'].includes(value.RecognitionStatus as string)) {
    throw new AzureNoAssessmentError();
  }
  if (!isRecord(value) || value.RecognitionStatus !== 'Success' || !Array.isArray(value.NBest) || !isRecord(value.NBest[0])) {
    throw new Error('Invalid Azure detailed response');
  }
  const best = value.NBest[0];
  // Short-audio REST returns scores directly on each hypothesis/word/phoneme.
  const overall = best;

  const pronunciation = optionalScore(overall.PronScore, 'pronunciation score');
  const accuracy = optionalScore(overall.AccuracyScore, 'accuracy score');
  const fluency = optionalScore(overall.FluencyScore, 'fluency score');
  const completeness = optionalScore(overall.CompletenessScore, 'completeness score');
  const scores: AzurePronunciationAssessment['scores'] = {
    ...(pronunciation === undefined ? {} : { pronunciation }),
    ...(accuracy === undefined ? {} : { accuracy }),
    ...(fluency === undefined ? {} : { fluency }),
    ...(completeness === undefined ? {} : { completeness }),
  };

  const rawWords = best.Words === undefined ? [] : best.Words;
  if (!Array.isArray(rawWords)) throw new Error('Invalid Azure words');
  const words: AzureWordAssessment[] = rawWords.map((item) => {
    if (!isRecord(item) || typeof item.Word !== 'string' || !item.Word) throw new Error('Invalid Azure word');
    const wordAssessment = item;
    const accuracyScore = optionalScore(wordAssessment.AccuracyScore, 'word accuracy score');
    const parsedErrorType = errorType(wordAssessment.ErrorType);
    const phonemes = parsePhonemes(item.Phonemes);
    return {
      word: item.Word,
      ...(accuracyScore === undefined ? {} : { accuracyScore }),
      ...(parsedErrorType === undefined ? {} : { errorType: parsedErrorType }),
      ...(phonemes === undefined ? {} : { phonemes }),
    };
  });

  return { provider: 'azure-speech', locale, referenceText, scores, words };
}

export function configuredAzureLocales(): readonly string[] {
  return (process.env.AZURE_SPEECH_SUPPORTED_LOCALES ?? '')
    .split(',')
    .map((locale) => locale.trim())
    .filter(Boolean);
}
