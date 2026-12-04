const assert = require('node:assert/strict');
const { test } = require('node:test');
const { readFileSync } = require('node:fs');
const ts = require('typescript');
const { runInThisContext } = require('node:vm');

// Player status is explicitly supplied: these tests cannot establish audible playback.
function mount({ isLoaded = true, seek, play, pause, platform = 'ios', mode } = {}) {
  const states = [];
  const timers = new Map();
  let timerId = 0;
  const dependencies = [];
  let effects = [];
  let index = 0;
  let tree;
  const calls = [];
  const status = { isLoaded, playing: false, error: null, currentTime: 0, duration: 0, didJustFinish: false };
  const player = {
    async seekTo(position) { calls.push(['seek', position]); await seek?.(); },
    play() { calls.push(['play']); play?.(); },
    pause() { calls.push(['pause']); pause?.(); },
  };
  const imports = {
    react: {
      useRef(initial) {
        const i = index++;
        if (!(i in states)) states[i] = { current: initial };
        return states[i];
      },
      useState(initial) {
        const i = index++;
        if (!(i in states)) states[i] = initial;
        return [states[i], value => { states[i] = value; }];
      },
      useEffect(effect, deps) {
        const i = index++;
        if (!dependencies[i] || deps.some((value, j) => !Object.is(value, dependencies[i][j]))) {
          dependencies[i] = deps;
          effects.push(effect);
        }
      },
    },
    'react-native': { View: 'View', Platform: { OS: platform } },
    '@/components/AppText': { AppText: 'Text' },
    '@/components/DarkButton': { DarkButton: 'Button' },
    'expo-audio': {
      async setAudioModeAsync(options) { calls.push(['mode', options]); await mode?.(); },
      useAudioPlayer(source) { assert.deepEqual(source, { uri: 'file:///test.wav' }); return player; },
      useAudioPlayerStatus(value) { assert.equal(value, player); return status; },
    },
    // Keep header reading pending; these tests isolate player diagnostics.
    './readRecordingBytes': { readRecordingBytes: () => new Promise(() => {}) },
  };
  const source = ts.transpileModule(readFileSync('src/screens/RecordingPreview.tsx', 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
  }).outputText;
  const module = { exports: {} };
  runInThisContext(`(function(require,module,exports,setTimeout,clearTimeout){${source}\n})`)(
    id => imports[id] ?? require(id), module, module.exports,
    (callback, delay) => { assert.equal(delay, 3000); timers.set(++timerId, callback); return timerId; },
    id => timers.delete(id),
  );
  function nodes(n) {
    return !n || typeof n !== 'object' ? [] : Array.isArray(n) ? n.flatMap(nodes) : [n, ...nodes(n.props.children)];
  }
  const h = {
    render() {
      index = 0;
      tree = module.exports.RecordingPreview({ uri: 'file:///test.wav' });
      const pending = effects;
      effects = [];
      for (const effect of pending) effect();
      // Render effect-driven state once more, without re-running unchanged effects.
      if (pending.length) return h.render();
      return h;
    },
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
    expire() { for (const callback of [...timers.values()]) callback(); h.render(); },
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
  assert.match(h.text(), /Player state: starting/);
  assert.equal(h.button('Starting…').disabled, true);
  h.update({ playing: true });
  assert.equal(h.button('Playing…').disabled, true);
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
  assert.match(h.text(), /Player state: starting/);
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


test('playback timing and completion stay visible after a brief finish until replay', async () => {
  const h = mount();
  h.update({ duration: 4.125, currentTime: 0.025, playing: true });
  assert.match(h.text(), /Playback position: 0.025 seconds · Player duration: 4.125 seconds/);
  h.update({ currentTime: 4.125, playing: false, didJustFinish: true });
  assert.match(h.text(), /didJustFinish: true/);
  assert.match(h.text(), /Completion since last replay: Observed at 4.125 \/ 4.125 seconds/);
  h.update({ didJustFinish: false });
  assert.match(h.text(), /didJustFinish: false/);
  assert.match(h.text(), /Completion since last replay: Observed/);
  await h.press('Replay recording');
  assert.match(h.text(), /Completion since last replay: Not observed/);
});

test('a stuck seek times out, permits retry, and cannot play after its timeout', async () => {
  let resolve;
  const h = mount({ seek: () => new Promise(r => { resolve = r; }) });
  const replay = h.press('Replay recording');
  h.render();
  const duplicate = h.button('Starting…').onPress();
  await duplicate;
  assert.deepEqual(h.calls, [['seek', 0]]);
  h.expire();
  assert.match(h.text(), /Playback did not start within 3 seconds/);
  assert.equal(h.button('Replay recording').disabled, false);
  resolve();
  await replay;
  assert.deepEqual(h.calls, [['seek', 0], ['pause']]);
});

test('Android mode is configured before seeking and play, with stages retained on timeout', async () => {
  let resolve;
  const h = mount({ platform: 'android', mode: () => new Promise(r => { resolve = r; }) });
  const replay = h.press('Replay recording');
  h.render();
  assert.match(h.text(), /Configuring Android playback mode/);
  assert.deepEqual(h.calls, [['mode', { allowsRecording: false, playsInSilentMode: true, interruptionMode: 'doNotMix' }]]);
  resolve();
  await replay;
  assert.deepEqual(h.calls.slice(1), [['seek', 0], ['play']]);
  assert.match(h.text(), /Waiting for native playing \(play returned; seek resolved\)/);
  h.expire();
  assert.match(h.text(), /Last stage: Waiting for native playing/);
});

test('Android mode failure is visible and does not seek or play', async () => {
  const h = mount({ platform: 'android', mode() { throw new Error('mode refused'); } });
  await h.press('Replay recording');
  assert.match(h.text(), /Replay failed: mode refused \(stage: Configuring Android playback mode\)/);
  assert.equal(h.calls.length, 1);
  assert.equal(h.button('Replay recording').disabled, false);
});

test('web play remains synchronous with the press, without waiting for seek or setting Android mode', async () => {
  let resolve;
  const h = mount({ platform: 'web', seek: () => new Promise(r => { resolve = r; }) });
  const replay = h.press('Replay recording');
  assert.deepEqual(h.calls, [['seek', 0], ['play']]);
  h.render();
  assert.match(h.text(), /Play requested \(seek unresolved\)/);
  resolve();
  await replay;
  assert.match(h.text(), /play returned; seek resolved/);
});

test('a play command without a playing update times out, but observed playback cancels timeout', async () => {
  const h = mount();
  await h.press('Replay recording');
  h.expire();
  assert.match(h.text(), /Playback did not start within 3 seconds/);
  await h.press('Replay recording');
  h.update({ playing: true });
  h.expire();
  assert.match(h.text(), /Player state: playing/);
  assert.doesNotMatch(h.text(), /Playback did not start/);
});
