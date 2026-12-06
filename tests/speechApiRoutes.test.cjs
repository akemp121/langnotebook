const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const ts = require('typescript');
const { runInThisContext } = require('node:vm');

const root = path.resolve(__dirname, '..');
const moduleCache = new Map();

function loadTypeScript(filePath) {
  const absolutePath = path.resolve(filePath);
  if (moduleCache.has(absolutePath)) return moduleCache.get(absolutePath).exports;
  const source = ts.transpileModule(fs.readFileSync(absolutePath, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const loaded = { exports: {} };
  moduleCache.set(absolutePath, loaded);
  const localRequire = (id) => id.startsWith('.')
    ? loadTypeScript(path.resolve(path.dirname(absolutePath), `${id}.ts`))
    : require(id);
  runInThisContext(`(function(require,module,exports){${source}\n})`, { filename: absolutePath })(
    localRequire, loaded, loaded.exports,
  );
  return loaded.exports;
}

function resetModuleCache() {
  moduleCache.clear();
}

function pcmWav({ sampleRate = 16_000, channels = 1, bits = 16, seconds = 0.1 } = {}) {
  const bytesPerSample = bits / 8;
  const dataSize = sampleRate * channels * bytesPerSample * seconds;
  const buffer = Buffer.alloc(44 + dataSize);
  buffer.write('RIFF', 0);
  buffer.writeUInt32LE(buffer.length - 8, 4);
  buffer.write('WAVE', 8);
  buffer.write('fmt ', 12);
  buffer.writeUInt32LE(16, 16);
  buffer.writeUInt16LE(1, 20);
  buffer.writeUInt16LE(channels, 22);
  buffer.writeUInt32LE(sampleRate, 24);
  buffer.writeUInt32LE(sampleRate * channels * bytesPerSample, 28);
  buffer.writeUInt16LE(channels * bytesPerSample, 32);
  buffer.writeUInt16LE(bits, 34);
  buffer.write('data', 36);
  buffer.writeUInt32LE(dataSize, 40);
  return buffer;
}

function multipartRequest(fields) {
  const form = new FormData();
  form.set('audio', new File([fields.audio ?? pcmWav()], 'attempt.wav', { type: 'audio/wav' }));
  if ('language' in fields) form.set('language', fields.language);
  if ('locale' in fields) form.set('locale', fields.locale);
  if ('referenceText' in fields) form.set('referenceText', fields.referenceText);
  return new Request('https://app.example/api', { method: 'POST', body: form });
}

function configuredEnv(overrides = {}) {
  Object.assign(process.env, {
    OPENAI_API_KEY: 'test-openai-secret',
    AZURE_SPEECH_KEY: 'test-azure-secret',
    AZURE_SPEECH_REGION: 'westus2',
    AZURE_SPEECH_SUPPORTED_LOCALES: 'es-ES,es-MX',
    ...overrides,
  });
}

function saveEnv(names) {
  return Object.fromEntries(names.map((name) => [name, process.env[name]]));
}

function restoreEnv(saved) {
  for (const [name, value] of Object.entries(saved)) {
    if (value === undefined) delete process.env[name];
    else process.env[name] = value;
  }
}

const envNames = [
  'OPENAI_API_KEY', 'AZURE_SPEECH_KEY', 'AZURE_SPEECH_REGION',
  'AZURE_SPEECH_SUPPORTED_LOCALES', 'SPEECH_API_MAX_REQUESTS_PER_MINUTE',
  'NODE_ENV', 'SPEECH_API_DIAGNOSTICS',
];

test('Expo config enables server output and requires HTTPS native origin for production', () => {
  const saved = saveEnv(['EXPO_PUBLIC_API_ORIGIN', 'EAS_BUILD_PROFILE', 'NODE_ENV', 'ANDROID_PACKAGE']);
  try {
    process.env.NODE_ENV = 'development';
    delete process.env.EAS_BUILD_PROFILE;
    delete process.env.EXPO_PUBLIC_API_ORIGIN;
    delete process.env.ANDROID_PACKAGE;
    const readAppConfig = () => {
      const configPath = require.resolve(path.join(root, 'app.config.js'));
      delete require.cache[configPath];
      return require(configPath)();
    };
    const development = readAppConfig();
    assert.equal(development.web.output, 'server');
    assert.equal(development.android.package, 'com.langnotebook.app');
    assert.equal(development.plugins[0], 'expo-router');
    process.env.ANDROID_PACKAGE = 'org.example.langnotebook';
    assert.equal(readAppConfig().android.package, 'org.example.langnotebook');
    delete process.env.ANDROID_PACKAGE;

    process.env.EXPO_PUBLIC_API_ORIGIN = 'https://api.example.test';
    const release = readAppConfig();
    assert.deepEqual(release.plugins[0], ['expo-router', { origin: 'https://api.example.test' }]);
    assert.throws(() => {
      process.env.EXPO_PUBLIC_API_ORIGIN = 'http://insecure.example.test';
      readAppConfig();
    }, /must be an HTTPS origin/);

    process.env.EXPO_PUBLIC_API_ORIGIN = '';
    process.env.NODE_ENV = 'production';
    assert.throws(() => readAppConfig(), /production builds/);
  } finally {
    restoreEnv(saved);
  }
});

test('transcribe forwards multipart PCM WAV and Spanish hint, returning only { text }', async () => {
  const saved = saveEnv(envNames);
  const originalFetch = global.fetch;
  configuredEnv();
  resetModuleCache();
  let upstream;
  global.fetch = async (url, options) => {
    upstream = { url, options };
    return Response.json({ text: 'Está.' });
  };
  try {
    const { POST } = loadTypeScript(path.join(root, 'src/app/api/transcribe+api.ts'));
    const response = await POST(multipartRequest({ language: 'es' }));
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { text: 'Está.' });
    assert.equal(upstream.url, 'https://api.openai.com/v1/audio/transcriptions');
    assert.equal(upstream.options.headers.Authorization, 'Bearer test-openai-secret');
    const sent = upstream.options.body;
    assert.equal(sent.get('model'), 'gpt-transcribe');
    assert.equal(sent.get('language'), 'es');
    assert.equal(sent.get('response_format'), 'json');
    assert.equal(sent.get('file').type, 'audio/wav');
  } finally {
    global.fetch = originalFetch;
    restoreEnv(saved);
    resetModuleCache();
  }
});

test('transcribe rejects malformed/non-Spanish WAV requests without contacting OpenAI', async () => {
  const saved = saveEnv(envNames);
  const originalFetch = global.fetch;
  configuredEnv();
  resetModuleCache();
  let calls = 0;
  global.fetch = async () => { calls += 1; throw new Error('must not call provider'); };
  try {
    const { POST } = loadTypeScript(path.join(root, 'src/app/api/transcribe+api.ts'));
    const malformed = await POST(multipartRequest({ language: 'es', audio: Buffer.from('not wav') }));
    assert.equal(malformed.status, 400);
    assert.equal((await malformed.json()).error.code, 'invalid-audio');
    const unsupportedLanguage = await POST(multipartRequest({ language: 'en' }));
    assert.equal(unsupportedLanguage.status, 400);
    assert.equal((await unsupportedLanguage.json()).error.code, 'unsupported-language');
    assert.equal(calls, 0);
  } finally {
    global.fetch = originalFetch;
    restoreEnv(saved);
    resetModuleCache();
  }
});

test('Italian transcription forwards hint and accepts a full 60-second clip', async () => {
  resetModuleCache(); configuredEnv();
  const original = global.fetch;
  global.fetch = async (url, options) => {
    assert.equal(options.body.get('language'), 'it');
    return Response.json({ text: 'Buongiorno' });
  };
  try {
    const { POST } = loadTypeScript(path.join(root, 'src/app/api/transcribe+api.ts'));
    const response = await POST(multipartRequest({ language: 'it', audio: pcmWav({ seconds: 60 }) }));
    assert.equal(response.status, 200);
    assert.equal(response.headers.get('cache-control'), 'no-store');
  } finally { global.fetch = original; }
});

test('review forwards approved text only with bounded model settings and safe failures', async () => {
  resetModuleCache(); configuredEnv({ AZURE_SPEECH_SUPPORTED_LOCALES: 'it-IT' });
  const original = global.fetch;
  const input = { nativeLanguage: 'English', context: { targetLanguage: 'Italian' }, transcription: 'Ciao', confirmedReference: 'Ciao', azure: { provider: 'azure-speech', locale: 'it-IT', referenceText: 'Ciao', scores: { accuracy: 90 }, words: [{ word: 'Ciao', accuracyScore: 90 }] } };
  let calls=0;
  global.fetch = async (url, options) => {
    calls++; assert.equal(url, 'https://api.openai.com/v1/responses');
    const body=JSON.parse(options.body); assert.equal(body.model,'gpt-6-luna'); assert.equal(body.reasoning.effort,'medium'); assert.equal(body.store,false); assert.equal(body.max_output_tokens,2000); assert.deepEqual(JSON.parse(body.input),input);
    return Response.json({ status:'completed', output:[{type:'message',content:[{type:'output_text',text:JSON.stringify({prose:'Good job!',misunderstanding:false})}]}] });
  };
  const req = body => new Request('https://app.example/api/review-speaking', {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
  try {
    const { POST } = loadTypeScript(path.join(root,'src/app/api/review-speaking+api.ts'));
    assert.equal((await POST(req(input))).status,200);
    assert.equal((await POST(req({...input,audio:'private.wav'}))).status,400);
    assert.equal((await POST(req({...input,transcription:'x'.repeat(65000)}))).status,413);
    assert.equal(calls,1);
    global.fetch=async()=>{throw Error('secret');};
    const failed=await POST(req(input)); assert.equal(failed.status,502); assert.equal((await failed.text()).includes('secret'),false);
  } finally { global.fetch=original; }
});

test('follow-up route accepts long conversations and forwards current attempt text only', async () => {
  const saved = saveEnv(envNames);
  resetModuleCache(); configuredEnv({ AZURE_SPEECH_SUPPORTED_LOCALES: 'it-IT' });
  const original=global.fetch; let calls=0;
  const body={ attempt:{nativeLanguage:'English',context:{targetLanguage:'Italian'},transcription:'Ciao',confirmedReference:'Ciao',azure:{provider:'azure-speech',locale:'it-IT',referenceText:'Ciao',scores:{},words:[]}},summary:'Good job!',messages:[{question:'Why?',answer:'It works.'}],question:'How?'};
  global.fetch=async(url,options)=>{calls++;const sent=JSON.parse(options.body);assert.equal(sent.store,false);assert.deepEqual(JSON.parse(sent.input).conversation.messages,body.messages);return Response.json({status:'completed',output:[{type:'message',content:[{type:'output_text',text:JSON.stringify({prose:'Use a greeting.',misunderstanding:false})}]}]});};
  const req=b=>new Request('https://app.example/api/followup-speaking',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(b)});
  try {
    const {POST}=loadTypeScript(path.join(root,'src/app/api/followup-speaking+api.ts'));
    assert.equal((await POST(req(body))).status,200);
    body.messages = Array(20).fill(body.messages[0]);
    assert.equal((await POST(req(body))).status,200);
    assert.equal((await POST(req({...body,messages:[{...body.messages[0],audio:'private.wav'}]}))).status,400);
    assert.equal((await POST(req({...body,attempt:{...body.attempt,audio:'private.wav'}}))).status,400);
    assert.equal(calls,2);
  } finally {global.fetch=original;restoreEnv(saved);resetModuleCache();}
});

test('audio duration validation rejects clips beyond the short-audio cap before calling providers', async () => {
  const saved = saveEnv(envNames);
  const originalFetch = global.fetch;
  configuredEnv();
  resetModuleCache();
  let calls = 0;
  global.fetch = async () => { calls += 1; return Response.json({ text: 'hola' }); };
  try {
    const { POST } = loadTypeScript(path.join(root, 'src/app/api/transcribe+api.ts'));
    const response = await POST(multipartRequest({ language: 'es', audio: pcmWav({ seconds: 60.01 }) }));
    assert.equal(response.status, 400);
    assert.equal((await response.json()).error.code, 'invalid-audio');
    assert.equal(calls, 0);
  } finally {
    global.fetch = originalFetch;
    restoreEnv(saved);
    resetModuleCache();
  }
});

test('per-instance request budget stops provider calls after configured limit', async () => {
  const saved = saveEnv(envNames);
  const originalFetch = global.fetch;
  configuredEnv({ SPEECH_API_MAX_REQUESTS_PER_MINUTE: '1' });
  resetModuleCache();
  let calls = 0;
  global.fetch = async () => { calls += 1; return Response.json({ text: 'hola' }); };
  try {
    const { POST } = loadTypeScript(path.join(root, 'src/app/api/transcribe+api.ts'));
    assert.equal((await POST(multipartRequest({ language: 'es' }))).status, 200);
    const limited = await POST(multipartRequest({ language: 'es' }));
    assert.equal(limited.status, 429);
    assert.equal((await limited.json()).error.code, 'rate-limited');
    assert.equal(calls, 1);
  } finally {
    global.fetch = originalFetch;
    restoreEnv(saved);
    resetModuleCache();
  }
});

test('transcribe provider timeout is bounded and returned as a safe retryable error', async () => {
  const saved = saveEnv(envNames);
  const originalFetch = global.fetch;
  configuredEnv();
  resetModuleCache();
  global.fetch = async (_url, options) => {
    assert.ok(options.signal instanceof AbortSignal);
    throw new DOMException('upstream timeout', 'TimeoutError');
  };
  try {
    const { POST } = loadTypeScript(path.join(root, 'src/app/api/transcribe+api.ts'));
    const response = await POST(multipartRequest({ language: 'es' }));
    assert.equal(response.status, 502);
    assert.deepEqual(await response.json(), {
      error: { code: 'timeout', message: 'Transcription timed out. Try again.', retryable: true },
    });
  } finally {
    global.fetch = originalFetch;
    restoreEnv(saved);
    resetModuleCache();
  }
});

test('transcribe provider errors are safe and never include credentials or upstream payload', async () => {
  const saved = saveEnv(envNames);
  const originalFetch = global.fetch;
  configuredEnv();
  resetModuleCache();
  global.fetch = async () => new Response('provider body contains test-openai-secret', { status: 500 });
  try {
    const { POST } = loadTypeScript(path.join(root, 'src/app/api/transcribe+api.ts'));
    const response = await POST(multipartRequest({ language: 'es' }));
    assert.equal(response.status, 502);
    const body = JSON.stringify(await response.json());
    assert.match(body, /provider-failed/);
    assert.doesNotMatch(body, /test-openai-secret|provider body/);
  } finally {
    global.fetch = originalFetch;
    restoreEnv(saved);
    resetModuleCache();
  }
});

test('local opt-in Azure diagnostics distinguish body decoding and validation without leaking payloads', async () => {
  const saved = saveEnv(envNames); const originalFetch = global.fetch;
  try {
    configuredEnv({ NODE_ENV: 'development', SPEECH_API_DIAGNOSTICS: '1' });
    const cases = [
      [() => new Response('private-body', { headers: { 'content-type': 'text/html; secret' } }), 'json-decode-failed'],
      [() => Response.json({ RecognitionStatus: 'UnknownStatus', privateText: 'private-body' }), 'Invalid Azure detailed response'],
      [() => Response.json({ RecognitionStatus: 'Success', NBest: [{ Words: [{ Word: 'private-body', Phonemes: [{ Phoneme: 17 }] }] }] }), 'Invalid Azure phoneme'],
    ];
    for (const [response, check] of cases) {
      resetModuleCache(); global.fetch = async () => response();
      const { POST } = loadTypeScript(path.join(root, 'src/app/api/assess-pronunciation+api.ts'));
      const result = await POST(multipartRequest({ locale: 'es-MX', referenceText: 'private-reference' }));
      const payload = await result.json(); assert.equal(result.status, 502);
      assert.equal(payload.error.diagnostic.failedCheck, check);
      assert.equal(payload.error.diagnostic.azureHttpStatus, 200);
      assert.doesNotMatch(JSON.stringify(payload), /private-body|private-reference|privateText|test-azure-secret|; secret/);
    }
    for (const overrides of [{ NODE_ENV: 'production', SPEECH_API_DIAGNOSTICS: '1' }, { NODE_ENV: 'development', SPEECH_API_DIAGNOSTICS: '0' }]) {
      Object.assign(process.env, overrides); resetModuleCache(); global.fetch = async () => Response.json({ RecognitionStatus: 'UnknownStatus' });
      const { POST } = loadTypeScript(path.join(root, 'src/app/api/assess-pronunciation+api.ts'));
      const payload = await (await POST(multipartRequest({ locale: 'es-MX', referenceText: 'private-reference' }))).json();
      assert.equal(payload.error.diagnostic, undefined);
    }
  } finally { global.fetch = originalFetch; restoreEnv(saved); resetModuleCache(); }
});

test('assessment forwards confirmed reference, supported locale, WAV headers, and HundredMark phoneme request', async () => {
  const saved = saveEnv(envNames);
  const originalFetch = global.fetch;
  configuredEnv();
  resetModuleCache();
  let upstream;
  global.fetch = async (url, options) => {
    upstream = { url: new URL(url), options };
    return Response.json({
      RecognitionStatus: 'Success',
      NBest: [{
        PronScore: 81, AccuracyScore: 84, FluencyScore: 79, CompletenessScore: 90,
        Words: [{
          Word: 'está',
          AccuracyScore: 84, ErrorType: 'None',
          Phonemes: [{ Phoneme: 'a', AccuracyScore: 88 }],
        }],
      }],
    });
  };
  try {
    const { POST } = loadTypeScript(path.join(root, 'src/app/api/assess-pronunciation+api.ts'));
    const response = await POST(multipartRequest({ language: 'es', locale: 'es-ES', referenceText: 'está' }));
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), {
      provider: 'azure-speech',
      locale: 'es-ES',
      referenceText: 'está',
      scores: { pronunciation: 81, accuracy: 84, fluency: 79, completeness: 90 },
      words: [{ word: 'está', accuracyScore: 84, errorType: 'None', phonemes: [{ phoneme: 'a', accuracyScore: 88 }] }],
    });
    assert.equal(upstream.url.origin, 'https://westus2.stt.speech.microsoft.com');
    assert.equal(upstream.url.pathname, '/speech/recognition/conversation/cognitiveservices/v1');
    assert.equal(upstream.url.searchParams.get('language'), 'es-ES');
    assert.equal(upstream.url.searchParams.get('format'), 'detailed');
    assert.equal(upstream.options.headers['Ocp-Apim-Subscription-Key'], 'test-azure-secret');
    assert.equal(upstream.options.headers['Content-Type'], 'audio/wav; codecs=audio/pcm; samplerate=16000');
    const assessmentHeader = JSON.parse(Buffer.from(upstream.options.headers['Pronunciation-Assessment'], 'base64').toString());
    assert.deepEqual(assessmentHeader, {
      ReferenceText: 'está',
      GradingSystem: 'HundredMark',
      Granularity: 'Phoneme',
      EnableMiscue: 'True',
    });
    assert.deepEqual(Buffer.from(await upstream.options.body.arrayBuffer()), pcmWav());
  } finally {
    global.fetch = originalFetch;
    restoreEnv(saved);
    resetModuleCache();
  }
});

