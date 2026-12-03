const assert = require('node:assert/strict');
const { test } = require('node:test');
const { readFileSync } = require('node:fs');
const ts = require('typescript');
const { runInThisContext } = require('node:vm');

function mount({ denied = false } = {}) {
  const states = []; let index = 0; let tree; const calls = [];
  const imports = {
    react: {
      useState(initial) { const i = index++; if (!(i in states)) states[i] = initial; return [states[i], value => { states[i] = value; }]; },
      useRef: value => ({ current: value }), useEffect() {},
    },
    'react-native': { View: 'View', StyleSheet: { create: x => x } },
    '@/components/AppText': { AppText: 'Text' },
    '@/components/DarkButton': { DarkButton: 'Button' },
    '@/lessons/spanish/useSpeakingRecording': { useSpeakingRecording: () => ({
      async start() { calls.push('start'); if (denied) throw new Error('permission-denied'); },
      async stop() { calls.push('stop'); return { uri: 'file:///test.wav' }; },
      async cancel() { calls.push('cancel'); }, async release() { calls.push('release'); },
    }) },
    './RecordingPreview': { RecordingPreview: 'Preview' },
  };
  const source = ts.transpileModule(readFileSync('src/screens/RecordingTestScreen.tsx', 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
  }).outputText;
  const module = { exports: {} };
  runInThisContext(`(function(require,module,exports){${source}\n})`)(id => imports[id] ?? require(id), module, module.exports);
  function nodes(n) { return !n || typeof n !== 'object' ? [] : Array.isArray(n) ? n.flatMap(nodes) : [n, ...nodes(n.props.children)]; }
  const h = {
    render() { index = 0; tree = module.exports.RecordingTestScreen(); return h; },
    text() { return nodes(tree).filter(n => n.type === 'Text').map(n => n.props.children).flat().join(' '); },
    async press(label) { const b = nodes(tree).find(n => n.type === 'Button' && n.props.label === label); assert.ok(b); assert.ok(!b.props.disabled); await b.props.onPress(); h.render(); },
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
test('test screen exposes permission errors and explicit cancel', async () => {
  const denied = mount({ denied: true }); await denied.press('Start recording');
  assert.match(denied.text(), /permission-denied/);
  const h = mount(); await h.press('Start recording'); await h.press('Cancel recording');
  assert.deepEqual(h.calls, ['start', 'cancel']); assert.match(h.text(), /Ready/);
});
