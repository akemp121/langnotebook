const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');
const ts = require('typescript');

const source = fs.readFileSync(path.join(__dirname, '../src/audio/audioReadiness.ts'), 'utf8');
const compiled = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText;
const compiledModule = { exports: {} };
vm.runInThisContext(`(function(module,exports){${compiled}\n})`)(compiledModule, compiledModule.exports);
const { hasReadyPronunciationAudio, pronunciationPlatformVerification } = compiledModule.exports;
const ids = ['hola', 'casa'];
const catalog = Object.fromEntries(ids.map((id) => [id, { approved: true, source: 1 }]));
const allPlatforms = { ios: true, android: true, web: true };

test('practice stays unavailable unless every required approved bundled clip is verified on every platform', () => {
  assert.deepEqual(pronunciationPlatformVerification, { ios: false, android: false, web: true });
  assert.equal(hasReadyPronunciationAudio(ids, catalog, allPlatforms), true);
  assert.equal(hasReadyPronunciationAudio(ids, catalog, pronunciationPlatformVerification), false);
  assert.equal(hasReadyPronunciationAudio(ids, catalog, pronunciationPlatformVerification, ['web']), true);
  assert.equal(hasReadyPronunciationAudio(ids, catalog, { ...allPlatforms, web: false }), false);
  assert.equal(hasReadyPronunciationAudio(ids, { hola: catalog.hola }, allPlatforms), false);
  assert.equal(hasReadyPronunciationAudio(ids, { ...catalog, casa: { approved: false, source: 2 } }, allPlatforms), false);
  assert.equal(hasReadyPronunciationAudio(ids, { ...catalog, casa: { approved: true, source: null } }, allPlatforms), false);
  assert.equal(hasReadyPronunciationAudio([], catalog, allPlatforms), false);
});