test('assessment omits absent metrics and rejects scores outside Azure HundredMark range', async () => {
  const saved = saveEnv(envNames);
  const originalFetch = global.fetch;
  configuredEnv();
  resetModuleCache();
  const payloads = [
    { RecognitionStatus: 'Success', NBest: [{}] },
    { RecognitionStatus: 'Success', NBest: [{ PronScore: 101 }] },
  ];
  global.fetch = async () => Response.json(payloads.shift());
  try {
    const { POST } = loadTypeScript(path.join(root, 'src/app/api/assess-pronunciation+api.ts'));
    const partial = await POST(multipartRequest({ locale: 'es-ES', referenceText: 'hola' }));
    assert.equal(partial.status, 200);
    assert.deepEqual(await partial.json(), {
      provider: 'azure-speech', locale: 'es-ES', referenceText: 'hola', scores: {}, words: [],
    });
    const invalid = await POST(multipartRequest({ locale: 'es-ES', referenceText: 'hola' }));
    assert.equal(invalid.status, 502);
    assert.equal((await invalid.json()).error.code, 'invalid-response');
  } finally {
    global.fetch = originalFetch;
    restoreEnv(saved);
    resetModuleCache();
  }
});

test('REST parser preserves unlabeled phoneme scores and rejects malformed values', () => {
  resetModuleCache();
  const { parseAzureAssessment } = loadTypeScript(path.join(root, 'src/server/speechApi.ts'));
  const fixture = phonemes => ({ RecognitionStatus: 'Success', NBest: [{ AccuracyScore: 90, Words: [{ Word: 'hola', AccuracyScore: 85, ErrorType: 'None', Phonemes: phonemes }] }] });
  assert.deepEqual(parseAzureAssessment(fixture([{ AccuracyScore: 80 }, { Phoneme: '', AccuracyScore: 75 }]), 'es-MX', 'hola').words[0].phonemes, [{ accuracyScore: 80 }, { accuracyScore: 75 }]);
  for (const entry of [null, 12, { Phoneme: null }, { Phoneme: 1 }, { AccuracyScore: 101 }, { AccuracyScore: '80' }]) {
    assert.throws(() => parseAzureAssessment(fixture([entry]), 'es-MX', 'hola'));
  }
});
test('valid non-success recognition statuses return operational no-result without scores', async () => {
  const saved = saveEnv(envNames); const originalFetch = global.fetch;
  try {
    configuredEnv(); resetModuleCache();
    const { POST } = loadTypeScript(path.join(root, 'src/app/api/assess-pronunciation+api.ts'));
    for (const status of ['NoMatch', 'InitialSilenceTimeout', 'BabbleTimeout', 'Error', 'EndOfDictation']) {
      global.fetch = async () => Response.json({ RecognitionStatus: status, DisplayText: 'private-text' });
      const response = await POST(multipartRequest({ locale: 'es-MX', referenceText: 'hola' }));
      const body = await response.json(); assert.equal(response.status, 422); assert.equal(body.error.code, 'no-assessment');
      assert.doesNotMatch(JSON.stringify(body), /private-text|scores|invalid-response/);
    }
  } finally { global.fetch = originalFetch; restoreEnv(saved); resetModuleCache(); }
});
test('REST fixture matrix preserves scores and optional fields, and fails closed safely', async () => {
  const { success, expected, detailed, invalid } = require('./fixtures/azureRestAssessment.cjs');
  const saved = saveEnv(envNames); const originalFetch = global.fetch;
  try {
    configuredEnv({ NODE_ENV: 'production', SPEECH_API_DIAGNOSTICS: '0', SPEECH_API_MAX_REQUESTS_PER_MINUTE: '120' }); resetModuleCache();
    const { POST } = loadTypeScript(path.join(root, 'src/app/api/assess-pronunciation+api.ts'));
    const { parseAzureAssessment } = loadTypeScript(path.join(root, 'src/server/speechApi.ts'));
    const request = () => multipartRequest({ locale: 'es-MX', referenceText: 'hola casa' });
    const valid = [
      [success, expected],
      [detailed({}), { ...expected, scores: {}, words: [] }],
      [detailed({ AccuracyScore: 0, CompletenessScore: 100, Words: [{ Word: 'hola', AccuracyScore: 100, Phonemes: [{ AccuracyScore: 0 }] }] }),
        { ...expected, scores: { accuracy: 0, completeness: 100 }, words: [{ word: 'hola', accuracyScore: 100, phonemes: [{ accuracyScore: 0 }] }] }],
      [detailed({ Words: ['None', 'Omission', 'Insertion', 'Mispronunciation'].map(ErrorType => ({ Word: 'hola', ErrorType })) }),
        { ...expected, scores: {}, words: ['None', 'Omission', 'Insertion', 'Mispronunciation'].map(errorType => ({ word: 'hola', errorType })) }],
    ];
    for (const [payload, output] of valid) {
      global.fetch = async () => Response.json(payload);
      const response = await POST(request()); assert.equal(response.status, 200);
      assert.deepEqual(await response.json(), output);
      assert.deepEqual(parseAzureAssessment(payload, 'es-MX', 'hola casa'), output);
    }
    for (const [name, payload] of invalid) {
      assert.throws(() => parseAzureAssessment(payload, 'es-MX', 'hola casa'), undefined, name);
      global.fetch = async () => Response.json(payload);
      const response = await POST(request()); assert.equal(response.status, 502, name);
      assert.deepEqual(await response.json(), { error: { code: 'invalid-response', message: 'Pronunciation assessment returned an invalid response.', retryable: true } }, name);
    }
    // Non-finite numbers cannot survive JSON encoding, but must fail the parser too.
    for (const number of [NaN, Infinity, -Infinity]) assert.throws(() => parseAzureAssessment(detailed({ AccuracyScore: number }), 'es-MX', 'hola casa'));
  } finally { global.fetch = originalFetch; restoreEnv(saved); resetModuleCache(); }
});

