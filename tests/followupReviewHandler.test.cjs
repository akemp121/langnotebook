const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const ts = require('typescript');
function load(file, imports = {}) {
  const module = { exports: {} };
  const code = ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText;
  new Function('require', 'exports', code)(id => imports[id] ?? require(id), module.exports);
  return module.exports;
}
const { reviewHandler } = load('src/server/reviewHandler.ts', {
  '../speaking/combinedFeedback': load('src/speaking/combinedFeedback.ts'),
  './reviewApi': load('src/server/reviewApi.ts'),
  './speechApi': {
    rateLimitResponse: () => null,
    configuredAzureLocales: () => ['it-IT'],
    apiError: (status, code, message) => Response.json({ error: { code, message } }, { status }),
  },
});
const attempt = {
  nativeLanguage: 'English', context: { targetLanguage: 'Italian' }, transcription: 'Ciao', confirmedReference: 'Ciao',
  azure: { provider: 'azure-speech', locale: 'it-IT', referenceText: 'Ciao', scores: {}, words: [] },
};
const payload = () => ({ attempt, summary: 'Good job!', question: 'Why?', messages: Array.from({ length: 20 }, (_, i) => ({ question: `Question ${i}`, answer: `Answer ${i}` })) });
const request = body => new Request('https://app.example/api/followup-speaking', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

test('follow-up validation accepts over twelve turns without dropping history and retains size/field limits', async () => {
  const savedKey = process.env.OPENAI_API_KEY; const savedFetch = global.fetch;
  let calls = 0; let sent;
  try {
    process.env.OPENAI_API_KEY = 'test-key';
    global.fetch = async (_url, options) => {
      calls++; sent = JSON.parse(JSON.parse(options.body).input);
      return Response.json({ status: 'completed', output: [{ type: 'message', content: [{ type: 'output_text', text: JSON.stringify({ prose: 'Answer', misunderstanding: false }) }] }] });
    };
    const valid = payload();
    const response = await reviewHandler(request(valid), true);
    assert.equal(response.status, 200);
    assert.deepEqual(sent.conversation.messages, valid.messages);
    assert.deepEqual(sent.attempt, attempt);
    assert.equal(calls, 1);
    const invalid = [
      { ...valid, question: 'x'.repeat(2001) },
      { ...valid, summary: 'x'.repeat(6001) },
      { ...valid, messages: {} },
      { ...valid, messages: [{ question: ' ', answer: 'Answer' }] },
      { ...valid, messages: [{ question: 'x'.repeat(2001), answer: 'Answer' }] },
      { ...valid, messages: [{ question: 'Question', answer: 'x'.repeat(6001) }] },
      { ...valid, messages: [{ question: 'Question', answer: ' ' }] },
      { ...valid, messages: [{ question: 'Question', answer: 'Answer', audio: 'forbidden' }] },
      { ...valid, attempt: { ...attempt, audio: 'forbidden' } },
    ];
    for (const body of invalid) {
      const rejected = await reviewHandler(request(body), true);
      assert.equal(rejected.status, 400);
      assert.equal(calls, 1, 'invalid fields must never reach the provider');
    }
    // Each field is valid, but aggregate UTF-8 bytes exceed the streamed request limit.
    const oversized = { ...valid, messages: Array.from({ length: 5 }, () => ({ question: 'Question', answer: '語'.repeat(6000) })) };
    const tooLarge = await reviewHandler(request(oversized), true);
    assert.equal(tooLarge.status, 413);
    assert.equal((await tooLarge.json()).error.code, 'request-too-large');
    assert.equal(calls, 1);
  } finally {
    global.fetch = savedFetch;
    if (savedKey === undefined) delete process.env.OPENAI_API_KEY; else process.env.OPENAI_API_KEY = savedKey;
  }
});
