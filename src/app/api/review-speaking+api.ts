import { REVIEW_POLICY } from '../../speaking/combinedFeedback';
import { reviewInput } from '../../server/reviewApi';
import { apiError, configuredAzureLocales, rateLimitResponse } from '../../server/speechApi';

export async function POST(request: Request): Promise<Response> {
  const limited = rateLimitResponse();
  if (limited) return limited;
  let input;
  try {
    if (!request.headers.get('content-type')?.startsWith('application/json')) throw Error();
    // Count actual streamed bytes, including requests without Content-Length.
    const reader = request.body?.getReader();
    if (!reader) throw Error();
    let body = ''; let size = 0; const decoder = new TextDecoder();
    while (true) {
      const { done, value } = await reader.read(); if (done) break;
      size += value.byteLength;
      if (size > 64_000) { await reader.cancel(); return apiError(413,'request-too-large','Review context is too large.'); }
      body += decoder.decode(value, { stream: true });
    }
    input = reviewInput(JSON.parse(body + decoder.decode()));
    if (!configuredAzureLocales().includes(input.azure.locale)) throw Error();
  } catch { return apiError(400,'invalid-request','Send valid text-only review context.'); }
  const key = process.env.OPENAI_API_KEY?.trim();
  if (!key) return apiError(503,'service-unavailable','Language review is not configured.',true);
  try {
    const response = await fetch('https://api.openai.com/v1/responses', {
      method: 'POST', headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(60_000),
      body: JSON.stringify({ model: 'gpt-6-luna', reasoning: { effort: 'medium' }, store: false,
        max_output_tokens: 2000, instructions: REVIEW_POLICY, input: JSON.stringify(input),
        text: { format: { type: 'json_schema', name: 'speaking_review', strict: true, schema: {
          type: 'object', additionalProperties: false, required: ['prose','misunderstanding'],
          properties: { prose: { type: 'string' }, misunderstanding: { type: 'boolean' } },
        } } },
      }),
    });
    if (!response.ok) return apiError(502,'provider-failed','Language review service failed.',true);
    const payload = await response.json();
    if (payload.status !== 'completed') throw Error();
    const parts = payload.output?.filter((o: { type: string }) => o.type === 'message').flatMap((o: { content: unknown[] }) => o.content);
    if (!Array.isArray(parts) || parts.length !== 1 || parts[0].type !== 'output_text') throw Error();
    const review = JSON.parse(parts[0].text);
    if (typeof review.prose !== 'string' || !review.prose.trim() || review.prose.length > 6000 || typeof review.misunderstanding !== 'boolean' || Object.keys(review).some(k => !['prose','misunderstanding'].includes(k))) throw Error();
    if (!review.misunderstanding && input.context.translation?.pair && review.prose.toLowerCase().includes(input.context.translation.pair.target.toLowerCase())) throw Error();
    return Response.json(review, { headers: { 'Cache-Control': 'no-store' } });
  } catch { return apiError(502,'invalid-response','Language review service failed. Please retry.',true); }
}