test('assessment rejects unsupported locale and empty reference before provider call', async () => {
  const saved = saveEnv(envNames);
  const originalFetch = global.fetch;
  configuredEnv({ AZURE_SPEECH_SUPPORTED_LOCALES: 'es-ES,en-US' });
  resetModuleCache();
  let calls = 0;
  global.fetch = async () => { calls += 1; throw new Error('must not call provider'); };
  try {
    const { POST } = loadTypeScript(path.join(root, 'src/app/api/assess-pronunciation+api.ts'));
    const unsupported = await POST(multipartRequest({ locale: 'es-AR', referenceText: 'hola' }));
    assert.equal(unsupported.status, 400);
    assert.equal((await unsupported.json()).error.code, 'unsupported-locale');
    const nonSpanish = await POST(multipartRequest({ locale: 'en-US', referenceText: 'hello' }));
    assert.equal(nonSpanish.status, 400);
    assert.equal((await nonSpanish.json()).error.code, 'unsupported-locale');
    const empty = await POST(multipartRequest({ locale: 'es-ES', referenceText: '  ' }));
    assert.equal(empty.status, 400);
    assert.equal((await empty.json()).error.code, 'invalid-reference');
    assert.equal(calls, 0);
  } finally {
    global.fetch = originalFetch;
    restoreEnv(saved);
    resetModuleCache();
  }
});

