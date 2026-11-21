const assert = require('node:assert/strict');
const { test } = require('node:test');
const { readFileSync } = require('node:fs');
const ts = require('typescript');
const { runInThisContext } = require('node:vm');

function harness(models) {
  let state, tree;
  const source = ts.transpileModule(readFileSync('src/lessons/spanish/LetterSoundPractice.tsx', 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
  }).outputText;
  const module = { exports: {} };
  const imports = {
    react: { useState: (initial) => { state ??= initial; return [state, (next) => { state = typeof next === 'function' ? next(state) : next; }]; } },
    'react-native': { View: 'View', Pressable: 'Button', StyleSheet: { create: x => x } },
    '@/components/AppText': { AppText: 'Text' },
  };
  runInThisContext(`(function(require,module,exports){${source}\n})`)(id => imports[id] ?? require(id), module, module.exports);
  function nodes(n) { return !n || typeof n !== 'object' ? [] : Array.isArray(n) ? n.flatMap(nodes) : [n, ...nodes(n.props.children)]; }
  const api = {
    render() { tree = module.exports.LetterSoundPractice({ models }); return api; },
    text() { return nodes(tree).filter(n => n.type === 'Text').map(n => n.props.children).join(' '); },
    button(label) { return nodes(tree).find(n => n.type === 'Button' && n.props.accessibilityLabel === label); },
    async press(label) { const b = api.button(label); assert.ok(b, label); assert.ok(!b.props.disabled, label); await b.props.onPress(); api.render(); },
  };
  return api.render();
}
const cues = ['h has no sound in standard Spanish.', 'c before a has a k-like sound.', 'ñ is a distinct letter with its own sound.'];
const words = ['hola', 'casa', 'niño'];
const groups = ['ho-la', 'ca-sa', 'ni-ño'];
const ready = (play = async () => {}) => ({ reviewedAndPresented: true, play });

test('missing or unreviewed models gate all controls', () => {
  for (const models of [undefined, { reviewedAndPresented: false }]) {
    const h = harness(models);
    assert.match(h.text(), /Practice is not available yet. Reviewed pronunciation models are needed first./);
    assert.equal(h.button('Check answer'), undefined);
  }
});

for (let target = 0; target < 3; target++) for (let wrong = 0; wrong < 3; wrong++) {
  if (target === wrong) continue;
  test(`${words[target]} rejects cue ${wrong}, explains, retries and completes`, async () => {
    const played = [];
    const h = harness(ready(async word => { played.push(word); }));
    for (let i = 0; i < 3; i++) {
      assert.match(h.text(), new RegExp(`Which clue helps you read ${words[i]}`));
      assert.ok(h.text().includes(groups[i]));
      assert.equal(h.button('Check answer').props.disabled, true);
      if (i === target) {
        for (let attempt = 0; attempt < 2; attempt++) {
          await h.press(cues[wrong]); await h.press('Check answer');
          assert.match(h.text(), /Not quite/);
          assert.ok(h.text().includes(cues[i].slice(0, -1)));
          assert.ok(h.text().includes(`${i} of 3 complete`));
          assert.equal(h.button('Next word'), undefined);
          assert.equal(h.button(cues[i]).props.disabled, true);
          await h.press(`Play pronunciation model for ${words[i]}`);
          await h.press('Try again');
          assert.equal(h.button('Check answer').props.disabled, true);
        }
      }
      await h.press(cues[(i + 1) % 3]); // changing a selection must replace it
      await h.press(cues[i]); await h.press('Check answer');
      assert.match(h.text(), /Correct\./);
      assert.ok(h.text().includes(`${i + 1} of 3 complete`));
      assert.equal(h.button('Check answer'), undefined);
      await h.press(i === 2 ? 'Finish letter and sound practice' : 'Next word');
    }
    assert.match(h.text(), /Letter and sound practice complete — 3 of 3 words./);
    assert.deepEqual(played, [words[target], words[target]]);
    await h.press('Practice Letter and sound practice again');
    assert.match(h.text(), /Word 1 of 3 · 0 of 3 complete/);
    assert.equal(h.button('Check answer').props.disabled, true);
  });
}

test('playback failure retains choice and blocks checks until successful retry', async () => {
  let fail = true;
  const h = harness(ready(async () => { if (fail) throw Error('offline'); }));
  await h.press(cues[0]);
  await h.press('Play pronunciation model for hola');
  assert.match(h.text(), /The model could not play. Try again./);
  assert.equal(h.button('Check answer').props.disabled, true);
  fail = false;
  await h.press('Retry pronunciation model for hola');
  assert.equal(h.button(cues[0]).props.accessibilityState.selected, true);
  await h.press('Check answer');
  assert.match(h.text(), /Correct\./);
});
