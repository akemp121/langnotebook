// Development-only structural metadata. Never serialize arbitrary upstream values or error messages.
const checks = new Set([
  'json-decode-failed', 'Invalid Azure detailed response', 'Invalid Azure overall assessment',
  'Invalid pronunciation score', 'Invalid accuracy score', 'Invalid fluency score', 'Invalid completeness score',
  'Invalid Azure words', 'Invalid Azure word', 'Invalid Azure word assessment', 'Invalid word accuracy score',
  'Invalid Azure error type', 'Invalid Azure phonemes', 'Invalid Azure phoneme',
  'Invalid Azure phoneme assessment', 'Invalid phoneme accuracy score',
]);
const knownKeys = ['RecognitionStatus', 'NBest', 'Offset', 'Duration', 'DisplayText', 'SNR'];
const statuses = ['Success', 'NoMatch', 'InitialSilenceTimeout', 'BabbleTimeout', 'Error', 'EndOfDictation'];

export function azureInvalidResponse(upstream: Response, payload: unknown, error: unknown): Response {
  const record = typeof payload === 'object' && payload !== null && !Array.isArray(payload)
    ? payload as Record<string, unknown> : undefined;
  const diagnostic = process.env.NODE_ENV === 'development' && process.env.SPEECH_API_DIAGNOSTICS === '1'
    ? {
      azureHttpStatus: upstream.status,
      contentType: ['application/json', 'text/plain', 'text/html'].find(type => upstream.headers.get('content-type')?.split(';')[0].trim().toLowerCase() === type) ?? 'other-or-missing',
      recognitionStatus: typeof record?.RecognitionStatus === 'string' && statuses.includes(record.RecognitionStatus) ? record.RecognitionStatus : 'unknown-or-missing',
      topLevelKeys: record ? knownKeys.filter(key => Object.hasOwn(record, key)) : [],
      hasOtherTopLevelKeys: record ? Object.keys(record).some(key => !knownKeys.includes(key)) : false,
      nBestPresent: record ? Object.hasOwn(record, 'NBest') : false,
      nBestIsArray: Array.isArray(record?.NBest),
      nBestCount: Array.isArray(record?.NBest) ? record.NBest.length : null,
      failedCheck: error instanceof Error && checks.has(error.message) ? error.message : 'unknown-validation-failure',
    } : undefined;
  return Response.json({ error: {
    code: 'invalid-response', message: 'Pronunciation assessment returned an invalid response.', retryable: true,
    ...(diagnostic ? { diagnostic } : {}),
  } }, { status: 502, headers: { 'Cache-Control': 'no-store' } });
}
