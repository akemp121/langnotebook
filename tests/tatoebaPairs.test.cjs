const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const ts = require('typescript');
const moduleObject = { exports: {} };
const source = ts.transpileModule(fs.readFileSync('src/speaking/tatoebaPairs.ts', 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS },
}).outputText;
new Function('exports', 'require', 'module', source)(moduleObject.exports, require, moduleObject);
const { getTatoebaPrompts, pickRandomTatoebaPrompt } = moduleObject.exports;

test('the Tatoeba prompt bundle has 50 unique English pairs per language with source IDs and attribution', () => {
  for (const language of ['Spanish', 'Italian']) {
    const prompts = getTatoebaPrompts(language);
    assert.equal(prompts.length, 50);
    assert.equal(new Set(prompts.map(prompt => prompt.sourceId)).size, 50);
    assert.equal(new Set(prompts.map(prompt => prompt.english)).size, 50);
    for (const prompt of prompts) {
      assert.ok(prompt.english.length > 0);
      assert.ok(prompt.target.length > 0);
      assert.match(prompt.sourceUrl, new RegExp(`/sentences/show/${prompt.sourceId}$`));
      assert.match(prompt.targetUrl, new RegExp(`/sentences/show/${prompt.targetId}$`));
      assert.match(prompt.attribution, /Tatoeba.*CC BY 2\.0 FR/);
    }
  }
});

test('random selection is injectable and returns the expected language pair with hidden target metadata', () => {
  const first = pickRandomTatoebaPrompt('Spanish', () => 0);
  const last = pickRandomTatoebaPrompt('Italian', () => 0.999999);
  assert.equal(first.english, 'Hello!');
  assert.equal(first.target, 'Hola.');
  assert.equal(last.english, 'I have to go.');
  assert.equal(last.target, 'Devo andare.');
  assert.match(first.sourceUrl, /373330$/);
  assert.throws(() => pickRandomTatoebaPrompt('Spanish', () => 1), RangeError);
});
