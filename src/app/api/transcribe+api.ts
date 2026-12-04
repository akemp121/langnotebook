import {
  apiError,
  parseMultipartAudio,
  rateLimitResponse,
  requiredFormText,
} from '../../server/speechApi';

export async function POST(request: Request): Promise<Response> {
  const parsed = await parseMultipartAudio(request);
  if (!parsed.ok) return parsed.response;

  const language = requiredFormText(parsed.form, 'language');
  if (language !== 'es' && language !== 'it') {
    return apiError(400, 'unsupported-language', 'Choose Spanish (es) or Italian (it).');
  }

  const apiKey = process.env.OPENAI_API_KEY?.trim();
  if (!apiKey) return apiError(503, 'service-unavailable', 'Transcription is not configured.', true);
  const limited = rateLimitResponse();
  if (limited) return limited;

  const upstreamForm = new FormData();
  upstreamForm.set('model', 'gpt-transcribe');
  upstreamForm.set('language', language);
  upstreamForm.set('response_format', 'json');
  upstreamForm.set(
    'file',
    new Blob([parsed.audio.bytes.slice().buffer], { type: 'audio/wav' }),
    parsed.audio.filename.endsWith('.wav') ? parsed.audio.filename : 'recording.wav',
  );

  let upstream: Response;
  try {
    upstream = await fetch('https://api.openai.com/v1/audio/transcriptions', {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}` },
      body: upstreamForm,
      signal: AbortSignal.timeout(30_000),
    });
  } catch (error) {
    if (error instanceof Error && error.name === 'TimeoutError') {
      return apiError(502, 'timeout', 'Transcription timed out. Try again.', true);
    }
    return apiError(502, 'network-failed', 'Transcription could not connect. Try again.', true);
  }
  if (!upstream.ok) {
    return apiError(502, 'provider-failed', 'Transcription could not finish. Try again.', true);
  }

  let result: unknown;
  try {
    result = await upstream.json();
  } catch {
    return apiError(502, 'invalid-response', 'Transcription returned an invalid response.', true);
  }
  if (typeof result !== 'object' || result === null || typeof (result as { text?: unknown }).text !== 'string') {
    return apiError(502, 'invalid-response', 'Transcription returned an invalid response.', true);
  }

  return Response.json({ text: (result as { text: string }).text }, { headers: { 'Cache-Control': 'no-store' } });
}
