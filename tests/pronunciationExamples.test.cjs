const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { test } = require('node:test');
const ts = require('typescript');
const { runInThisContext } = require('node:vm');

const AudioButton = (props) => ({ type: 'AudioButton', props });
const source = ts.transpileModule(readFileSync('src/lessons/spanish/PronunciationExamples.tsx', 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
}).outputText;
const testModule = { exports: {} };
const imports = {
  'react-native': { View: 'View' },
  '@/components/AppText': { AppText: (props) => ({ type: 'Text', props }) },
  '@/audio/PronunciationAudioButton': { PronunciationAudioButton: AudioButton },
};
runInThisContext(`(function(require,module,exports){${source}\n})`)(
  (id) => imports[id] ?? require(id), testModule, testModule.exports,
);

function clipIds(node) {
  if (Array.isArray(node)) return node.flatMap(clipIds);
  if (!node || typeof node !== 'object') return [];
  return [
    ...(node.type === AudioButton ? [node.props.clipId] : []),
    ...clipIds(node.props?.children),
  ];
}

test('letter/sound models follow their explanation and precede the stress teaching', () => {
  const component = testModule.exports.InitialPronunciationExamples();
  assert.deepEqual(clipIds(component), [
    'es-ch01-hola-isolated-v1',
    'es-ch01-casa-isolated-v1',
    'es-ch01-nino-isolated-v1',
  ]);
  assert.match(component.props.children[0].props.children, /Listen to each word/);
});

test('stress models follow the stress and written-accent explanations and all practice words are modeled', () => {
  const component = testModule.exports.StressPronunciationExamples();
  assert.deepEqual(clipIds(component), [
    'es-ch01-casa-isolated-v1',
    'es-ch01-nino-isolated-v1',
    'es-ch01-esta-isolated-v1',
  ]);
  assert.match(component.props.children[0].props.children, /Listen again for the strongest part/);
});
