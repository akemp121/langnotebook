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
  const players = new Map();
  const readinessCalls = [];
  const imports = {
    'expo-audio': {
      useAudioPlayer(source) {
        calls.push(source);
        const player = {
          listener: undefined,
          seeks: [],
          addListener(event, listener) {
            assert.equal(event, 'playbackStatusUpdate');
            this.listener = listener;
            return { remove: () => { this.listener = undefined; } };
          },
          seekTo(position) { this.seeks.push(position); return Promise.resolve(); },
          play() { queueMicrotask(() => this.listener?.({ didJustFinish: true })); },
        };
        players.set(source, player);
        return player;
      },
    },
    '@/audio/pronunciationCatalog': { pronunciationAudio: clips },
    '@/audio/audioReadiness': {
      pronunciationPlatformVerification: { ios: false, android: false, web: true },
      hasReadyPronunciationAudio(required, catalog, platforms, requiredPlatforms) {
        readinessCalls.push({ required, requiredPlatforms });
        return ready && required.every((id) => catalog[id]?.approved && catalog[id]?.source)
          && requiredPlatforms.every((platform) => platforms[platform]);
      },
    },
    './StressPractice': { StressPractice: (props) => ({ type: 'StressPractice', props }) },
  };
  const source = ts.transpileModule(readFileSync('src/lessons/spanish/AudioBackedStressPractice.tsx', 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
  }).outputText;
  const testModule = { exports: {} };
  runInThisContext(`(function(require,module,exports){${source}\n})`)(
    (id) => imports[id] ?? require(id), testModule, testModule.exports,
  );
  const element = testModule.exports.AudioBackedStressPractice();
  const tree = typeof element.type === 'function' ? element.type(element.props) : element;
  return { tree, calls, players, readinessCalls };
}

test('stress provider requires all four approved clips and maps all three stress words to the right players', async () => {
  const h = mount();
  assert.deepEqual(h.readinessCalls[0], { required: ids, requiredPlatforms: ['web'] });
  assert.deepEqual(h.calls, ['asset:es-ch01-casa-isolated-v1', 'asset:es-ch01-nino-isolated-v1', 'asset:es-ch01-esta-isolated-v1']);
  assert.equal(typeof h.tree.type === 'function' ? h.tree.type.name : h.tree.type, 'StressPractice');
  assert.equal(h.tree.props.models.reviewedAndPresented, true);

  for (const [word, id] of [
    ['casa', ids[1]], ['niño', ids[2]], ['está', ids[3]],
  ]) {
    await h.tree.props.models.play(word);
    assert.deepEqual(h.players.get(`asset:${id}`).seeks, [0]);
    assert.equal(h.players.get(`asset:${id}`).listener, undefined, 'completion listener is removed');
  }
});

test('stress provider leaves the activity gated and creates no players when readiness fails', () => {
  const h = mount({ ready: false });
  assert.deepEqual(h.calls, []);
  assert.equal(h.tree.type, 'StressPractice');
  assert.equal(h.tree.props.models, undefined);
});
