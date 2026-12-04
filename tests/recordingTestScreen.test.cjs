const assert = require('node:assert/strict');
const { test } = require('node:test');
const { readFileSync } = require('node:fs');
const ts = require('typescript');
const { runInThisContext } = require('node:vm');

function mount({ denied = false, text = 'Hola, esta es una frase.', serviceError = false, transcribe, assessmentError = false, assess } = {}) {
  const states = []; let index = 0; let tree; const calls = []; const cleanups = [];
  const imports = {
    react: {
      useState(initial) { const i = index++; if (!(i in states)) states[i] = initial; return [states[i], value => { states[i] = value; }]; },
      useRef(value) { const i = index++; if (!(i in states)) states[i] = { current: value }; return states[i]; },
      useEffect(effect) { const i = index++; if (!(i in states)) { states[i] = true; cleanups.push(effect()); } },
    },
    'react-native': { View: 'View', TextInput: 'Input', StyleSheet: { create: x => x } },
    '@/components/AppText': { AppText: 'Text' },
    '@/components/DarkButton': { DarkButton: 'Button' },
    '@/lessons/spanish/useSpeakingRecording': { useSpeakingRecording: () => ({
      async start() { calls.push('start'); if (denied) throw new Error('permission-denied'); },
      async stop() { calls.push('stop'); return { uri: 'file:///test.wav' }; },
      async cancel() { calls.push('cancel'); }, async release() { calls.push('release'); },
    }) },
    '@/lessons/spanish/speakingApi': { speakingApi: {
      async transcribe(audio) { calls.push(['transcribe', audio.uri]); if (transcribe) return transcribe(audio); if (serviceError) throw new Error('Transcription failed (503, service-unavailable).'); return { text }; },
      async assess(request) { calls.push(['assess', request]); if (assess) return assess(request); if (assessmentError) throw new Error('Assessment failed (503, provider-failed).'); return { provider: 'azure-speech', locale: request.locale, referenceText: request.referenceText, scores: { pronunciation: 81, accuracy: 79 }, words: [{ word: 'Hola', accuracyScore: 79, errorType: 'None' }] }; },
    } },
    './RecordingPreview': { RecordingPreview: 'Preview' },
  };
  const source = ts.transpileModule(readFileSync('src/screens/RecordingTestScreen.tsx', 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
  }).outputText;
  const module = { exports: {} };
  runInThisContext(`(function(require,module,exports){${source}\n})`)(id => imports[id] ?? require(id), module, module.exports);
  function nodes(n) { return !n || typeof n !== 'object' ? [] : Array.isArray(n) ? n.flatMap(nodes) : [n, ...nodes(n.props.children)]; }
  const h = {
    render() { index = 0; tree = module.exports.RecordingTestScreen({ locale: 'es-MX' }); return h; },
    text() { return nodes(tree).filter(n => n.type === 'Text').map(n => n.props.children).flat().join(' '); },
    async press(label) { const b = nodes(tree).find(n => n.type === 'Button' && n.props.label === label); assert.ok(b); assert.ok(!b.props.disabled); await b.props.onPress(); h.render(); },
    async setText(label, value) { const input = nodes(tree).find(n => n.type === 'Input' && n.props.accessibilityLabel === label); assert.ok(input); input.props.onChangeText(value); h.render(); },
    hasButton(label) { return nodes(tree).some(n => n.type === 'Button' && n.props.label === label); },
    async begin(label) { const b = nodes(tree).find(n => n.type === 'Button' && n.props.label === label); const pending = b.props.onPress(); h.render(); return { pending }; },
    unmount() { cleanups.forEach(fn => fn?.()); },
    calls,
  };
  return h.render();
}
test('test screen records only on demand, stops, previews, and deletes explicitly', async () => {
  const h = mount(); assert.deepEqual(h.calls, []);
  await h.press('Start recording'); assert.match(h.text(), /Recording/);
  await h.press('Stop and inspect'); assert.match(h.text(), /Recording saved/);
  await h.press('Delete recording'); assert.deepEqual(h.calls, ['start', 'stop', 'release']);
});
test('phrase transcription reuses saved URI and handles empty text and safe service errors', async () => {
  for (const options of [{}, { text: '' }, { serviceError: true }]) {
    const h = mount(options);
    await h.press('Start recording'); await h.press('Stop and inspect');
    await h.press('Transcribe saved phrase');
    assert.deepEqual(h.calls[2], ['transcribe', 'file:///test.wav']);
    assert.match(h.text(), options.serviceError ? /service-unavailable/ : options.text === '' ? /Empty transcript/ : /Hola, esta es una frase/);
    await h.press('Transcribe saved phrase');
    await h.press('Delete recording');
    assert.doesNotMatch(h.text(), /Transcript: Hola/);
  }
});
test('confirmed phrase is assessed against the same cached WAV and shows Azure estimates', async () => {
  const h = mount(); await h.press('Start recording'); await h.press('Stop and inspect'); await h.press('Transcribe saved phrase');
  await h.setText('Confirmed text for Azure assessment', 'Hola, esta es otra frase.');
  await h.press('Check with Azure Speech');
  const request = h.calls.find(call => call[0] === 'assess')[1];
  assert.equal(request.audio.uri, 'file:///test.wav'); assert.equal(request.referenceText, 'Hola, esta es otra frase.'); assert.equal(request.locale, 'es-MX');
  assert.match(h.text(), /Azure Speech estimates/); assert.match(h.text(), /pronunciation\s*:\s*81/); assert.match(h.text(), /Hola\s*:\s*accuracy\s*79/);
});
test('empty transcript does not enable Azure assessment; operational assessment failure is not a score', async () => {
  const empty = mount({ text: '' }); await empty.press('Start recording'); await empty.press('Stop and inspect'); await empty.press('Transcribe saved phrase');
  assert.equal(empty.calls.some(call => call[0] === 'assess'), false);
  assert.equal(empty.hasButton('Check with Azure Speech'), false);
  const failed = mount({ assessmentError: true }); await failed.press('Start recording'); await failed.press('Stop and inspect'); await failed.press('Transcribe saved phrase'); await failed.press('Check with Azure Speech');
  assert.match(failed.text(), /Assessment failed/); assert.doesNotMatch(failed.text(), /Azure estimates/);
});
test('REST fixture result displays overall/word estimates with caveats but never phoneme data', async () => {
  const { expected } = require('./fixtures/azureRestAssessment.cjs');
  let fail = false;
  const h = mount({ assess: async () => {
    if (fail) throw new Error('Azure could not produce an assessment. This is not a pronunciation result.');
    return { ...expected, words: expected.words.map(word => ({ ...word, phonemes: [{ phoneme: 'hidden-phoneme-sentinel', accuracyScore: 17 }] })) };
  } });
  await h.press('Start recording'); await h.press('Stop and inspect'); await h.press('Transcribe saved phrase'); await h.press('Check with Azure Speech');
  assert.match(h.text(), /Azure Speech estimates/); assert.match(h.text(), /es-MX/); assert.match(h.text(), /hola casa/);
  for (const [score, value] of Object.entries(expected.scores)) assert.match(h.text(), new RegExp(`${score}\\s*:\\s*${value}`));
  assert.match(h.text(), /Omission/); assert.match(h.text(), /accuracy\s+unavailable/);
  assert.match(h.text(), /not a measure of accent legitimacy or overall language proficiency/);
  assert.doesNotMatch(h.text(), /hidden-phoneme-sentinel|17/);
  fail = true; await h.press('Check with Azure Speech');
  assert.match(h.text(), /not a pronunciation result/);
  assert.doesNotMatch(h.text(), /Azure Speech estimates|pronunciation\s*:\s*81/);
});
test('missing overall/word data is unavailable, not zero; operational retry clears old scores', async () => {
  let fail = false;
  const h = mount({ assess: async () => { if (fail) throw new Error('Azure could not produce an assessment. This is not a pronunciation result.'); return { provider: 'azure-speech', locale: 'es-MX', referenceText: 'hola', scores: {}, words: [] }; } });
  await h.press('Start recording'); await h.press('Stop and inspect'); await h.press('Transcribe saved phrase'); await h.press('Check with Azure Speech');
  assert.match(h.text(), /No overall estimates were returned/); assert.match(h.text(), /No word-level results were returned/);
  assert.doesNotMatch(h.text(), /accuracy\s*:\s*0/);
  fail = true; await h.press('Check with Azure Speech');
  assert.match(h.text(), /not a pronunciation result/); assert.doesNotMatch(h.text(), /Azure Speech estimates/);
});
test('cancel and unmount discard late transcription results', async () => {
  for (const leave of [false, true]) {
    let resolve;
    const h = mount({ transcribe: () => new Promise(r => { resolve = r; }) });
    await h.press('Start recording'); await h.press('Stop and inspect');
    const { pending } = await h.begin('Transcribe saved phrase');
    if (leave) h.unmount(); else await h.press('Cancel recording');
    resolve({ text: 'late transcript' }); await pending; h.render();
    assert.doesNotMatch(h.text(), /late transcript/);
  }
});
test('test screen exposes permission errors and explicit cancel', async () => {
  const denied = mount({ denied: true }); await denied.press('Start recording');
  assert.match(denied.text(), /permission-denied/);
  const h = mount(); await h.press('Start recording'); await h.press('Cancel recording');
  assert.deepEqual(h.calls, ['start', 'cancel']); assert.match(h.text(), /Ready/);
});
