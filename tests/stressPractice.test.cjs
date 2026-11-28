const assert = require('node:assert/strict');
const { test } = require('node:test');
const { readFileSync } = require('node:fs');
const ts = require('typescript');
const { runInThisContext } = require('node:vm');

function harness(models) {
  let state, tree;
  const source = ts.transpileModule(readFileSync('src/lessons/spanish/StressPractice.tsx', 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
  }).outputText;
  const testModule = { exports: {} };
  const imports = {
    react: { useState: (initial) => { state ??= initial; return [state, (next) => { state = typeof next === 'function' ? next(state) : next; }]; } },
    'react-native': { View: 'View', Pressable: 'Button', StyleSheet: { create: x => x } },
    '@/components/AppText': { AppText: 'Text' },
  };
  runInThisContext(`(function(require,module,exports){${source}\n})`)(
    (id) => imports[id] ?? require(id), testModule, testModule.exports,
  );
  function nodes(node) {
    return node == null ? [] : Array.isArray(node) ? node.flatMap(nodes)
      : typeof node !== 'object' ? [{ type: 'TextValue', value: String(node) }]
        : [node, ...nodes(node.props.children)];
  }
  function content(value) {
    return Array.isArray(value) ? value.map(content).join(' ')
      : value && typeof value === 'object' ? content(value.props?.children)
        : value == null ? '' : String(value);
  }
  const api = {
    render() { tree = testModule.exports.StressPractice({ models }); return api; },
    text() { return nodes(tree).filter(node => node.type === 'Text').map(node => content(node.props.children)).join(' '); },
    button(label) { return nodes(tree).find(node => node.type === 'Button' && node.props.accessibilityLabel === label); },
    async press(label) {
      const button = api.button(label);
      assert.ok(button, `missing button: ${label}`);
      assert.ok(!button.props.disabled, `disabled button: ${label}`);
      await button.props.onPress();
      api.render();
    },
  };
  return api.render();
}

const items = [
  { word: 'casa', syllables: ['ca', 'sa'], answerStress: 0, answerAccent: 0,
    explanation: 'CA-sa: casa ends in a vowel and has no written accent. The part before the last one is strongest, following our first guide.' },
  { word: 'niño', syllables: ['ni', 'ño'], answerStress: 0, answerAccent: 0,
    explanation: 'NI-ño: niño ends in a vowel and has no written accent. The part before the last one is strongest, following our first guide. The mark in ñ belongs to that letter; it is not a written stress accent.' },
  { word: 'está', syllables: ['es', 'tá'], answerStress: 1, answerAccent: 1,
    explanation: 'es-TÁ: the last part is strongest. The written accent on á marks that stress instead of the usual stress before the last part for a word ending in a vowel.' },
];
const accentChoices = ['No written accent', 'Written accent on á'];
const ready = (play = async () => {}) => ({ reviewedAndPresented: true, play });
const stressLabel = (word, syllable) => {
  const index = items.find(item => item.word === word).syllables.indexOf(syllable);
  return `Strongest part of ${word}: ${index === 0 ? 'First' : 'Last'} syllable: ${syllable}`;
};
const accentLabel = (word, choice) => `Written accent in ${word}: ${choice}`;

