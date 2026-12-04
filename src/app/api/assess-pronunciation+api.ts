import {
  apiError,
  AzureNoAssessmentError,
  configuredAzureLocales,
  encodeBase64Utf8,
  parseAzureAssessment,
  parseMultipartAudio,
  rateLimitResponse,
  requiredFormText,
} from '../../server/speechApi';

import { azureInvalidResponse } from '../../server/azureDiagnostics';

const BCP_47_LOCALE = /^[a-z]{2,3}(?:-[A-Za-z0-9]{2,8})*$/;
const MAX_REFERENCE_LENGTH = 1_000;

export async function POST(request: Request): Promise<Response> {
  const parsed = await parseMultipartAudio(request);
  if (!parsed.ok) return parsed.response;

  const referenceText = requiredFormText(parsed.form, 'referenceText');
  if (!referenceText || !referenceText.trim() || referenceText.length > MAX_REFERENCE_LENGTH) {
    return apiError(400, 'invalid-reference', 'Confirm non-empty text of at most 1,000 characters.');
  }
  const locale = requiredFormText(parsed.form, 'locale');
  if (!locale || !BCP_47_LOCALE.test(locale) || !['es', 'it'].includes(locale.split('-')[0].toLowerCase())) {
    return apiError(400, 'unsupported-locale', 'Choose a configured Spanish or Italian assessment locale.');
  }
  const supportedLocales = configuredAzureLocales();
  if (supportedLocales.length === 0 || !supportedLocales.includes(locale)) {
    return apiError(400, 'unsupported-locale', 'This assessment locale is not configured.');
  }

  const key = process.env.AZURE_SPEECH_KEY?.trim();
  const region = process.env.AZURE_SPEECH_REGION?.trim();
  if (!key || !region || !/^[a-z0-9]+(?:[a-z0-9-]*[a-z0-9])?$/.test(region)) {
    return apiError(503, 'service-unavailable', 'Pronunciation assessment is not configured.', true);
  }
  const limited = rateLimitResponse();
  if (limited) return limited;

  const assessmentHeader = encodeBase64Utf8(JSON.stringify({
    ReferenceText: referenceText,
    GradingSystem: 'HundredMark',
    Granularity: 'Phoneme',
    EnableMiscue: 'True',
  }));
  const url = new URL(
    `https://${region}.stt.speech.microsoft.com/speech/recognition/conversation/cognitiveservices/v1`,
  );
  url.searchParams.set('language', locale);
  url.searchParams.set('format', 'detailed');

  let upstream: Response;
  try {
    upstream = await fetch(url, {
      method: 'POST',
      headers: {
        'Ocp-Apim-Subscription-Key': key,
        'Content-Type': 'audio/wav; codecs=audio/pcm; samplerate=16000',
        'Pronunciation-Assessment': assessmentHeader,
      },
      body: new Blob([parsed.audio.bytes.slice().buffer], { type: 'audio/wav' }),
      signal: AbortSignal.timeout(30_000),
    });
  } catch (error) {
    if (error instanceof Error && error.name === 'TimeoutError') {
      return apiError(502, 'timeout', 'Pronunciation assessment timed out. Try again.', true);
    }
    return apiError(502, 'network-failed', 'Pronunciation assessment could not connect. Try again.', true);
  }
  if (!upstream.ok) {
    return apiError(502, 'provider-failed', 'Pronunciation assessment could not finish. Try again.', true);
  }

  let payload: unknown;
  try {
    payload = await upstream.json();
  } catch {
    return azureInvalidResponse(upstream, undefined, new Error('json-decode-failed'));
  }
  try {
    const result = parseAzureAssessment(payload, locale, referenceText);
    return Response.json(result, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    if (error instanceof AzureNoAssessmentError) {
      return apiError(422, 'no-assessment', 'Azure could not produce an assessment. Try recording again; this is not a pronunciation result.', true);
    }
    return azureInvalidResponse(upstream, payload, error);
  }
}