test('assessment provider HTTP errors are safe and do not expose upstream payload or credentials', async () => {
  const saved = saveEnv(envNames);
  const originalFetch = global.fetch;
  configuredEnv();
  resetModuleCache();
  global.fetch = async () => new Response('provider body test-azure-secret', { status: 429 });
  try {
    const { POST } = loadTypeScript(path.join(root, 'src/app/api/assess-pronunciation+api.ts'));
    const response = await POST(multipartRequest({ locale: 'es-ES', referenceText: 'hola' }));
    assert.equal(response.status, 502);
    const body = JSON.stringify(await response.json());
    assert.match(body, /provider-failed/);
    assert.doesNotMatch(body, /test-azure-secret|provider body/);
  } finally {
    global.fetch = originalFetch;
    restoreEnv(saved);
    resetModuleCache();
  }
});

test('speech route implementation does not log, persist, or retain attempt content', () => {
  const files = [
    'src/app/api/transcribe+api.ts',
    'src/app/api/assess-pronunciation+api.ts',
    'src/server/speechApi.ts',
    'src/server/azureDiagnostics.ts',
  ];
  for (const relativePath of files) {
    const source = fs.readFileSync(path.join(root, relativePath), 'utf8');
    assert.doesNotMatch(source, /console\.(?:log|info|warn|error)|(?:writeFile|appendFile|localStorage|AsyncStorage)/);
  }
});

test('assessment fails closed on malformed Azure detail and does not leak key or provider body', async () => {
  const saved = saveEnv(envNames);
  const originalFetch = global.fetch;
  configuredEnv();
  resetModuleCache();
  global.fetch = async () => new Response('not-json test-azure-secret', { status: 200 });
  try {
    const { POST } = loadTypeScript(path.join(root, 'src/app/api/assess-pronunciation+api.ts'));
    const response = await POST(multipartRequest({ locale: 'es-ES', referenceText: 'hola' }));
    assert.equal(response.status, 502);
    const body = JSON.stringify(await response.json());
    assert.match(body, /invalid-response/);
    assert.doesNotMatch(body, /test-azure-secret|not-json/);
  } finally {
    global.fetch = originalFetch;
    restoreEnv(saved);
    resetModuleCache();
  }
});