for (let index = 0; index < items.length; index++) {
  const item = items[index];
  for (let selectedStress = 0; selectedStress < 2; selectedStress++) {
    for (let selectedAccent = 0; selectedAccent < 2; selectedAccent++) {
      const correct = selectedStress === item.answerStress && selectedAccent === item.answerAccent;
      test(`${item.word} ${correct ? 'accepts' : 'corrects'} stress ${selectedStress} and accent ${selectedAccent}`, async () => {
        const played = [];
        const h = harness(ready(async word => played.push(word)));
        for (let prior = 0; prior < index; prior++) {
          const previous = items[prior];
          await h.press(stressLabel(previous.word, previous.syllables[previous.answerStress]));
          await h.press(accentLabel(previous.word, accentChoices[previous.answerAccent]));
          await h.press('Check answer');
          await h.press('Next word');
        }
        assert.match(h.text(), new RegExp(`Which part is strongest in\\s+${item.word}\\s+\\?`));
        assert.ok(h.text().includes(item.word));
        assert.ok(h.text().includes(item.syllables.join('-')));
        assert.doesNotMatch(h.text(), /día|qué/);
        assert.ok(h.text().includes(`Word ${index + 1} of 3 · ${index} of 3 complete`));
        assert.equal(h.button('Check answer').props.disabled, true);

        await h.press(stressLabel(item.word, item.syllables[selectedStress]));
        assert.equal(h.button('Check answer').props.disabled, true, 'both choice groups are required');
        await h.press(accentLabel(item.word, accentChoices[selectedAccent]));
        await h.press('Check answer');

        assert.ok(h.text().includes(item.explanation));
        if (correct) {
          assert.match(h.text(), /Correct\./);
          assert.ok(h.text().includes(`${index + 1} of 3 complete`));
          assert.equal(h.button('Check answer'), undefined);
          assert.ok(h.button(index === 2 ? 'Finish word stress practice' : 'Next word'));
          await h.press(index === 2 ? 'Finish word stress practice' : 'Next word');
        } else {
          assert.match(h.text(), /Not quite\. Listen to the model and try this word again\./);
          assert.ok(h.text().includes(`${index} of 3 complete`));
          assert.equal(h.button('Next word'), undefined);
          const wrongStress = selectedStress !== item.answerStress;
          const wrongAccent = selectedAccent !== item.answerAccent;
          assert.equal(h.text().includes('Try the strongest part again.'), wrongStress);
          assert.equal(h.text().includes('Try the written accent choice again.'), wrongAccent);
          assert.equal(h.button(stressLabel(item.word, item.syllables[selectedStress])).props.disabled, true);
          await h.press(`Play pronunciation model for ${item.word}`);
          await h.press('Try again');
          assert.equal(h.button('Check answer').props.disabled, true, 'retry clears both selections');
          assert.equal(h.button(stressLabel(item.word, item.syllables[selectedStress])).props.accessibilityState.selected, false);
          await h.press(stressLabel(item.word, item.syllables[item.answerStress]));
          await h.press(accentLabel(item.word, accentChoices[item.answerAccent]));
          await h.press('Check answer');
          assert.match(h.text(), /Correct\./);
          assert.ok(h.text().includes(`${index + 1} of 3 complete`));
        }
        assert.deepEqual(played, correct ? [] : [item.word]);
      });
    }
  }
}

test('missing or unreviewed audio gates stress answers and completion', () => {
  for (const models of [undefined, { reviewedAndPresented: false }]) {
    const h = harness(models);
    assert.match(h.text(), /Practice is not available yet\. Reviewed pronunciation models are needed first\./);
    assert.equal(h.button('Check answer'), undefined);
  }
});

test('playback failure keeps both selections, blocks checking, and permits a successful model retry', async () => {
  let fail = true;
  const h = harness(ready(async () => { if (fail) throw new Error('offline'); }));
  await h.press(stressLabel('casa', 'ca'));
  await h.press(accentLabel('casa', 'No written accent'));
  await h.press('Play pronunciation model for casa');
  assert.match(h.text(), /The model could not play\. Try again\./);
  assert.equal(h.button('Check answer').props.disabled, true);
  assert.equal(h.button(stressLabel('casa', 'ca')).props.accessibilityState.selected, true);
  fail = false;
  await h.press('Retry pronunciation model for casa');
  assert.equal(h.button(accentLabel('casa', 'No written accent')).props.accessibilityState.selected, true);
  await h.press('Check answer');
  assert.match(h.text(), /Correct\./);
});

test('three correct pairs require explicit advancement, finish at 3 of 3, and restart locally', async () => {
  const h = harness(ready());
  for (const [index, item] of items.entries()) {
    await h.press(stressLabel(item.word, item.syllables[item.answerStress]));
    await h.press(accentLabel(item.word, accentChoices[item.answerAccent]));
    await h.press('Check answer');
    assert.match(h.text(), /Correct\./);
    assert.ok(h.text().includes(`${index + 1} of 3 complete`));
    await h.press(index === 2 ? 'Finish word stress practice' : 'Next word');
  }
  assert.match(h.text(), /Word stress practice complete — 3 of 3 words\./);
  await h.press('Practice Word stress practice again');
  assert.match(h.text(), /Word 1 of 3 · 0 of 3 complete/);
  assert.equal(h.button('Check answer').props.disabled, true);
});
