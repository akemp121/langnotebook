const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { test } = require('node:test');
const ts = require('typescript');
const { runInThisContext } = require('node:vm');

const ids = [
  'es-ch01-hola-isolated-v1',
  'es-ch01-casa-isolated-v1',
  'es-ch01-nino-isolated-v1',
  'es-ch01-esta-isolated-v1',
];

function mount({ ready = true } = {}) {
  const clips = Object.fromEntries(ids.map((id) => [id, { approved: true, source: `asset:${id}` }]));
  const calls = [];
  const readinessCalls = [];
  const players = new Map();
  const imported = {
    'expo-audio': {
      useAudioPlayer(source) {
        calls.push(source);
        const player = {
          statusListener: undefined,
          seeks: [],
          playCount: 0,
          addListener(event, listener) {
            assert.equal(event, 'playbackStatusUpdate');
            this.statusListener = listener;
            return { remove: () => { this.statusListener = undefined; } };
          },
          seekTo(position) { this.seeks.push(position); return Promise.resolve(); },
          play() {
            this.playCount++;
            queueMicrotask(() => this.statusListener?.({ didJustFinish: true }));
          },
        };
        players.set(source, player);
        return player;
      },
    },
    '@/audio/pronunciationCatalog': { pronunciationAudio: clips },
    '@/audio/audioReadiness': {
      pronunciationPlatformVerification: { ios: false, android: false, web: true },
      hasReadyPronunciationAudio(required, catalog, platforms, requiredPlatforms) {
        readinessCalls.push({ required, catalog, platforms, requiredPlatforms });
        return ready && required.every((id) => catalog[id]?.approved && catalog[id]?.source)
          && requiredPlatforms.every((platform) => platforms[platform]);
      },
    },
    './LetterSoundPractice': { LetterSoundPractice: (props) => ({ type: 'LetterSoundPractice', props }) },
  };
  const source = ts.transpileModule(readFileSync('src/lessons/spanish/AudioBackedLetterSoundPractice.tsx', 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
  }).outputText;
  const module = { exports: {} };
  runInThisContext(`(function(require,module,exports){${source}\n})`)(
    (id) => imported[id] ?? require(id), module, module.exports,
  );
  const element = module.exports.AudioBackedLetterSoundPractice();
  const tree = typeof element.type === 'function' ? element.type(element.props) : element;
  return { tree, calls, readinessCalls, players };
}

test('the lesson provider requires all four approved clips and wires each decoding word to its bundled player', async () => {
  const h = mount();
  assert.deepEqual(h.readinessCalls[0].required, ids);
  assert.deepEqual(h.readinessCalls[0].requiredPlatforms, ['web']);
  assert.deepEqual(h.calls, ['asset:es-ch01-hola-isolated-v1', 'asset:es-ch01-casa-isolated-v1', 'asset:es-ch01-nino-isolated-v1']);
  assert.equal(typeof h.tree.type === 'function' ? h.tree.type.name : h.tree.type, 'LetterSoundPractice');
  assert.equal(h.tree.props.models.reviewedAndPresented, true);

  for (const word of ['hola', 'casa', 'niño']) {
    await h.tree.props.models.play(word);
    const id = ids[['hola', 'casa', 'niño'].indexOf(word)];
    const player = h.players.get(`asset:${id}`);
    assert.deepEqual(player.seeks, [0]);
    assert.equal(player.playCount, 1);
    assert.equal(player.statusListener, undefined, 'playback subscription is removed after completion');
  }
});

test('the decoding provider renders the existing gated practice when audio readiness fails', () => {
  const h = mount({ ready: false });
  assert.deepEqual(h.calls, [], 'players are not created when the prerequisite is unavailable');
  assert.equal(typeof h.tree.type === 'function' ? h.tree.type.name : h.tree.type, 'LetterSoundPractice');
  assert.equal(h.tree.props.models, undefined);
});
