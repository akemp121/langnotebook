const assert = require('node:assert/strict');
const { test } = require('node:test');
const { readFileSync } = require('node:fs');
const ts = require('typescript');
const { runInThisContext } = require('node:vm');

// Player status is explicitly supplied: these tests cannot establish audible playback.
function mount({ isLoaded = true, seek, play, pause } = {}) {
  const states = [];
  let index = 0;
  let tree;
  const calls = [];
  const status = { isLoaded, playing: false, error: null };
  const player = {
    async seekTo(position) { calls.push(['seek', position]); await seek?.(); },
    play() { calls.push(['play']); play?.(); },
    pause() { calls.push(['pause']); pause?.(); },
  };
  const imports = {
    react: {
      useState(initial) {
        const i = index++;
        if (!(i in states)) states[i] = initial;
        return [states[i], value => { states[i] = value; }];
      },
      // Header reading is independent of the player diagnostics under test.
      useEffect() {},
    },
    'react-native': { View: 'View' },
    '@/components/AppText': { AppText: 'Text' },
    '@/components/DarkButton': { DarkButton: 'Button' },
    'expo-audio': {
      useAudioPlayer(source) { assert.deepEqual(source, { uri: 'file:///test.wav' }); return player; },
      useAudioPlayerStatus(value) { assert.equal(value, player); return status; },
    },
    './readRecordingBytes': { readRecordingBytes() { throw new Error('Header effect is not under test'); } },
  };
  const source = ts.transpileModule(readFileSync('src/screens/RecordingPreview.tsx', 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
  }).outputText;
  const module = { exports: {} };
  runInThisContext(`(function(require,module,exports){${source}\n})`)(id => imports[id] ?? require(id), module, module.exports);
  function nodes(n) {
    return !n || typeof n !== 'object' ? [] : Array.isArray(n) ? n.flatMap(nodes) : [n, ...nodes(n.props.children)];
  }
  const h = {
    render() { index = 0; tree = module.exports.RecordingPreview({ uri: 'file:///test.wav' }); return h; },
    update(patch) { Object.assign(status, patch); return h.render(); },
    text() { return nodes(tree).filter(n => n.type === 'Text').map(n => [n.props.children].flat().join('')).join(' '); },
    button(label) {
      const button = nodes(tree).find(n => n.type === 'Button' && n.props.label === label);
      assert.ok(button, label);
      return button.props;
    },
    async press(label) {
      const button = h.button(label);
      assert.equal(button.disabled, false);
      await button.onPress();
      h.render();
    },
    calls,
  };
  return h.render();
}

test('preview displays loading and native errors while preserving URI/header diagnostics', () => {
  const h = mount({ isLoaded: false });
  assert.match(h.text(), /Player state: loading/);
  assert.match(h.text(), /Reading WAV header/);
  assert.match(h.text(), /Temporary URI: file:\/\/\/test.wav/);
  assert.equal(h.button('Replay recording').disabled, true);
  assert.equal(h.button('Pause playback').disabled, true);
  h.update({ error: 'Source could not load' });
  assert.match(h.text(), /Player state: error/);
  assert.match(h.text(), /Player error: Source could not load/);
  h.update({ error: null, isLoaded: true });
  assert.match(h.text(), /Player state: ready/);
  assert.equal(h.button('Replay recording').disabled, false);
});

test('ready → playing → ready follows status, not a successful play call', async () => {
  const h = mount();
  await h.press('Replay recording');
  assert.deepEqual(h.calls, [['seek', 0], ['play']]);
  assert.match(h.text(), /Player state: ready/);
  h.update({ playing: true });
  assert.match(h.text(), /Player state: playing/);
  assert.equal(h.button('Pause playback').disabled, false);
  await h.press('Pause playback');
  assert.deepEqual(h.calls.at(-1), ['pause']);
  h.update({ playing: false });
  assert.match(h.text(), /Player state: ready/);
  assert.equal(h.button('Pause playback').disabled, true);
  assert.doesNotMatch(h.text(), /success|audible/i);
});

test('replay waits for seek completion before playing', async () => {
  let resolve;
  const pending = new Promise(r => { resolve = r; });
  const h = mount({ seek: () => pending });
  const replay = h.press('Replay recording');
  assert.deepEqual(h.calls, [['seek', 0]]);
  resolve();
  await replay;
  assert.deepEqual(h.calls, [['seek', 0], ['play']]);
});

test('rejected seek is reported without playing and retry clears the error', async () => {
  let fail = true;
  const h = mount({ seek() { if (fail) throw new Error('seek failed'); } });
  await h.press('Replay recording');
  assert.deepEqual(h.calls, [['seek', 0]]);
  assert.match(h.text(), /Player state: error/);
  assert.match(h.text(), /Replay failed: seek failed/);
  fail = false;
  await h.press('Replay recording');
  assert.match(h.text(), /Player state: ready/);
  assert.doesNotMatch(h.text(), /Replay failed/);
});

for (const action of ['play', 'pause']) {
  test(`synchronous ${action} failures are visible`, async () => {
    const h = mount({ [action]() { throw new Error(`${action} failed`); } });
    if (action === 'pause') h.update({ playing: true });
    await h.press(action === 'play' ? 'Replay recording' : 'Pause playback');
    assert.match(h.text(), /Player state: error/);
    assert.ok(h.text().includes(`${action} failed`));
  });
}
